const prisma = require('../database/prisma');

const getDashboardStats = async (userId) => {
    const keys = await prisma.apiKey.findMany({ where: { userId } });
    const totalRequest = keys.reduce((acc, key) => acc + key.requests, 0);

    return {
        totalKeys: keys.length,
        totalRequest
    };
};

const getGlobalStats = async () => {
    const [totalUser, keys] = await Promise.all([
        prisma.user.count(),
        prisma.apiKey.findMany()
    ]);
    const totalApi = 5; // Placeholder for total APIs available on platform
    const totalRequest = keys.reduce((acc, key) => acc + key.requests, 0);

    return {
        totalUser,
        totalApi,
        totalRequest
    };
};

const getUserRequestHistory = async (userId, path) => {
    return await prisma.requestLog.findMany({
        where: {
            userId,
            ...(path && { path })
        },
        orderBy: {
            createdAt: 'desc'
        },
        take: 10
    });
};

module.exports = {
    getDashboardStats,
    getGlobalStats,
    getUserRequestHistory
};
