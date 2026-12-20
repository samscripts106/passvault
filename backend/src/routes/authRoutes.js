//authRoutes defines an endpoint
const express = require('express');
const {register, login, logout, getCurrentUser} = require('../controllers/authController');
const {authLimiter, recoveryRequestLimiter, recoveryVerifyLimiter} = require('../middleware/rateLimiter');
const requireAuth = require('../middleware/authMiddleware');
const router = express.Router(); //creates a separate modular router to group related endpoints 

const {
    requestRecoveryOTP,
    verifyRecoveryOTP,
    resetMasterPassword,
    destroyVault
} = require('../controllers/recoveryController');

//Eg: (POST) http://localhost:5001/api/auth/login base mounting of authentication routes is done on /api/auth

// register and login are the endpoints attackers could repeatedly target to attempt account creation or password guessing.
router.post('/register', authLimiter, register); //conects the /register endpoint to register function
router.post('/login', authLimiter, login); //conects the /login endpoint to login function
router.post('/logout', logout); //connects the /logout endpoint to logout function
router.get('/me', requireAuth, getCurrentUser);

router.post('/recovery/request', recoveryRequestLimiter, requestRecoveryOTP);
router.post('/recovery/verify', recoveryVerifyLimiter, verifyRecoveryOTP);
router.post('/recovery/reset', resetMasterPassword);
router.post('/recovery/destroy', recoveryVerifyLimiter, destroyVault);

module.exports = router;

