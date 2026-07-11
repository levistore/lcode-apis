const prisma = require('../database/prisma');

const apiKeyAuth = async (req, res, next) => {
    try {
        const apiKey = req.headers['x-api-key'] || req.headers['api-key'] || req.query.key || req.query.apiKey;
        
        if (!apiKey) {
            return res.status(401).json({ success: false, message: 'Unauthorized: API Key is missing' });
        }

        const dbKey = await prisma.apiKey.findUnique({
            where: { key: apiKey },
            include: {
                user: {
                    include: {
                        role: true
                    }
                }
            }
        });

        if (!dbKey) {
            return res.status(401).json({ success: false, message: 'Unauthorized: Invalid API Key' });
        }

        if (!dbKey.isActive) {
            return res.status(403).json({ success: false, message: 'Forbidden: API Key is disabled' });
        }

        if (dbKey.user.isSuspended) {
            return res.status(403).json({ success: false, message: 'Forbidden: Associated user account is suspended' });
        }

        // Increment total request hits on the key
        await prisma.apiKey.update({
            where: { id: dbKey.id },
            data: { requests: { increment: 1 } }
        });

        // Store details in request for use down the line
        req.user = dbKey.user;
        req.apiKey = dbKey.key;
        
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = apiKeyAuth;
