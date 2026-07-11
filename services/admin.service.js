const prisma = require('../database/prisma');

const getAllUsers = async () => {
    return await prisma.user.findMany({
        select: {
            id: true,
            username: true,
            email: true,
            isSuspended: true,
            createdAt: true,
            role: {
                select: {
                    id: true,
                    name: true
                }
            },
            _count: {
                select: {
                    apiKeys: true,
                    requestLogs: true
                }
            }
        },
        orderBy: {
            createdAt: 'desc'
        }
    });
};

const suspendUser = async (id, isSuspended) => {
    const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!user) throw { statusCode: 404, message: 'User not found' };
    
    // Safety check: Cannot suspend Super Admin
    if (user.role.name === 'Super Admin') {
        throw { statusCode: 400, message: 'Cannot suspend a Super Admin account' };
    }

    return await prisma.user.update({
        where: { id },
        data: { isSuspended }
    });
};

const deleteUser = async (id) => {
    const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!user) throw { statusCode: 404, message: 'User not found' };
    
    // Safety check: Cannot delete Super Admin
    if (user.role.name === 'Super Admin') {
        throw { statusCode: 400, message: 'Cannot delete a Super Admin account' };
    }

    return await prisma.user.delete({
        where: { id }
    });
};

const changeUserRole = async (id, roleName) => {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw { statusCode: 404, message: 'User not found' };

    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) throw { statusCode: 400, message: `Role '${roleName}' not found` };

    return await prisma.user.update({
        where: { id },
        data: { roleId: role.id }
    });
};

const getAllApiKeys = async () => {
    return await prisma.apiKey.findMany({
        include: {
            user: {
                select: {
                    username: true,
                    email: true
                }
            }
        },
        orderBy: {
            createdAt: 'desc'
        }
    });
};

const toggleApiKeyStatus = async (id, isActive) => {
    const apiKey = await prisma.apiKey.findUnique({ where: { id } });
    if (!apiKey) throw { statusCode: 404, message: 'API Key not found' };

    return await prisma.apiKey.update({
        where: { id },
        data: { isActive }
    });
};

const deleteApiKey = async (id) => {
    const apiKey = await prisma.apiKey.findUnique({ where: { id } });
    if (!apiKey) throw { statusCode: 404, message: 'API Key not found' };

    return await prisma.apiKey.delete({
        where: { id }
    });
};

const getAdminStats = async () => {
    const [totalUsers, suspendedUsers, totalApiKeys, totalRequestLogs, totalCategories, totalEndpoints] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { isSuspended: true } }),
        prisma.apiKey.count(),
        prisma.requestLog.count(),
        prisma.category.count(),
        prisma.endpoint.count()
    ]);

    // Group logs by status codes (top status codes)
    const logsGroupedByStatus = await prisma.requestLog.groupBy({
        by: ['statusCode'],
        _count: {
            _all: true
        }
    });

    // Group logs by path
    const popularEndpoints = await prisma.requestLog.groupBy({
        by: ['path', 'method'],
        _count: {
            _all: true
        },
        orderBy: {
            _count: {
                path: 'desc'
            }
        },
        take: 5
    });

    return {
        totalUsers,
        suspendedUsers,
        activeUsers: totalUsers - suspendedUsers,
        totalApiKeys,
        totalRequestLogs,
        totalCategories,
        totalEndpoints,
        statusCodes: logsGroupedByStatus.map(g => ({
            statusCode: g.statusCode,
            count: g._count._all
        })),
        popularEndpoints: popularEndpoints.map(g => ({
            path: g.path,
            method: g.method,
            count: g._count._all
        }))
    };
};

const getLogs = async (page = 1, limit = 50) => {
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
        prisma.requestLog.findMany({
            include: {
                user: {
                    select: {
                        username: true,
                        email: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            skip,
            take: limit
        }),
        prisma.requestLog.count()
    ]);

    return {
        logs,
        total,
        page,
        pages: Math.ceil(total / limit)
    };
};

module.exports = {
    getAllUsers,
    suspendUser,
    deleteUser,
    changeUserRole,
    getAllApiKeys,
    toggleApiKeyStatus,
    deleteApiKey,
    getAdminStats,
    getLogs
};
