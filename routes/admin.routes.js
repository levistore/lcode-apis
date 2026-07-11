const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authMiddleware, requireRole } = require('../middlewares/auth');

// All admin routes require authentication and at least Admin role
router.use(authMiddleware);
router.use(requireRole(['Admin', 'Super Admin']));

// Statistics & logs
router.get('/stats', adminController.getStats);
router.get('/logs', adminController.getRequestLogs);

// User management
router.get('/users', adminController.getUsers);
router.patch('/users/:id/suspend', adminController.toggleSuspend);
router.delete('/users/:id', adminController.deleteUser);

// Super Admin exclusive operations (role changes)
router.patch('/users/:id/role', requireRole(['Super Admin']), adminController.changeRole);

// API Key management
router.get('/keys', adminController.getApiKeys);
router.patch('/keys/:id/toggle', adminController.toggleApiKey);
router.delete('/keys/:id', adminController.deleteApiKey);

module.exports = router;
