const categoryService = require('../services/category.service');
const { z } = require('zod');

const categorySchema = z.object({
    name: z.string().min(2).max(50)
});

const getCategories = async (req, res, next) => {
    try {
        const data = await categoryService.getAllCategories();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const getCategory = async (req, res, next) => {
    try {
        const { id } = req.params;
        const data = await categoryService.getCategoryById(id);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const createCategory = async (req, res, next) => {
    try {
        const { name } = categorySchema.parse(req.body);
        const data = await categoryService.createCategory(name);
        res.status(201).json({ success: true, message: 'Category created successfully', data });
    } catch (error) {
        next(error);
    }
};

const updateCategory = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name } = categorySchema.parse(req.body);
        const data = await categoryService.updateCategory(id, name);
        res.status(200).json({ success: true, message: 'Category updated successfully', data });
    } catch (error) {
        next(error);
    }
};

const deleteCategory = async (req, res, next) => {
    try {
        const { id } = req.params;
        await categoryService.deleteCategory(id);
        res.status(200).json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCategories,
    getCategory,
    createCategory,
    updateCategory,
    deleteCategory
};
