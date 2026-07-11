const authService = require('../services/auth.service');
const { z } = require('zod');

const registerSchema = z.object({
    username: z.string().min(3).max(30),
    email: z.string().email(),
    password: z.string().min(6)
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6)
});

const register = async (req, res, next) => {
    try {
        const { username, email, password } = registerSchema.parse(req.body);
        const data = await authService.registerUser(username, email, password);
        res.status(201).json({ success: true, message: 'User registered successfully', data });
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const data = await authService.loginUser(email, password);
        res.status(200).json({ success: true, message: 'Login successful', data });
    } catch (error) {
        next(error);
    }
};

const logout = async (req, res, next) => {
    try {
        await authService.logoutUser(req.user.id);
        res.status(200).json({ success: true, message: 'Logout successful' });
    } catch (error) {
        next(error);
    }
};

const refreshToken = async (req, res, next) => {
    try {
        const { token } = req.body;
        if (!token) throw { statusCode: 400, message: 'Refresh token is required' };
        
        const data = await authService.refreshAccessToken(token);
        res.status(200).json({ success: true, message: 'Token refreshed successfully', data });
    } catch (error) {
        next(error);
    }
};

const me = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            data: {
                id: req.user.id,
                username: req.user.username,
                email: req.user.email,
                role: req.user.role.name
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, logout, refreshToken, me };
