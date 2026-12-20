
const crypto = require('crypto');
const { clientPromise } = require('../config/session');

const getCollection = async () => {
    const client = await clientPromise;
    return client.db().collection('sessions');
};

const getSessionData = (session) => {
    try {
        return typeof session === 'string'
            ? JSON.parse(session)
            : session;
    } catch {
        return null;
    }
};

const createSessionRef = (sessionId) => {
    return crypto
        .createHmac('sha256', process.env.SESSION_SECRET)
        .update(sessionId)
        .digest('hex');
};

const getDeviceInfo = (userAgent) => {
    let browser = 'Unknown browser';
    let os = 'Unknown OS';
    let device = 'Desktop';

    if (/Edg\//i.test(userAgent)) browser = 'Microsoft Edge';
    else if (/OPR\//i.test(userAgent)) browser = 'Opera';
    else if (/Chrome\//i.test(userAgent)) browser = 'Chrome';
    else if (/Firefox\//i.test(userAgent)) browser = 'Firefox';
    else if (/Safari\//i.test(userAgent)) browser = 'Safari';

    if (/Windows/i.test(userAgent)) os = 'Windows';
    else if (/Mac OS X/i.test(userAgent)) os = 'macOS';
    else if (/Android/i.test(userAgent)) os = 'Android';
    else if (/iPhone|iPad|iPod/i.test(userAgent)) os = 'iOS';
    else if (/Linux/i.test(userAgent)) os = 'Linux';

    if (/iPad|Tablet/i.test(userAgent)) device = 'Tablet';
    else if (/Mobile|iPhone|Android/i.test(userAgent)) device = 'Mobile';

    return { browser, os, device };
};

const getUserSessions = async (userId) => {
    const collection = await getCollection();

    const documents = await collection.find({
        expires: { $gt: new Date() }
    }).toArray();

    return documents.filter(document => {
        const sessionData = getSessionData(document.session);
        return sessionData?.userId === userId;
    });
};

// Get all active sessions
const getActiveSessions = async (req, res) => {
    try {
        const sessions = await getUserSessions(req.session.userId);

        const result = sessions.map(document => {
            const data = getSessionData(document.session);
            const userAgent = data.userAgent || 'Unknown';

            return {
                sessionRef: createSessionRef(document._id),
                ...getDeviceInfo(userAgent),
                ipAddress: data.ipAddress || 'Unknown',
                loginAt: data.loginAt || null,
                lastActiveAt: data.lastActiveAt || data.loginAt || null,
                isCurrent: document._id === req.sessionID
            };
        });

        return res.status(200).json({ sessions: result });

    } catch (error) {
        console.error('Get sessions error:', error.message);

        return res.status(500).json({
            message: 'Could not retrieve active sessions'
        });
    }
};

// Revoke one session
const revokeSession = async (req, res) => {
    try {
        const { sessionRef } = req.params;
        const sessions = await getUserSessions(req.session.userId);

        const targetSession = sessions.find(document =>
            createSessionRef(document._id) === sessionRef
        );

        if (!targetSession) {
            return res.status(404).json({
                message: 'Session not found'
            });
        }

        const collection = await getCollection();

        await collection.deleteOne({ _id: targetSession._id });

        if (targetSession._id === req.sessionID) {
            return req.session.destroy(() => {
                res.clearCookie('connect.sid');

                return res.status(200).json({
                    message: 'Current session revoked'
                });
            });
        }

        return res.status(200).json({
            message: 'Session revoked successfully'
        });

    } catch (error) {
        console.error('Revoke session error:', error.message);

        return res.status(500).json({
            message: 'Could not revoke session'
        });
    }
};

// Log out all other sessions
const logoutOtherSessions = async (req, res) => {
    try {
        const sessions = await getUserSessions(req.session.userId);

        const otherSessionIds = sessions
            .filter(document => document._id !== req.sessionID)
            .map(document => document._id);

        const collection = await getCollection();

        if (otherSessionIds.length > 0) {
            await collection.deleteMany({
                _id: { $in: otherSessionIds }
            });
        }

        return res.status(200).json({
            message: 'Other sessions logged out successfully',
            revokedCount: otherSessionIds.length
        });

    } catch (error) {
        console.error('Logout other sessions error:', error.message);

        return res.status(500).json({
            message: 'Could not log out other sessions'
        });
    }
};

const recordLogin = async (userId, userAgent, ipAddress) => {
    const client = await clientPromise;
    const collection = client.db().collection('login_history');

    await collection.insertOne({
        userId,
        userAgent,
        ipAddress,
        loginAt: new Date()
    });

    const oldRecords = await collection
        .find({ userId })
        .sort({ loginAt: -1 })
        .skip(5)
        .project({ _id: 1 })
        .toArray();

    if (oldRecords.length > 0) {
        await collection.deleteMany({
            _id: { $in: oldRecords.map(record => record._id) }
        });
    }
};

const getLoginHistory = async (req, res) => {
    try {
        const client = await clientPromise;
        const collection = client.db().collection('login_history');

        const records = await collection
            .find({ userId: req.session.userId })
            .sort({ loginAt: -1 })
            .limit(5)
            .toArray();

        const history = records.map(record => ({
            ...getDeviceInfo(record.userAgent || 'Unknown'),
            ipAddress: record.ipAddress || 'Unknown',
            loginAt: record.loginAt
        }));

        return res.status(200).json({ history });

    } catch (error) {
        console.error('Get login history error:', error.message);

        return res.status(500).json({
            message: 'Could not retrieve login history'
        });
    }
};

module.exports = {
    getActiveSessions,
    revokeSession,
    logoutOtherSessions,
    recordLogin,
    getLoginHistory
};
