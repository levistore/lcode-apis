const express = require('express');
const router = express.Router();
const apiKeyAuth = require('../middlewares/apiKeyAuth');

router.get('/hello', apiKeyAuth, (req, res) => {
    const name = req.query.name || 'World';
    res.status(200).json({
        success: true,
        message: `Hello, ${name}! Your API key is active.`,
        data: {
            requester: req.user.username,
            timestamp: new Date().toISOString(),
            apiKey: req.apiKey
        }
    });
});

module.exports = router;
