//contains the function that handles that request
const argon2 = require('argon2');
const User = require('../models/user');
const mongoose = require('mongoose');
const { recordLogin } = require('./sessionController');

//New user registration
const register = async (req, res) => {
    try {
        const {
            email,
            password,
            vaultKeySalt,
            wrappedVaultKey,
            recoveryWrappedVaultKey
        } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const isValidBytes = (value, length) =>
            Array.isArray(value) &&
            value.length === length &&
            value.every(byte =>
                Number.isInteger(byte) && byte >= 0 && byte <= 255
            );

        if (
            !isValidBytes(vaultKeySalt, 16) ||
            !wrappedVaultKey ||
            !isValidBytes(wrappedVaultKey.wrappedKey, 48) ||
            !isValidBytes(wrappedVaultKey.iv, 12) ||
            !recoveryWrappedVaultKey ||
            !isValidBytes(recoveryWrappedVaultKey.wrappedKey, 48) ||
            !isValidBytes(recoveryWrappedVaultKey.iv, 12)
        ) {
            return res.status(400).json({
                message: 'Invalid encryption information'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        const passwordHash = await argon2.hash(password);

        const user = await User.create({
            email: normalizedEmail,
            passwordHash,
            vaultKeySalt,
            wrappedVaultKey,
            recoveryWrappedVaultKey
        });

        res.status(201).json({
            message: 'Registration successful',
            userId: user._id
        });

    } catch (error) {
        console.error('Registration error:', error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

//Login for an exisiting user
const login = async (req, res) => {
    try{
        const {email, password} = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const user = await User.findOne({email: normalizedEmail}); //searches the users collection

        console.log("Connected database:", User.db.name);
        // console.log("Found user:", user);

        if(!user){
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const isPasswordValid = await argon2.verify(
            user.passwordHash, //previously stored hash from mongoDB
            password //password entered by the user
        );

        if(!isPasswordValid){ //rejecting incorrect password 
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        await new Promise((resolve, reject) => {
            req.session.regenerate((err) => {
                if(err) return reject(err);

                req.session.userId = user._id.toString();
                req.session.sessionVersion = user.sessionVersion;
                req.session.userAgent = req.get('user-agent') || 'Unknown';
                req.session.ipAddress = req.ip;
                req.session.loginAt = new Date();
                req.session.lastActiveAt = new Date();

                req.session.save((err) => {
                    if(err) return reject(err);
                    resolve();
                });
            });
        });

        await recordLogin(
            user._id.toString(),
            req.session.userAgent,
            req.session.ipAddress
        ).catch(error => {
            console.error('Login history error:', error.message);
        });

        res.status(200).json({
            message: 'Login successful',
            userId: user._id
        });
    } catch (error){
        console.error('Login error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

//Get currently logged-in user
const getCurrentUser = async (req,res) =>{
    try{
        if(!req.session.userId){
            return res.status(401).json({
                message: 'Not authenticated'
            });
        }

        if(!mongoose.isValidObjectId(req.session.userId)){
            return res.status(401).json({
                message: 'Invalid session'
            });
        }

        const user = await User.findById(req.session.userId).select('-passwordHash'); //passwordHash is not included in the response 
        
        if(!user){
            return res.status(401).json({
                message: 'User not found'
            })
        }

        res.status(200).json({
            user
        });
    } catch (error){
        console.error ('Get current user error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};


//Logout for a logged in user
const logout = (req, res) =>{
    req.session.destroy((err)=>{ // destroys the current session stored in mongoDB
        if(err){
            return res.status(500).json({
                message: 'Logout failed'
            });
        }

        res.clearCookie('connect.sid'); // removes the sesson cookie from the browser

        res.status(200).json({
            message: 'Logout successfull'
        });
    });
};

module.exports = { register,login, logout, getCurrentUser };