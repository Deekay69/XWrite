const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { AuthenticationError, AuthorizationError } = require('./errorHandler');
const { verifyAccessToken } = require('../config/auth');

// Authentication middleware
const authenticate = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            throw new AuthenticationError('No token provided');
        }
        
        // Verify token
        const decoded = verifyAccessToken(token);
        
        // Find user
        const user = await User.findByPk(decoded.id);
        
        if (!user) {
            throw new AuthenticationError('User not found');
        }
        
        if (!user.email_verified) {
            throw new AuthenticationError('Please verify your email address');
        }
        
        if (user.isLocked()) {
            throw new AuthenticationError('Account is locked due to too many failed login attempts');
        }
        
        // Check if account is active
        if (user.subscription_status === 'suspended') {
            throw new AuthenticationError('Account has been suspended');
        }
        
        // Add user to request object
        req.user = user;
        
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return next(new AuthenticationError('Invalid token'));
        }
        if (error.name === 'TokenExpiredError') {
            return next(new AuthenticationError('Token has expired'));
        }
        next(error);
    }
};

// Optional authentication middleware
const optionalAuth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            return next();
        }
        
        try {
            const decoded = verifyAccessToken(token);
            const user = await User.findByPk(decoded.id);
            
            if (user && user.email_verified && !user.isLocked()) {
                req.user = user;
            }
        } catch (error) {
            // Ignore token errors for optional auth
        }
        
        next();
    } catch (error) {
        next();
    }
};

// Authorization middleware - check if user has required role
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AuthenticationError('Authentication required'));
        }
        
        if (!roles.includes(req.user.role)) {
            return next(new AuthorizationError('Insufficient permissions'));
        }
        
        next();
    };
};

// Subscription tier authorization
const requireSubscription = (tier) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AuthenticationError('Authentication required'));
        }
        
        const userTier = req.user.subscription_tier;
        const subscriptionTiers = ['free', 'starter', 'professional', 'enterprise'];
        const userTierIndex = subscriptionTiers.indexOf(userTier);
        const requiredTierIndex = subscriptionTiers.indexOf(tier);
        
        if (userTierIndex < requiredTierIndex) {
            return next(new AuthorizationError(`This feature requires a ${tier} subscription or higher`));
        }
        
        // Check if subscription is active
        if (req.user.subscription_status !== 'active' && req.user.subscription_status !== 'trialing') {
            return next(new AuthorizationError('Your subscription is not active'));
        }
        
        // Check trial expiration
        if (req.user.trial_ends_at && new Date() > req.user.trial_ends_at) {
            return next(new AuthorizationError('Your trial has expired'));
        }
        
        next();
    };
};

// API key authentication
const apiKeyAuth = async (req, res, next) => {
    try {
        const apiKey = req.header('X-API-Key') || req.query.apiKey;
        
        if (!apiKey) {
            throw new AuthenticationError('API key required');
        }
        
        const user = await User.findOne({ where: { api_key: apiKey } });
        
        if (!user) {
            throw new AuthenticationError('Invalid API key');
        }
        
        if (!user.email_verified) {
            throw new AuthenticationError('Email verification required');
        }
        
        if (user.isLocked()) {
            throw new AuthenticationError('Account is locked');
        }
        
        // Update API key usage
        await user.update({ api_key_last_used: new Date() });
        
        req.user = user;
        req.authMethod = 'api_key';
        
        next();
    } catch (error) {
        next(error);
    }
};

// Content ownership verification
const verifyContentOwnership = async (req, res, next) => {
    try {
        const { Content } = require('../models');
        const contentId = req.params.id || req.params.contentId;
        
        if (!contentId) {
            return next(new AuthorizationError('Content ID required'));
        }
        
        const content = await Content.findByPk(contentId);
        
        if (!content) {
            return next(new NotFoundError('Content not found'));
        }
        
        if (content.user_id !== req.user.id) {
            return next(new AuthorizationError('You do not own this content'));
        }
        
        req.content = content;
        next();
    } catch (error) {
        next(error);
    }
};

// Rate limiting for specific endpoints
const rateLimitByTier = async (req, res, next) => {
    try {
        const { redisClient } = require('../config/redis');
        const user = req.user;
        
        if (!user) {
            return next();
        }
        
        const key = `rate_limit:${user.id}:${req.route.path}`;
        const current = await redisClient.incr(key);
        
        if (current === 1) {
            await redisClient.expire(key, 3600); // 1 hour window
        }
        
        // Define limits by subscription tier
        const limits = {
            free: 10,
            starter: 50,
            professional: 200,
            enterprise: 1000
        };
        
        const limit = limits[user.subscription_tier] || limits.free;
        
        if (current > limit) {
            return next(new RateLimitError(`Rate limit exceeded. You have used ${current} of ${limit} requests this hour.`));
        }
        
        // Add rate limit headers
        res.setHeader('X-RateLimit-Limit', limit);
        res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - current));
        res.setHeader('X-RateLimit-Reset', new Date(Date.now() + 3600000).toISOString());
        
        next();
    } catch (error) {
        next(error);
    }
};

// Two-factor authentication verification
const verifyTwoFactor = async (req, res, next) => {
    try {
        const { token } = req.body;
        
        if (!token) {
            return next(new AuthenticationError('Two-factor authentication token required'));
        }
        
        const user = req.user;
        
        if (!user.two_factor_enabled || !user.two_factor_secret) {
            return next(new AuthenticationError('Two-factor authentication is not enabled for this user'));
        }
        
        const { verifyTwoFactorToken } = require('../config/auth');
        const isValid = verifyTwoFactorToken(user.two_factor_secret, token);
        
        if (!isValid) {
            return next(new AuthenticationError('Invalid two-factor authentication token'));
        }
        
        req.twoFactorVerified = true;
        next();
    } catch (error) {
        next(error);
    }
};

// Email verification check
const requireEmailVerification = (req, res, next) => {
    if (!req.user.email_verified) {
        return next(new AuthenticationError('Please verify your email address to access this feature'));
    }
    next();
};

// Account status check
const checkAccountStatus = (req, res, next) => {
    const user = req.user;
    
    if (user.isLocked()) {
        return next(new AuthenticationError('Account is locked due to security concerns'));
    }
    
    if (user.subscription_status === 'suspended') {
        return next(new AuthorizationError('Account has been suspended'));
    }
    
    next();
};

module.exports = {
    authenticate,
    optionalAuth,
    authorize,
    requireSubscription,
    apiKeyAuth,
    verifyContentOwnership,
    rateLimitByTier,
    verifyTwoFactor,
    requireEmailVerification,
    checkAccountStatus
};