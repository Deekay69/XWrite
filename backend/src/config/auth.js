const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-token-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

// Password hashing configuration
const SALT_ROUNDS = 12;

// Token utilities
const generateAccessToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
        issuer: 'xwrite-pro',
        audience: 'xwrite-pro-users'
    });
};

const generateRefreshToken = (payload) => {
    return jwt.sign(payload, JWT_REFRESH_SECRET, {
        expiresIn: JWT_REFRESH_EXPIRES_IN,
        issuer: 'xwrite-pro',
        audience: 'xwrite-pro-users'
    });
};

const verifyAccessToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET, {
            issuer: 'xwrite-pro',
            audience: 'xwrite-pro-users'
        });
    } catch (error) {
        throw new Error('Invalid access token');
    }
};

const verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, JWT_REFRESH_SECRET, {
            issuer: 'xwrite-pro',
            audience: 'xwrite-pro-users'
        });
    } catch (error) {
        throw new Error('Invalid refresh token');
    }
};

// Password utilities
const hashPassword = async (password) => {
    try {
        return await bcrypt.hash(password, SALT_ROUNDS);
    } catch (error) {
        throw new Error('Password hashing failed');
    }
};

const verifyPassword = async (password, hashedPassword) => {
    try {
        return await bcrypt.compare(password, hashedPassword);
    } catch (error) {
        throw new Error('Password verification failed');
    }
};

// Generate secure tokens
const generateSecureToken = (length = 32) => {
    return crypto.randomBytes(length).toString('hex');
};

const generateEmailVerificationToken = () => {
    return generateSecureToken(32);
};

const generatePasswordResetToken = () => {
    return generateSecureToken(32);
};

const generateTwoFactorSecret = () => {
    const speakeasy = require('speakeasy');
    return speakeasy.generateSecret({
        name: 'XWrite Pro',
        issuer: 'XWrite Pro'
    });
};

const verifyTwoFactorToken = (secret, token) => {
    const speakeasy = require('speakeasy');
    return speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token,
        window: 2
    });
};

// Session management utilities
const generateSessionId = () => {
    return generateSecureToken(16);
};

const generateCsrfToken = () => {
    return generateSecureToken(16);
};

// API key utilities
const generateApiKey = () => {
    const prefix = 'xwp_';
    const key = generateSecureToken(32);
    return prefix + key;
};

const hashApiKey = async (apiKey) => {
    return await hashPassword(apiKey);
};

// Rate limiting configurations
const rateLimitConfigs = {
    auth: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 5, // 5 attempts
        message: 'Too many authentication attempts, please try again later.'
    },
    general: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 100, // 100 requests
        message: 'Too many requests from this IP, please try again later.'
    },
    ai: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 50, // 50 AI requests
        message: 'AI analysis limit exceeded, please try again later.'
    },
    content: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 20, // 20 content creations
        message: 'Content creation limit exceeded, please try again later.'
    }
};

// CORS configuration
const corsOptions = {
    origin: function (origin, callback) {
        const allowedOrigins = [
            'http://localhost:3000',
            'http://localhost:8000',
            'https://xwritepro.com',
            'https://www.xwritepro.com'
        ];
        
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    optionsSuccessStatus: 200
};

// Security headers
const securityHeaders = {
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.tailwindcss.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com", "https://cdn.tailwindcss.com"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "https://api.openai.com", "https://api.anthropic.com"],
            frameAncestors: ["'none'"]
        }
    },
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
    }
};

// Cookie configuration
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
};

// Email verification configuration
const emailVerificationConfig = {
    tokenExpiry: 24 * 60 * 60 * 1000, // 24 hours
    resendCooldown: 60 * 1000 // 1 minute
};

// Password reset configuration
const passwordResetConfig = {
    tokenExpiry: 60 * 60 * 1000, // 1 hour
    cooldownPeriod: 15 * 60 * 1000 // 15 minutes
};

// Session configuration
const sessionConfig = {
    secret: process.env.SESSION_SECRET || 'your-session-secret-change-this',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
};

module.exports = {
    // JWT utilities
    generateAccessToken,
    generateRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    JWT_SECRET,
    JWT_REFRESH_SECRET,
    JWT_EXPIRES_IN,
    JWT_REFRESH_EXPIRES_IN,
    
    // Password utilities
    hashPassword,
    verifyPassword,
    SALT_ROUNDS,
    
    // Token generation
    generateSecureToken,
    generateEmailVerificationToken,
    generatePasswordResetToken,
    generateTwoFactorSecret,
    verifyTwoFactorToken,
    
    // Session management
    generateSessionId,
    generateCsrfToken,
    
    // API key utilities
    generateApiKey,
    hashApiKey,
    
    // Rate limiting
    rateLimitConfigs,
    
    // CORS
    corsOptions,
    
    // Security
    securityHeaders,
    cookieOptions,
    sessionConfig,
    
    // Email and password reset
    emailVerificationConfig,
    passwordResetConfig
};