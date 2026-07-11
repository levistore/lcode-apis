const prisma = require('../database/prisma');

const getAllCategories = async () => {
    return await prisma.category.findMany({
        include: {
            endpoints: true
        },
        orderBy: {
            name: 'asc'
        }
    });
};

const getCategoryById = async (id) => {
    const category = await prisma.category.findUnique({
        where: { id },
        include: {
            endpoints: true
        }
    });
    if (!category) throw { statusCode: 404, message: 'Category not found' };
    return category;
};

const createCategory = async (name) => {
    const existing = await prisma.category.findUnique({ where: { name } });
    if (existing) throw { statusCode: 400, message: 'Category name already exists' };

    return await prisma.category.create({
        data: { name }
    });
};

const updateCategory = async (id, name) => {
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) throw { statusCode: 404, message: 'Category not found' };

    const existingName = await prisma.category.findFirst({
        where: {
            name,
            id: { not: id }
        }
    });
    if (existingName) throw { statusCode: 400, message: 'Category name already exists' };

    return await prisma.category.update({
        where: { id },
        data: { name }
    });
};

const deleteCategory = async (id) => {
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) throw { statusCode: 404, message: 'Category not found' };

    return await prisma.category.delete({
        where: { id }
    });
};

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
};
