const apikeyService = require('../services/apikey.service');
const { z } = require('zod');

const toggleSchema = z.object({
    isActive: z.boolean()
});

const getKeys = async (req, res, next) => {
    try {
        const data = await apikeyService.getUserApiKeys(req.user.id);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const createKey = async (req, res, next) => {
    try {
        const data = await apikeyService.createApiKey(req.user.id);
        res.status(201).json({ success: true, message: 'API Key created', data });
    } catch (error) {
        next(error);
    }
};

const toggleKey = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { isActive } = toggleSchema.parse(req.body);
        const data = await apikeyService.toggleApiKeyStatus(req.user.id, id, isActive);
        res.status(200).json({ success: true, message: 'API Key status updated', data });
    } catch (error) {
        next(error);
    }
};

const regenerateKey = async (req, res, next) => {
    try {
        const { id } = req.params;
        const data = await apikeyService.regenerateApiKey(req.user.id, id);
        res.status(200).json({ success: true, message: 'API Key regenerated', data });
    } catch (error) {
        next(error);
    }
};

const deleteKey = async (req, res, next) => {
    try {
        const { id } = req.params;
        await apikeyService.deleteApiKey(req.user.id, id);
        res.status(200).json({ success: true, message: 'API Key deleted' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getKeys,
    createKey,
    toggleKey,
    regenerateKey,
    deleteKey
};
