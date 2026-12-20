const Password = require('../models/password');
const mongoose = require('mongoose');

const isValidEncryptedData = (data) => {
    return (
        data &&
        Array.isArray(data.ciphertext) &&
        data.ciphertext.length >= 16 &&
        data.ciphertext.every(byte =>
            Number.isInteger(byte) && byte >= 0 && byte <= 255
        ) &&
        Array.isArray(data.iv) &&
        data.iv.length === 12 &&
        data.iv.every(byte =>
            Number.isInteger(byte) && byte >= 0 && byte <= 255
        )
    );
};

// Create a new password entry
const createPassword = async (req, res) => {
    try {
        const { encryptedData } = req.body;

        if (!isValidEncryptedData(encryptedData)) {
            return res.status(400).json({
                message: 'Valid encrypted data is required'
            });
        }

        const newPassword = await Password.create({
            user: req.session.userId,
            encryptedData
        });

        res.status(201).json({
            message: 'Password saved successfully',
            passwordId: newPassword._id
        });

    } catch (error) {
        console.error('Create password error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Retrieve saved passwords
const getPasswords = async (req, res) => {
    try {
        const passwords = await Password.find({
            user: req.session.userId
        });

        res.status(200).json({ passwords });

    } catch (error) {
        console.error('Get passwords error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Update an existing password entry
const updatePassword = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: 'Invalid password ID'
            });
        }

        const { encryptedData } = req.body;

        if (!isValidEncryptedData(encryptedData)) {
            return res.status(400).json({
                message: 'Valid encrypted data is required'
            });
        }

        const updatedPassword = await Password.findOneAndUpdate(
            {
                _id: id,
                user: req.session.userId
            },
            { encryptedData },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedPassword) {
            return res.status(404).json({
                message: 'Password not found'
            });
        }

        res.status(200).json({
            message: 'Password updated successfully'
        });

    } catch (error) {
        console.error('Update password error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// Delete an existing password entry
const deletePassword = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: 'Invalid password ID'
            });
        }

        const deletedPassword = await Password.findOneAndDelete({
            _id: id,
            user: req.session.userId
        });

        if (!deletedPassword) {
            return res.status(404).json({
                message: 'Password not found'
            });
        }

        res.status(200).json({
            message: 'Password deleted successfully'
        });

    } catch (error) {
        console.error('Delete password error:', error.message);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

module.exports = {
    createPassword,
    getPasswords,
    updatePassword,
    deletePassword
};