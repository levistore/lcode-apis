const endpointService = require('../services/endpoint.service');
const { z } = require('zod');

const endpointSchema = z.object({
    name: z.string().min(2).max(50),
    path: z.string().startsWith('/'),
    method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
    categoryId: z.string().uuid()
});

const toggleSchema = z.object({
    isActive: z.boolean()
});

const getEndpoints = async (req, res, next) => {
    try {
        const data = await endpointService.getAllEndpoints();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const getEndpoint = async (req, res, next) => {
    try {
        const { id } = req.params;
        const data = await endpointService.getEndpointById(id);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const createEndpoint = async (req, res, next) => {
    try {
        const { name, path, method, categoryId } = endpointSchema.parse(req.body);
        const data = await endpointService.createEndpoint(name, path, method, categoryId);
        res.status(201).json({ success: true, message: 'Endpoint created successfully', data });
    } catch (error) {
        next(error);
    }
};

const updateEndpoint = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, path, method, categoryId } = endpointSchema.parse(req.body);
        const data = await endpointService.updateEndpoint(id, name, path, method, categoryId);
        res.status(200).json({ success: true, message: 'Endpoint updated successfully', data });
    } catch (error) {
        next(error);
    }
};

const deleteEndpoint = async (req, res, next) => {
    try {
        const { id } = req.params;
        await endpointService.deleteEndpoint(id);
        res.status(200).json({ success: true, message: 'Endpoint deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const toggleEndpoint = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { isActive } = toggleSchema.parse(req.body);
        const data = await endpointService.toggleEndpointStatus(id, isActive);
        res.status(200).json({ success: true, message: 'Endpoint status toggled successfully', data });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getEndpoints,
    getEndpoint,
    createEndpoint,
    updateEndpoint,
    deleteEndpoint,
    toggleEndpoint
};
