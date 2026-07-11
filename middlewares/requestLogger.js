const prisma = require('../database/prisma');

const requestLogger = (req, res, next) => {
    const start = Date.now();

    res.on('finish', async () => {
        const duration = Date.now() - start;
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
        
        // Retrieve userId from req.user (populated by authMiddleware)
        const userId = req.user ? req.user.id : null;
        
        // Try to get API key from headers or query parameters
        let apiKey = req.headers['x-api-key'] || req.headers['api-key'] || req.query.key || req.query.apiKey || null;

        // If the path is static file or asset, we can skip db logging to save space/noise, or log everything.
        // Let's only log API paths (/api/*) to avoid cluttering the DB with static asset requests.
        if (!req.path.startsWith('/api')) {
            return;
        }

        try {
            await prisma.requestLog.create({
                data: {
                    ip: String(ip),
                    method: req.method,
                    path: req.originalUrl || (req.baseUrl + req.path),
                    statusCode: res.statusCode,
                    duration,
                    apiKey,
                    userId
                }
            });
        } catch (err) {
            // Silently fail request log creation so it doesn't crash the server/response
            console.error('Failed to save request log to DB:', err);
        }
    });

    next();
};

module.exports = requestLogger;
