const adminService = require('../services/admin.service');
const { z } = require('zod');

const suspendSchema = z.object({
    isSuspended: z.boolean()
});

const roleSchema = z.object({
    roleName: z.enum(['User', 'Admin', 'Super Admin'])
});

const apiKeyToggleSchema = z.object({
    isActive: z.boolean()
});

const getUsers = async (req, res, next) => {
    try {
        const data = await adminService.getAllUsers();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const toggleSuspend = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { isSuspended } = suspendSchema.parse(req.body);
        const data = await adminService.suspendUser(id, isSuspended);
        res.status(200).json({ success: true, message: `User suspension toggled`, data });
    } catch (error) {
        next(error);
    }
};

const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        await adminService.deleteUser(id);
        res.status(200).json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const changeRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { roleName } = roleSchema.parse(req.body);
        const data = await adminService.changeUserRole(id, roleName);
        res.status(200).json({ success: true, message: `User role updated to ${roleName}`, data });
    } catch (error) {
        next(error);
    }
};

const getApiKeys = async (req, res, next) => {
    try {
        const data = await adminService.getAllApiKeys();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const toggleApiKey = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { isActive } = apiKeyToggleSchema.parse(req.body);
        const data = await adminService.toggleApiKeyStatus(id, isActive);
        res.status(200).json({ success: true, message: 'API key status updated', data });
    } catch (error) {
        next(error);
    }
};

const deleteApiKey = async (req, res, next) => {
    try {
        const { id } = req.params;
        await adminService.deleteApiKey(id);
        res.status(200).json({ success: true, message: 'API key deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const getStats = async (req, res, next) => {
    try {
        const data = await adminService.getAdminStats();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const getRequestLogs = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const data = await adminService.getLogs(page, limit);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUsers,
    toggleSuspend,
    deleteUser,
    changeRole,
    getApiKeys,
    toggleApiKey,
    deleteApiKey,
    getStats,
    getRequestLogs
};
