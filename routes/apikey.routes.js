const express = require('express');
const router = express.Router();
const apikeyController = require('../controllers/apikey.controller');
const { authMiddleware } = require('../middlewares/auth');

router.use(authMiddleware); // All API key routes require authentication

router.get('/', apikeyController.getKeys);
router.post('/', apikeyController.createKey);
router.patch('/:id/toggle', apikeyController.toggleKey);
router.patch('/:id/regenerate', apikeyController.regenerateKey);
router.delete('/:id', apikeyController.deleteKey);

module.exports = router;
