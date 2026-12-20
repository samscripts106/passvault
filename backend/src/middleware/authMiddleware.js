const User = require('../models/user');

const requireAuth = async (req, res, next) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: 'Not authenticated'
            });
        }

        const user = await User.findById(req.session.userId)
            .select('sessionVersion');

        if (
            !user ||
            req.session.sessionVersion !== user.sessionVersion
        ) {
            return req.session.destroy(() => {
                res.clearCookie('connect.sid');

                return res.status(401).json({
                    message: 'Session expired. Please log in again.'
                });
            });
        }

        const now = Date.now();
        const lastActivity = req.session.lastActiveAt
            ? new Date(req.session.lastActiveAt).getTime()
            : 0;

        // Update at most once per minute
        if (now - lastActivity >= 60 * 1000) {
            req.session.lastActiveAt = new Date(now);
        }

        next();

    } catch (error) {
        console.error('Authentication error:', error.message);

        return res.status(500).json({
            message: 'Authentication failed'
        });
    }
};

module.exports = requireAuth;