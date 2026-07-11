const crypto = require('crypto');
const prisma = require('../database/prisma');

const generateKey = () => {
    return 'lc_' + crypto.randomBytes(24).toString('hex');
};

const createApiKey = async (userId) => {
    const key = generateKey();
    return await prisma.apiKey.create({
        data: {
            key,
            userId
        }
    });
};

const getUserApiKeys = async (userId) => {
    return await prisma.apiKey.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' }
    });
};

const toggleApiKeyStatus = async (userId, keyId, isActive) => {
    // Ensure the key belongs to the user
    const key = await prisma.apiKey.findFirst({
        where: { id: keyId, userId }
    });
    if (!key) throw { statusCode: 404, message: 'API Key not found' };

    return await prisma.apiKey.update({
        where: { id: keyId },
        data: { isActive }
    });
};

const deleteApiKey = async (userId, keyId) => {
    const key = await prisma.apiKey.findFirst({
        where: { id: keyId, userId }
    });
    if (!key) throw { statusCode: 404, message: 'API Key not found' };

    return await prisma.apiKey.delete({
        where: { id: keyId }
    });
};

const regenerateApiKey = async (userId, keyId) => {
    const existingKey = await prisma.apiKey.findFirst({
        where: { id: keyId, userId }
    });
    if (!existingKey) throw { statusCode: 404, message: 'API Key not found' };

    const newKey = generateKey();
    return await prisma.apiKey.update({
        where: { id: keyId },
        data: { key: newKey }
    });
};

module.exports = {
    createApiKey,
    getUserApiKeys,
    toggleApiKeyStatus,
    deleteApiKey,
    regenerateApiKey
};
