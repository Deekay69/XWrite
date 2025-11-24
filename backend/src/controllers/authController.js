const { User } = require('../models');
const { AppError, ValidationError, AuthenticationError } = require('../middleware/errorHandler');
const { 
    generateAccessToken, 
    generateRefreshToken, 
    verifyRefreshToken,
    hashPassword, 
    verifyPassword,
    generateEmailVerificationToken,
    generatePasswordResetToken,
    hashApiKey
} = require('../config/auth');
const { emailService } = require('../services/emailService');
const { redisClient } = require('../config/redis');
const Joi = require('joi');

// Validation schemas
const registerSchema = Joi.object({
    email: Joi.string().email().required(),
    username: Joi.string().alphanum().min(3).max(30).required(),
    password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\\$%\\^&\\*])')).required(),
    first_name: Joi.string().min(1).max(100).optional(),
    last_name: Joi.string().min(1).max(100).optional()
});

const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
});

const forgotPasswordSchema = Joi.object({
    email: Joi.string().email().required()
});

const resetPasswordSchema = Joi.object({
    token: Joi.string().required(),
    password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\\$%\\^&\\*])')).required()
});

class AuthController {
    // User registration
    async register(req, res, next) {
        try {
            // Validate input
            const { error, value } = registerSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { email, username, password, first_name, last_name } = value;
            
            // Check if user already exists
            const existingUser = await User.findOne({
                where: {
                    [require('sequelize').Op.or]: [
                        { email: email.toLowerCase() },
                        { username: username.toLowerCase() }
                    ]
                }
            });
            
            if (existingUser) {
                if (existingUser.email === email.toLowerCase()) {
                    throw new ValidationError('Email already registered');
                } else {
                    throw new ValidationError('Username already taken');
                }
            }
            
            // Create user
            const user = await User.create({
                email,
                username,
                password_hash: password, // Will be hashed by model hook
                first_name,
                last_name,
                email_verification_token: generateEmailVerificationToken()
            });
            
            // Send welcome email
            await emailService.sendWelcomeEmail(user);
            
            // Send verification email
            await emailService.sendEmailVerification(user, user.email_verification_token);
            
            // Generate tokens
            const accessToken = generateAccessToken({ id: user.id, email: user.email });
            const refreshToken = generateRefreshToken({ id: user.id, email: user.email });
            
            // Store refresh token in Redis
            await redisClient.setWithExpiry(
                `refresh_token:${user.id}`,
                refreshToken,
                7 * 24 * 60 * 60 // 7 days
            );
            
            res.status(201).json({
                success: true,
                message: 'Registration successful. Please check your email to verify your account.',
                data: {
                    user: {
                        id: user.id,
                        email: user.email,
                        username: user.username,
                        first_name: user.first_name,
                        last_name: user.last_name,
                        email_verified: user.email_verified,
                        subscription_tier: user.subscription_tier,
                        created_at: user.created_at
                    },
                    access_token: accessToken,
                    refresh_token: refreshToken
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // User login
    async login(req, res, next) {
        try {
            // Validate input
            const { error, value } = loginSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { email, password } = value;
            
            // Find user
            const user = await User.findOne({ where: { email: email.toLowerCase() } });
            
            if (!user) {
                throw new AuthenticationError('Invalid credentials');
            }
            
            // Check if account is locked
            if (user.isLocked()) {
                throw new AuthenticationError('Account is locked due to too many failed login attempts');
            }
            
            // Verify password
            const isPasswordValid = await verifyPassword(password, user.password_hash);
            
            if (!isPasswordValid) {
                // Increment login attempts
                await user.incLoginAttempts();
                throw new AuthenticationError('Invalid credentials');
            }
            
            // Reset login attempts on successful login
            await user.resetLoginAttempts();
            
            // Update last login
            await user.update({ last_login: new Date() });
            
            // Check email verification
            if (!user.email_verified) {
                throw new AuthenticationError('Please verify your email address before logging in');
            }
            
            // Generate tokens
            const accessToken = generateAccessToken({ id: user.id, email: user.email });
            const refreshToken = generateRefreshToken({ id: user.id, email: user.email });
            
            // Store refresh token in Redis
            await redisClient.setWithExpiry(
                `refresh_token:${user.id}`,
                refreshToken,
                7 * 24 * 60 * 60 // 7 days
            );
            
            res.json({
                success: true,
                message: 'Login successful',
                data: {
                    user: {
                        id: user.id,
                        email: user.email,
                        username: user.username,
                        first_name: user.first_name,
                        last_name: user.last_name,
                        email_verified: user.email_verified,
                        subscription_tier: user.subscription_tier,
                        subscription_status: user.subscription_status,
                        created_at: user.created_at
                    },
                    access_token: accessToken,
                    refresh_token: refreshToken
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // User logout
    async logout(req, res, next) {
        try {
            const user = req.user;
            
            // Remove refresh token from Redis
            await redisClient.del(`refresh_token:${user.id}`);
            
            res.json({
                success: true,
                message: 'Logout successful'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Refresh access token
    async refreshToken(req, res, next) {
        try {
            const { refresh_token } = req.body;
            
            if (!refresh_token) {
                throw new AuthenticationError('Refresh token required');
            }
            
            // Verify refresh token
            const decoded = verifyRefreshToken(refresh_token);
            
            // Check if token matches stored token
            const storedToken = await redisClient.get(`refresh_token:${decoded.id}`);
            
            if (!storedToken || storedToken !== refresh_token) {
                throw new AuthenticationError('Invalid refresh token');
            }
            
            // Find user
            const user = await User.findByPk(decoded.id);
            
            if (!user || !user.email_verified) {
                throw new AuthenticationError('User not found or not verified');
            }
            
            // Generate new access token
            const newAccessToken = generateAccessToken({ id: user.id, email: user.email });
            
            // Optionally generate new refresh token
            const newRefreshToken = generateRefreshToken({ id: user.id, email: user.email });
            
            // Update stored refresh token
            await redisClient.setWithExpiry(
                `refresh_token:${user.id}`,
                newRefreshToken,
                7 * 24 * 60 * 60 // 7 days
            );
            
            res.json({
                success: true,
                message: 'Token refreshed successfully',
                data: {
                    access_token: newAccessToken,
                    refresh_token: newRefreshToken
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Email verification
    async verifyEmail(req, res, next) {
        try {
            const { token } = req.query;
            
            if (!token) {
                throw new ValidationError('Verification token required');
            }
            
            // Find user with matching verification token
            const user = await User.findOne({
                where: {
                    email_verification_token: token,
                    email_verification_expires: {
                        [require('sequelize').Op.gt]: new Date()
                    }
                }
            });
            
            if (!user) {
                throw new ValidationError('Invalid or expired verification token');
            }
            
            // Update user as verified
            await user.update({
                email_verified: true,
                email_verification_token: null,
                email_verification_expires: null
            });
            
            res.json({
                success: true,
                message: 'Email verified successfully'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Resend verification email
    async resendVerification(req, res, next) {
        try {
            const { email } = req.body;
            
            if (!email) {
                throw new ValidationError('Email required');
            }
            
            // Find user
            const user = await User.findOne({ where: { email: email.toLowerCase() } });
            
            if (!user) {
                throw new NotFoundError('User not found');
            }
            
            if (user.email_verified) {
                throw new ValidationError('Email already verified');
            }
            
            // Check cooldown period (1 minute)
            const lastSent = await redisClient.get(`verification_email_sent:${user.id}`);
            if (lastSent) {
                throw new ValidationError('Please wait before requesting another verification email');
            }
            
            // Generate new verification token
            const verificationToken = generateEmailVerificationToken();
            
            await user.update({
                email_verification_token: verificationToken,
                email_verification_expires: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
            });
            
            // Send verification email
            await emailService.sendEmailVerification(user, verificationToken);
            
            // Set cooldown
            await redisClient.setWithExpiry(`verification_email_sent:${user.id}`, 'true', 60); // 1 minute
            
            res.json({
                success: true,
                message: 'Verification email sent successfully'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Forgot password
    async forgotPassword(req, res, next) {
        try {
            const { error, value } = forgotPasswordSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { email } = value;
            
            // Find user
            const user = await User.findOne({ where: { email: email.toLowerCase() } });
            
            if (!user) {
                // Don't reveal if email exists or not
                return res.json({
                    success: true,
                    message: 'If an account with that email exists, a password reset email has been sent'
                });
            }
            
            // Check cooldown period (15 minutes)
            const lastSent = await redisClient.get(`password_reset_sent:${user.id}`);
            if (lastSent) {
                return res.json({
                    success: true,
                    message: 'If an account with that email exists, a password reset email has been sent'
                });
            }
            
            // Generate reset token
            const resetToken = generatePasswordResetToken();
            
            await user.update({
                password_reset_token: resetToken,
                password_reset_expires: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
            });
            
            // Send password reset email
            await emailService.sendPasswordReset(user, resetToken);
            
            // Set cooldown
            await redisClient.setWithExpiry(`password_reset_sent:${user.id}`, 'true', 15 * 60); // 15 minutes
            
            res.json({
                success: true,
                message: 'If an account with that email exists, a password reset email has been sent'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Reset password
    async resetPassword(req, res, next) {
        try {
            const { error, value } = resetPasswordSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { token, password } = value;
            
            // Find user with matching reset token
            const user = await User.findOne({
                where: {
                    password_reset_token: token,
                    password_reset_expires: {
                        [require('sequelize').Op.gt]: new Date()
                    }
                }
            });
            
            if (!user) {
                throw new ValidationError('Invalid or expired reset token');
            }
            
            // Update password
            await user.update({
                password_hash: password, // Will be hashed by model hook
                password_reset_token: null,
                password_reset_expires: null
            });
            
            // Remove all refresh tokens
            await redisClient.del(`refresh_token:${user.id}`);
            
            res.json({
                success: true,
                message: 'Password reset successfully'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Generate API key
    async generateApiKey(req, res, next) {
        try {
            const user = req.user;
            
            // Generate new API key
            const apiKey = require('crypto').randomBytes(32).toString('hex');
            const hashedApiKey = await hashApiKey(apiKey);
            
            // Update user with new API key
            await user.update({
                api_key: hashedApiKey,
                api_key_last_used: null
            });
            
            // Only return the API key once
            res.json({
                success: true,
                message: 'API key generated successfully',
                data: {
                    api_key: apiKey, // Only shown once
                    user_id: user.id
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Revoke API key
    async revokeApiKey(req, res, next) {
        try {
            const user = req.user;
            
            await user.update({
                api_key: null,
                api_key_last_used: null
            });
            
            res.json({
                success: true,
                message: 'API key revoked successfully'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get current user info
    async getCurrentUser(req, res, next) {
        try {
            const user = req.user;
            
            res.json({
                success: true,
                data: {
                    user: {
                        id: user.id,
                        email: user.email,
                        username: user.username,
                        first_name: user.first_name,
                        last_name: user.last_name,
                        avatar_url: user.avatar_url,
                        bio: user.bio,
                        website: user.website,
                        twitter_handle: user.twitter_handle,
                        email_verified: user.email_verified,
                        subscription_tier: user.subscription_tier,
                        subscription_status: user.subscription_status,
                        trial_ends_at: user.trial_ends_at,
                        last_login: user.last_login,
                        created_at: user.created_at,
                        api_key: !!user.api_key,
                        preferences: user.preferences,
                        metadata: user.metadata
                    }
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AuthController();