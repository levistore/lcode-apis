const userService = require('../services/user.service');

const getStats = async (req, res, next) => {
    try {
        const data = await userService.getDashboardStats(req.user.id);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const getGlobalStats = async (req, res, next) => {
    try {
        const data = await userService.getGlobalStats();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const getHistory = async (req, res, next) => {
    try {
        const path = req.query.path || null;
        const data = await userService.getUserRequestHistory(req.user.id, path);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStats,
    getGlobalStats,
    getHistory
};
