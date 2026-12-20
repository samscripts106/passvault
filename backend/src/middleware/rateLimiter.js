const { rateLimit } = require('express-rate-limit');

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 25, // maximum 10 requests per window
    message: {
        message: 'Too many attempts. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

module.exports = authLimiter;