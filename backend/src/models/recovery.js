const mongoose = require('mongoose');

const recoverySchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true
    },
    otpHash: {
        type: String,
        required: true
    },
    otpExpiresAt: {
        type: Date,
        required: true
    },
    otpAttempts: {
        type: Number,
        default: 0
    },
    recoveryTokenHash: {
        type: String,
        default: null
    },
    recoveryTokenExpiresAt: {
        type: Date,
        default: null
    },
    lastOtpSentAt: {
        type: Date,
        default:null
    }
}, { timestamps: true });

const Recovery = mongoose.model('Recovery', recoverySchema);

module.exports = Recovery;