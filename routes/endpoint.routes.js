const express = require('express');
const router = express.Router();
const endpointController = require('../controllers/endpoint.controller');
const { authMiddleware, requireRole } = require('../middlewares/auth');

// Public routes (anyone can view endpoints for documentation)
router.get('/', endpointController.getEndpoints);
router.get('/:id', endpointController.getEndpoint);

// Only Admins or Super Admins can manage endpoints
router.use(authMiddleware);
router.use(requireRole(['Admin', 'Super Admin']));

router.post('/', endpointController.createEndpoint);
router.put('/:id', endpointController.updateEndpoint);
router.delete('/:id', endpointController.deleteEndpoint);
router.patch('/:id/toggle', endpointController.toggleEndpoint);

module.exports = router;
