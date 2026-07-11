const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../database/prisma');

const generateTokens = (userId) => {
    const accessToken = jwt.sign(
        { userId },
        process.env.JWT_SECRET || 'your-super-secret-jwt-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );
    const refreshToken = jwt.sign(
        { userId },
        process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key',
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );
    return { accessToken, refreshToken };
};

const registerUser = async (username, email, password) => {
    // Check if user exists
    const existingUser = await prisma.user.findFirst({
        where: { OR: [{ email }, { username }] }
    });
    if (existingUser) {
        throw { statusCode: 400, message: 'User with this email or username already exists' };
    }

    // Default to 'User' role, creating it if it doesn't exist
    let userRole = await prisma.role.findUnique({ where: { name: 'User' } });
    if (!userRole) {
        userRole = await prisma.role.create({ data: { name: 'User' } });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newUser = await prisma.user.create({
        data: {
            username,
            email,
            password: hashedPassword,
            roleId: userRole.id
        }
    });

    const { accessToken, refreshToken } = generateTokens(newUser.id);
    
    await prisma.user.update({
        where: { id: newUser.id },
        data: { refreshToken }
    });

    return { user: { id: newUser.id, username: newUser.username, email: newUser.email }, accessToken, refreshToken };
};

const loginUser = async (email, password) => {
    const user = await prisma.user.findUnique({ where: { email }, include: { role: true } });
    if (!user) {
        throw { statusCode: 401, message: 'Invalid credentials' };
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw { statusCode: 401, message: 'Invalid credentials' };
    }

    const { accessToken, refreshToken } = generateTokens(user.id);
    
    await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken }
    });

    return { 
        user: { id: user.id, username: user.username, email: user.email, role: user.role.name }, 
        accessToken, 
        refreshToken 
    };
};

const logoutUser = async (userId) => {
    await prisma.user.update({
        where: { id: userId },
        data: { refreshToken: null }
    });
    return true;
};

const refreshAccessToken = async (token) => {
    try {
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key');
        
        const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
        if (!user || user.refreshToken !== token) {
            throw new Error();
        }

        const tokens = generateTokens(user.id);
        
        await prisma.user.update({
            where: { id: user.id },
            data: { refreshToken: tokens.refreshToken }
        });

        return tokens;
    } catch (e) {
        throw { statusCode: 401, message: 'Invalid or expired refresh token' };
    }
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken
};
