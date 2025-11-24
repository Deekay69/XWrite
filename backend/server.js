const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const app = express();

// Load environment variables
require('dotenv').config();

// Import routes
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/users');
const contentRoutes = require('./src/routes/content');
const analyticsRoutes = require('./src/routes/analytics');
const aiRoutes = require('./src/routes/ai');
const billingRoutes = require('./src/routes/billing');

// Import middleware
const authMiddleware = require('./src/middleware/auth');
const errorHandler = require('./src/middleware/errorHandler');

// Import database connection
const { sequelize } = require('./src/config/database');
const redisClient = require('./src/config/redis');

// Basic security middleware
app.use(helmet({
    contentSecurityPolicy: false, // Will be handled by frontend
    crossOriginEmbedderPolicy: false
}));

// CORS configuration
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    optionsSuccessStatus: 200
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Rate limiting
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: {
        error: 'Too many requests from this IP, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 auth requests per windowMs
    message: {
        error: 'Too many authentication attempts, please try again later.'
    },
    skipSuccessfulRequests: true
});

const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 50, // Limit each IP to 50 AI requests per hour
    message: {
        error: 'AI analysis limit exceeded, please try again later.'
    }
});

// Apply rate limiting
app.use('/api/', generalLimiter);
app.use('/api/auth/', authLimiter);
app.use('/api/ai/', aiLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// API documentation endpoint
app.get('/api/docs', (req, res) => {
    res.json({
        name: 'XWrite Pro API',
        version: '1.0.0',
        description: 'AI-powered writing assistant API',
        endpoints: {
            authentication: {
                'POST /api/auth/register': 'Register new user',
                'POST /api/auth/login': 'Login user',
                'POST /api/auth/logout': 'Logout user',
                'POST /api/auth/refresh': 'Refresh access token',
                'POST /api/auth/forgot-password': 'Request password reset',
                'POST /api/auth/reset-password': 'Reset password'
            },
            users: {
                'GET /api/users/profile': 'Get user profile',
                'PUT /api/users/profile': 'Update user profile',
                'GET /api/users/settings': 'Get user settings',
                'PUT /api/users/settings': 'Update user settings'
            },
            content: {
                'GET /api/content': 'Get user content',
                'POST /api/content': 'Create new content',
                'GET /api/content/:id': 'Get specific content',
                'PUT /api/content/:id': 'Update content',
                'DELETE /api/content/:id': 'Delete content',
                'POST /api/content/analyze': 'Analyze content',
                'POST /api/content/generate-ideas': 'Generate content ideas'
            },
            analytics: {
                'GET /api/analytics/overview': 'Get analytics overview',
                'GET /api/analytics/performance': 'Get performance metrics',
                'GET /api/analytics/engagement': 'Get engagement analytics',
                'GET /api/analytics/writing-patterns': 'Get writing pattern analysis'
            },
            ai: {
                'POST /api/ai/analyze-writing': 'Analyze writing with AI',
                'POST /api/ai/generate-content': 'Generate content with AI',
                'POST /api/ai/suggest-improvements': 'Get AI improvement suggestions'
            }
        }
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/content', authMiddleware, contentRoutes);
app.use('/api/analytics', authMiddleware, analyticsRoutes);
app.use('/api/ai', authMiddleware, aiRoutes);
app.use('/api/billing', authMiddleware, billingRoutes);

// Serve static files (for production)
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../frontend')));
    
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/index.html'));
    });
}

// Error handling middleware (must be last)
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        message: 'The requested endpoint does not exist.'
    });
});

// Database connection and server startup
const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // Test database connection
        await sequelize.authenticate();
        console.log('✅ Database connection established successfully.');
        
        // Test Redis connection
        await redisClient.ping();
        console.log('✅ Redis connection established successfully.');
        
        // Sync database models
        if (process.env.NODE_ENV === 'development') {
            await sequelize.sync({ alter: true });
            console.log('📊 Database models synchronized.');
        }
        
        // Start server
        const server = app.listen(PORT, () => {
            console.log(`🚀 XWrite Pro API server running on port ${PORT}`);
            console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`🔗 Health check: http://localhost:${PORT}/health`);
            console.log(`📚 API docs: http://localhost:${PORT}/api/docs`);
        });
        
        // Graceful shutdown
        process.on('SIGTERM', () => {
            console.log('🛑 SIGTERM received, shutting down gracefully');
            server.close(async () => {
                console.log('🔌 HTTP server closed');
                await sequelize.close();
                console.log('📊 Database connection closed');
                await redisClient.disconnect();
                console.log('🔴 Redis connection closed');
                process.exit(0);
            });
        });
        
        process.on('SIGINT', () => {
            console.log('🛑 SIGINT received, shutting down gracefully');
            server.close(async () => {
                console.log('🔌 HTTP server closed');
                await sequelize.close();
                console.log('📊 Database connection closed');
                await redisClient.disconnect();
                console.log('🔴 Redis connection closed');
                process.exit(0);
            });
        });
        
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Start the server
startServer();

module.exports = app;