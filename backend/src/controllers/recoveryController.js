const crypto = require('crypto');
const argon2 = require('argon2');
const mongoose = require('mongoose');
const Password = require('../models/password');

const User = require('../models/user');
const Recovery = require('../models/recovery');
const sendOTPEmail = require('../utils/sendEmail');

const hashOTP = (otp) => {
    return crypto
        .createHmac('sha256', process.env.OTP_SECRET)
        .update(otp)
        .digest('hex');
};

const hashToken = (token) => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

// Step 1: Send OTP
const requestRecoveryOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                message: 'Email is required'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        console.log('Recovery: starting user lookup');

        const user = await User.findOne({ email: normalizedEmail });

        console.log('Recovery: user lookup completed');

        console.log('Recovery: starting recovery lookup');

        const existingRecovery = await Recovery.findOne({
            email: normalizedEmail
        });

        console.log('Recovery: recovery lookup completed');

        if (
            existingRecovery?.lastOtpSentAt &&
            Date.now() - existingRecovery.lastOtpSentAt.getTime() < 60 * 1000
        ) {
            const elapsed = Date.now() - existingRecovery.lastOtpSentAt.getTime();
            const retryAfter = Math.ceil((60000 - elapsed) / 1000);

            return res.status(429).json({
                message: `Please wait ${retryAfter} seconds before requesting another OTP.`,
                retryAfter
            });
        }

        if (user) {
            const otp = crypto.randomInt(100000, 1000000).toString();

            console.log('Recovery: starting database update');

            await Recovery.findOneAndUpdate(
                { email: normalizedEmail },
                {
                    otpHash: hashOTP(otp),
                    otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
                    otpAttempts: 0,
                    recoveryTokenHash: null,
                    recoveryTokenExpiresAt: null,
                    lastOtpSentAt: new Date()
                },
                { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
            );

            console.log('Recovery: database update completed');

            console.log('Recovery: starting email send');

            await sendOTPEmail(normalizedEmail, otp);

            console.log('Recovery: email sent');
        }

        return res.status(200).json({
            message: 'If an account exists, a verification code has been sent.'
        });

    } catch (error) {
        console.error('Recovery OTP error:', error.message);

        return res.status(500).json({
            message: 'Unable to process recovery request'
        });
    }
};

// Step 2: Verify OTP
const verifyRecoveryOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (
            typeof email !== 'string' ||
            typeof otp !== 'string' ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                message: 'Invalid email or OTP'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const recovery = await Recovery.findOne({
            email: normalizedEmail
        });

        if (
            !recovery ||
            recovery.otpExpiresAt < new Date() ||
            recovery.otpAttempts >= 5
        ) {
            return res.status(400).json({
                message: 'Invalid or expired OTP'
            });
        }

        if (recovery.otpHash !== hashOTP(otp)) {
            recovery.otpAttempts += 1;
            await recovery.save();

            return res.status(400).json({
                message: 'Invalid or expired OTP'
            });
        }

        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(400).json({
                message: 'Invalid or expired OTP'
            });
        }

        const recoveryToken = crypto.randomBytes(32).toString('hex');

        recovery.recoveryTokenHash = hashToken(recoveryToken);
        recovery.recoveryTokenExpiresAt = new Date(
            Date.now() + 10 * 60 * 1000
        );

        // Make the OTP unusable after successful verification
        recovery.otpExpiresAt = new Date(0);

        await recovery.save();


        return res.status(200).json({
            message: 'OTP verified',
            recoveryToken,
            recoveryWrappedVaultKey: user.recoveryWrappedVaultKey
        });

    } catch (error) {
        console.error('OTP verification error:', error.message);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Step 3: Reset master password
const resetMasterPassword = async (req, res) => {
    try {
        const {
            email,
            recoveryToken,
            newPassword,
            vaultKeySalt,
            wrappedVaultKey
        } = req.body;

        if (
            typeof email !== 'string' ||
            typeof recoveryToken !== 'string' ||
            typeof newPassword !== 'string' ||
            !newPassword ||
            !Array.isArray(vaultKeySalt) ||
            vaultKeySalt.length !== 16 ||
            !wrappedVaultKey ||
            !Array.isArray(wrappedVaultKey.wrappedKey) ||
            wrappedVaultKey.wrappedKey.length !== 48 ||
            !Array.isArray(wrappedVaultKey.iv) ||
            wrappedVaultKey.iv.length !== 12
        ) {
            return res.status(400).json({
                message: 'Invalid recovery information'
            });
        }

        const isValidBytes = (value) =>
            value.every(byte =>
                Number.isInteger(byte) && byte >= 0 && byte <= 255
            );

        if (
            !isValidBytes(vaultKeySalt) ||
            !isValidBytes(wrappedVaultKey.wrappedKey) ||
            !isValidBytes(wrappedVaultKey.iv)
        ) {
            return res.status(400).json({
                message: 'Invalid encryption information'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const recovery = await Recovery.findOneAndDelete({
            email: normalizedEmail,
            recoveryTokenHash: hashToken(recoveryToken),
            recoveryTokenExpiresAt: { $gt: new Date() }
        });

        if (!recovery) {
            return res.status(401).json({
                message: 'Invalid or expired recovery authorization'
            });
        }

        const passwordHash = await argon2.hash(newPassword);

        const user = await User.findOneAndUpdate(
            { email: normalizedEmail },
            {
                passwordHash,
                vaultKeySalt,
                wrappedVaultKey,
                $inc: {
                    sessionVersion: 1
                }
            },
            { returnDocument: 'after' }
        );

        if (!user) {
            return res.status(404).json({
                message: 'Account not found'
            });
        }

        return res.status(200).json({
            message: 'Master password reset successful'
        });

    } catch (error) {
        console.error('Password recovery error:', error.message);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Step 4: Permanently destroy vault and account
const destroyVault = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { email, recoveryToken, confirmation } = req.body;

        if (
            typeof email !== 'string' ||
            !email.trim() ||
            typeof recoveryToken !== 'string' ||
            confirmation !== 'DESTROY'
        ) {
            return res.status(400).json({
                message: 'Invalid deletion request'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        let result = 'success';

        await session.withTransaction(async () => {

            // Check that the authorization token is valid
            const recovery = await Recovery.findOne({
                email: normalizedEmail,
                recoveryTokenHash: hashToken(recoveryToken),
                recoveryTokenExpiresAt: { $gt: new Date() }
            }).session(session);

            if (!recovery) {
                result = 'unauthorized';
                return;
            }

            const user = await User.findOne({
                email: normalizedEmail
            }).session(session);

            if (!user) {
                result = 'notFound';
                return;
            }

            // Delete all vault entries
            await Password.deleteMany(
                { user: user._id },
                { session }
            );

            // Delete the account
            await User.deleteOne(
                { _id: user._id },
                { session }
            );

            // Delete recovery information and consume the token
            await Recovery.deleteOne(
                { _id: recovery._id },
                { session }
            );
        });

        if (result === 'unauthorized') {
            return res.status(401).json({
                message: 'Invalid or expired deletion authorization'
            });
        }

        if (result === 'notFound') {
            return res.status(404).json({
                message: 'Account not found'
            });
        }

        return res.status(200).json({
            message: 'Vault and account permanently deleted. You can register again.'
        });

    } catch (error) {
        console.error('Vault deletion error:', error.message);

        return res.status(500).json({
            message: 'Unable to delete vault'
        });

    } finally {
        await session.endSession();
    }
};

module.exports = {
    requestRecoveryOTP,
    verifyRecoveryOTP,
    resetMasterPassword,
    destroyVault
};