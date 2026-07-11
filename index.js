const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');
const errorHandler = require('./middlewares/errorHandler');
const requestLogger = require('./middlewares/requestLogger');

// Require Routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const apikeyRoutes = require('./routes/apikey.routes');
const adminRoutes = require('./routes/admin.routes');
const categoryRoutes = require('./routes/category.routes');
const endpointRoutes = require('./routes/endpoint.routes');
const testRoutes = require('./routes/test.routes');

const PORT = process.env.PORT || 4000;
const app = express();

// Security Middlewares
app.use(helmet());

// Dynamic CORS configuration matching allowed origins (development + Vercel deployment + production)
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:4000'
];
if (process.env.FRONTEND_URL) {
    const urls = process.env.FRONTEND_URL.split(',').map(url => url.trim());
    allowedOrigins.push(...urls);
}
app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const isAllowed = allowedOrigins.includes(origin) || 
                          origin.endsWith('.vercel.app');
        callback(null, isAllowed);
    },
    credentials: true
}));

app.set('trust proxy', 1); // For rate limit behind reverse proxy (like Railway/Vercel)

// Rate Limiter: max 100 requests per 15 minutes
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Parsing Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request Logger (Database Logger)
app.use(requestLogger);

// Console Request Logger
app.use((req, res, next) => {
    logger.event(`[${req.method}] ${req.path}`);
    next();
});

// Static Files (Frontend UI)
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/keys', apikeyRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/endpoints', endpointRoutes);
app.use('/api/test', testRoutes);

// Frontend Routes (Catch-all for simple SPA or direct HTML files)
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'public', 'register.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/superadmin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'superadmin.html')));
app.get('/docs', (req, res) => res.sendFile(path.join(__dirname, 'public', 'docs.html')));

// 404 Handler for APIs
app.use('/api/*', (req, res) => {
    res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Global Error Handler
app.use(errorHandler);

const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
    console.log('');
    logger.ready(`Server started successfully on host ${HOST} port ${PORT}`);
    logger.info(`Local: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
    console.log('');
});

module.exports = app;
