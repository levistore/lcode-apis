const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { authMiddleware, requireRole } = require('../middlewares/auth');

// Public routes (anyone can view categories for documentation)
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategory);

// Only Admins or Super Admins can manage categories
router.use(authMiddleware);
router.use(requireRole(['Admin', 'Super Admin']));

router.post('/', categoryController.createCategory);
router.put('/:id', categoryController.updateCategory);
router.delete('/:id', categoryController.deleteCategory);

module.exports = router;
