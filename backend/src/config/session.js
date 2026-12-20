
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const { MongoClient } = require('mongodb');

const clientPromise = MongoClient.connect(process.env.MONGO_URI);

const sessionStore = MongoStore.create({
    clientPromise,
    collectionName: 'sessions',
    ttl: 60 * 60 * 24
});

const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24
    }
});

module.exports = {
    sessionMiddleware,
    sessionStore,
    clientPromise
};
