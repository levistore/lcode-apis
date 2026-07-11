const prisma = require('../database/prisma');

const getAllEndpoints = async () => {
    return await prisma.endpoint.findMany({
        include: {
            category: true
        },
        orderBy: {
            path: 'asc'
        }
    });
};

const getEndpointById = async (id) => {
    const endpoint = await prisma.endpoint.findUnique({
        where: { id },
        include: {
            category: true
        }
    });
    if (!endpoint) throw { statusCode: 404, message: 'Endpoint not found' };
    return endpoint;
};

const createEndpoint = async (name, path, method, categoryId) => {
    // Validate category exists
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) throw { statusCode: 400, message: 'Category not found' };

    const existingPath = await prisma.endpoint.findUnique({ where: { path } });
    if (existingPath) throw { statusCode: 400, message: 'Endpoint path already exists' };

    return await prisma.endpoint.create({
        data: {
            name,
            path,
            method,
            categoryId
        },
        include: {
            category: true
        }
    });
};

const updateEndpoint = async (id, name, path, method, categoryId) => {
    const endpoint = await prisma.endpoint.findUnique({ where: { id } });
    if (!endpoint) throw { statusCode: 404, message: 'Endpoint not found' };

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) throw { statusCode: 400, message: 'Category not found' };

    const existingPath = await prisma.endpoint.findFirst({
        where: {
            path,
            id: { not: id }
        }
    });
    if (existingPath) throw { statusCode: 400, message: 'Endpoint path already exists' };

    return await prisma.endpoint.update({
        where: { id },
        data: {
            name,
            path,
            method,
            categoryId
        },
        include: {
            category: true
        }
    });
};

const deleteEndpoint = async (id) => {
    const endpoint = await prisma.endpoint.findUnique({ where: { id } });
    if (!endpoint) throw { statusCode: 404, message: 'Endpoint not found' };

    return await prisma.endpoint.delete({
        where: { id }
    });
};

const toggleEndpointStatus = async (id, isActive) => {
    const endpoint = await prisma.endpoint.findUnique({ where: { id } });
    if (!endpoint) throw { statusCode: 404, message: 'Endpoint not found' };

    return await prisma.endpoint.update({
        where: { id },
        data: { isActive },
        include: {
            category: true
        }
    });
};

module.exports = {
    getAllEndpoints,
    getEndpointById,
    createEndpoint,
    updateEndpoint,
    deleteEndpoint,
    toggleEndpointStatus
};
