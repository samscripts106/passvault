const { rateLimit } = require('express-rate-limit');

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 25, // maximum 25 requests per window
    message: {
        message: 'Too many attempts. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

// OTP reqs: 3 reqs per 15 mins per IP
const recoveryRequestLimiter = rateLimit({
    windowMs: 15*60*1000,
    limit: 10,
    message: {
        message: 'Too many OTP requests. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

// OTP verification: 10 reqs per 15 mins per IP
const recoveryVerifyLimiter = rateLimit({
    windowMs: 15*60*1000,
    limit: 10,
    message: {
        message: 'Too many verification attempts. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

module.exports = {authLimiter, recoveryRequestLimiter, recoveryVerifyLimiter};