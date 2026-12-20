const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    passwordHash: {
        type: String,
        required: true
    },

    // Salt used to derive the wrapping key
    vaultKeySalt: {
        type: [Number],
        required: true
    },

    // Vault key encrypted using the master-password-derived key
    wrappedVaultKey: {
        wrappedKey: {
            type: [Number],
            required: true
        },
        iv: {
            type: [Number],
            required: true
        }
    },

    // Another encrypted copy of the vault key, protected by the recovery key
    recoveryWrappedVaultKey: {
        wrappedKey: {
            type: [Number],
            required: true
        },
        iv: {
            type: [Number],
            required: true
        }
    },

    sessionVersion: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;
