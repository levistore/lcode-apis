const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authMiddleware } = require('../middlewares/auth');

// Public route to get global stats
router.get('/global-stats', userController.getGlobalStats);

// Protected routes
router.use(authMiddleware);
router.get('/stats', userController.getStats);
router.get('/history', userController.getHistory);

module.exports = router;
