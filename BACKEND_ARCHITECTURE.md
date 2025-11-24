# XWrite Pro - Backend Architecture

## Overview
This document outlines the backend architecture for XWrite Pro, transforming it from a static demo into a full-fledged SaaS application with real AI integration, user authentication, data persistence, and advanced analytics.

## Architecture Stack

### Backend Framework
- **Node.js**: JavaScript runtime
- **Express.js**: Web application framework
- **TypeScript**: Type-safe development (optional)

### Database
- **Primary**: PostgreSQL for structured data
- **Cache**: Redis for session management and caching
- **Search**: Elasticsearch for content search (optional)

### Authentication
- **JWT**: JSON Web Tokens for session management
- **OAuth 2.0**: Social login integration (Google, Twitter)
- **Bcrypt**: Password hashing

### AI Integration
- **OpenAI GPT-4**: Advanced text analysis and generation
- **Anthropic Claude**: Alternative AI model
- **Custom Models**: Fine-tuned models for specific tasks

### External APIs
- **X (Twitter) API**: Content posting and analytics
- **SendGrid**: Email notifications
- **Stripe**: Payment processing

### Infrastructure
- **Docker**: Containerization
- **AWS/GCP/Azure**: Cloud hosting
- **Load Balancer**: Traffic distribution
- **CDN**: Content delivery

## Project Structure

```
xwrite-pro/
├── frontend/                 # Updated frontend files
│   ├── index.html
│   ├── dashboard.html
│   ├── analytics.html
│   ├── main.js
│   └── resources/
├── backend/                  # New backend directory
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   │   ├── database.js
│   │   │   ├── auth.js
│   │   │   └── ai.js
│   │   ├── controllers/     # Route controllers
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── contentController.js
│   │   │   └── analyticsController.js
│   │   ├── models/          # Database models
│   │   │   ├── User.js
│   │   │   ├── Content.js
│   │   │   └── Analytics.js
│   │   ├── routes/          # API routes
│   │   │   ├── auth.js
│   │   │   ├── users.js
│   │   │   ├── content.js
│   │   │   └── analytics.js
│   │   ├── middleware/      # Custom middleware
│   │   │   ├── auth.js
│   │   │   ├── validation.js
│   │   │   └── rateLimiter.js
│   │   ├── services/        # Business logic
│   │   │   ├── aiService.js
│   │   │   ├── emailService.js
│   │   │   └── paymentService.js
│   │   ├── utils/           # Utility functions
│   │   │   ├── helpers.js
│   │   │   └── validators.js
│   │   └── app.js           # Express app setup
│   ├── tests/               # Test files
│   ├── package.json
│   ├── .env.example
│   └── server.js
├── docker-compose.yml
├── Dockerfile
├── .gitignore
├── package.json
└── README.md
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url VARCHAR(500),
    bio TEXT,
    website VARCHAR(500),
    twitter_handle VARCHAR(100),
    email_verified BOOLEAN DEFAULT false,
    subscription_tier VARCHAR(20) DEFAULT 'free',
    subscription_status VARCHAR(20) DEFAULT 'active',
    trial_ends_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Content Table
```sql
CREATE TABLE content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500),
    content TEXT NOT NULL,
    content_type VARCHAR(20) DEFAULT 'post', -- post, thread, reply
    status VARCHAR(20) DEFAULT 'draft', -- draft, published, scheduled
    scheduled_for TIMESTAMP,
    published_at TIMESTAMP,
    platform VARCHAR(50) DEFAULT 'twitter',
    platform_post_id VARCHAR(100),
    engagement_score INTEGER,
    readability_score FLOAT,
    tone_analysis JSONB,
    word_count INTEGER,
    character_count INTEGER,
    hashtags TEXT[],
    mentions TEXT[],
    urls TEXT[],
    media_urls TEXT[],
    is_thread BOOLEAN DEFAULT false,
    thread_position INTEGER,
    thread_parent_id UUID REFERENCES content(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Analytics Table
```sql
CREATE TABLE analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content_id UUID REFERENCES content(id) ON DELETE CASCADE,
    metric_type VARCHAR(50) NOT NULL, -- impressions, likes, retweets, replies, clicks
    metric_value INTEGER NOT NULL,
    platform VARCHAR(50) DEFAULT 'twitter',
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Writing Analysis Table
```sql
CREATE TABLE writing_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID REFERENCES content(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    analysis_type VARCHAR(50) NOT NULL, -- grammar, tone, readability, engagement
    score FLOAT,
    feedback TEXT,
    suggestions JSONB,
    highlights JSONB, -- Specific text ranges with issues
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Subscriptions Table
```sql
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    stripe_customer_id VARCHAR(100) UNIQUE,
    stripe_subscription_id VARCHAR(100) UNIQUE,
    plan_id VARCHAR(50) NOT NULL,
    plan_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    current_period_start TIMESTAMP,
    current_period_end TIMESTAMP,
    cancel_at_period_end BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## API Endpoints

### Authentication
```javascript
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
GET    /api/auth/verify-email
POST   /api/auth/resend-verification
```

### User Management
```javascript
GET    /api/users/profile
PUT    /api/users/profile
DELETE /api/users/account
GET    /api/users/settings
PUT    /api/users/settings
```

### Content Management
```javascript
GET    /api/content
POST   /api/content
GET    /api/content/:id
PUT    /api/content/:id
DELETE /api/content/:id
POST   /api/content/analyze
POST   /api/content/generate-ideas
POST   /api/content/schedule
POST   /api/content/publish
```

### Analytics
```javascript
GET    /api/analytics/overview
GET    /api/analytics/performance
GET    /api/analytics/engagement
GET    /api/analytics/writing-patterns
GET    /api/analytics/audience-insights
GET    /api/analytics/competitors
```

### AI Services
```javascript
POST   /api/ai/analyze-writing
POST   /api/ai/generate-content
POST   /api/ai/suggest-improvements
POST   /api/ai/predict-engagement
POST   /api/ai/generate-ideas
```

### Subscriptions
```javascript
GET    /api/billing/plans
POST   /api/billing/subscribe
PUT    /api/billing/update-plan
DELETE /api/billing/cancel
GET    /api/billing/invoices
POST   /api/billing/webhook
```

## AI Integration

### Writing Analysis Service
```javascript
class AIWritingService {
    async analyzeWriting(content, options = {}) {
        const analysis = {
            readability: await this.analyzeReadability(content),
            tone: await this.analyzeTone(content),
            engagement: await this.predictEngagement(content),
            grammar: await this.checkGrammar(content),
            suggestions: await this.generateSuggestions(content),
            keywords: await this.extractKeywords(content),
            sentiment: await this.analyzeSentiment(content)
        };
        
        return analysis;
    }
    
    async generateContentIdeas(userProfile, recentContent, trends) {
        // Use AI to generate personalized content ideas
        const prompt = this.buildIdeasPrompt(userProfile, recentContent, trends);
        return await this.callAIAPI(prompt);
    }
    
    async improveContent(originalContent, improvementType) {
        // Generate improved versions of content
        const prompt = this.buildImprovementPrompt(originalContent, improvementType);
        return await this.callAIAPI(prompt);
    }
}
```

### AI Models Integration
```javascript
// OpenAI Integration
const OpenAI = require('openai');
const openai = new OpenAI(process.env.OPENAI_API_KEY);

async function analyzeWithGPT4(content) {
    const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
            {
                role: 'system',
                content: 'You are an expert content analyst for social media. Analyze the following content for engagement potential, readability, tone, and provide specific improvement suggestions.'
            },
            {
                role: 'user',
                content: content
            }
        ],
        temperature: 0.3,
        max_tokens: 1000
    });
    
    return response.choices[0].message.content;
}

// Anthropic Claude Integration
const Anthropic = require('@anthropic-ai/sdk');
const anthropic = new Anthropic(process.env.ANTHROPIC_API_KEY);

async function analyzeWithClaude(content) {
    const response = await anthropic.messages.create({
        model: 'claude-3-opus-20240229',
        max_tokens: 1000,
        messages: [{
            role: 'user',
            content: `Analyze this social media content for engagement, readability, and tone: ${content}`
        }]
    });
    
    return response.content[0].text;
}
```

## Real-time Features

### WebSocket Integration
```javascript
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

wss.on('connection', (ws, req) => {
    const userId = getUserIdFromRequest(req);
    
    ws.on('message', async (message) => {
        const data = JSON.parse(message);
        
        switch (data.type) {
            case 'analyze_writing':
                const analysis = await analyzeWritingRealTime(data.content);
                ws.send(JSON.stringify({
                    type: 'analysis_update',
                    data: analysis
                }));
                break;
                
            case 'track_typing':
                await saveTypingPattern(userId, data.typingData);
                break;
        }
    });
});
```

### Real-time Analytics
```javascript
class RealtimeAnalytics {
    async trackContentPerformance(contentId) {
        // Poll social media APIs for real-time engagement data
        const metrics = await this.pollSocialMediaMetrics(contentId);
        
        // Update database with real-time data
        await this.updateContentMetrics(contentId, metrics);
        
        // Send real-time updates to connected clients
        this.broadcastUpdate(contentId, metrics);
    }
    
    async trackUserActivity(userId, activity) {
        // Track user interactions for analytics
        await this.saveUserActivity(userId, activity);
        
        // Update user engagement score in real-time
        const engagementScore = await this.calculateEngagementScore(userId);
        await this.updateUserMetrics(userId, { engagementScore });
    }
}
```

## Background Jobs

### Queue System
```javascript
const Queue = require('bull');
const contentAnalysisQueue = new Queue('content analysis', {
    redis: { port: 6379, host: '127.0.0.1' }
});

// Process content analysis jobs
contentAnalysisQueue.process(async (job) => {
    const { contentId, userId } = job.data;
    
    try {
        // Fetch content
        const content = await Content.findById(contentId);
        
        // Perform comprehensive analysis
        const analysis = await aiService.analyzeWriting(content.content);
        
        // Save analysis results
        await saveWritingAnalysis(contentId, userId, analysis);
        
        // Update content with analysis scores
        await updateContentScores(contentId, analysis);
        
        // Send notification to user
        await sendAnalysisCompleteNotification(userId, contentId);
        
    } catch (error) {
        console.error('Content analysis job failed:', error);
        throw error;
    }
});

// Schedule recurring jobs
const cron = require('node-cron');

// Daily analytics aggregation
cron.schedule('0 2 * * *', async () => {
    await aggregateDailyAnalytics();
});

// Weekly performance reports
cron.schedule('0 6 * * 1', async () => {
    await generateWeeklyReports();
});

// Content performance monitoring
cron.schedule('*/15 * * * *', async () => {
    await monitorContentPerformance();
});
```

## Security Implementation

### Authentication Middleware
```javascript
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const authMiddleware = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid token' });
        }
        
        if (!user.email_verified) {
            return res.status(401).json({ error: 'Email not verified' });
        }
        
        req.user = user;
        next();
        
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

const rateLimiter = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message) => {
    return rateLimiter({
        windowMs,
        max,
        message: { error: message }
    });
};

// Apply different rate limits for different endpoints
const authRateLimit = createRateLimiter(15 * 60 * 1000, 5, 'Too many authentication attempts');
const apiRateLimit = createRateLimiter(15 * 60 * 1000, 100, 'Too many API requests');
const aiRateLimit = createRateLimiter(60 * 60 * 1000, 50, 'AI analysis limit exceeded');
```

### Data Validation
```javascript
const Joi = require('joi');

const schemas = {
    userRegistration: Joi.object({
        email: Joi.string().email().required(),
        username: Joi.string().alphanum().min(3).max(30).required(),
        password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])')).required(),
        first_name: Joi.string().min(1).max(100),
        last_name: Joi.string().min(1).max(100)
    }),
    
    contentCreation: Joi.object({
        title: Joi.string().max(500),
        content: Joi.string().max(5000).required(),
        content_type: Joi.string().valid('post', 'thread', 'reply').default('post'),
        scheduled_for: Joi.date().iso().greater('now'),
        platform: Joi.string().valid('twitter', 'linkedin', 'facebook').default('twitter')
    }),
    
    aiAnalysis: Joi.object({
        content: Joi.string().max(5000).required(),
        analysis_types: Joi.array().items(
            Joi.string().valid('readability', 'tone', 'engagement', 'grammar')
        ).min(1),
        options: Joi.object({
            include_suggestions: Joi.boolean().default(true),
            detailed_analysis: Joi.boolean().default(false)
        })
    })
};

const validateRequest = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        
        if (error) {
            return res.status(400).json({
                error: 'Validation failed',
                details: error.details.map(detail => detail.message)
            });
        }
        
        next();
    };
};
```

## Monitoring and Logging

### Application Monitoring
```javascript
const winston = require('winston');
const { createLogger, format, transports } = winston;

const logger = createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.json()
    ),
    defaultMeta: { service: 'xwrite-pro' },
    transports: [
        new transports.File({ filename: 'error.log', level: 'error' }),
        new transports.File({ filename: 'combined.log' }),
        new transports.Console({
            format: format.combine(
                format.colorize(),
                format.simple()
            )
        })
    ]
});

// Application monitoring
const prometheus = require('prometheus-client');
const collectDefaultMetrics = prometheus.collectDefaultMetrics;

collectDefaultMetrics({ timeout: 5000 });

const httpRequestDuration = new prometheus.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code']
});

const httpRequestsTotal = new prometheus.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code']
});

const activeUsers = new prometheus.Gauge({
    name: 'active_users',
    help: 'Number of active users'
});

// Middleware to collect metrics
const metricsMiddleware = (req, res, next) => {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        httpRequestDuration.labels(req.method, req.route.path, res.statusCode).observe(duration);
        httpRequestsTotal.labels(req.method, req.route.path, res.statusCode).inc();
    });
    
    next();
};
```

### Error Tracking
```javascript
const Sentry = require('@sentry/node');

Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 1.0
});

const errorHandler = (err, req, res, next) => {
    // Log error
    logger.error('Unhandled error:', err);
    
    // Send to error tracking service
    Sentry.captureException(err);
    
    // Send user-friendly error response
    res.status(500).json({
        error: 'Something went wrong. Please try again later.'
    });
};
```

## Deployment Configuration

### Docker Configuration
```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY backend/package*.json ./
RUN npm ci --only=production

# Copy application code
COPY backend/src/ ./src/

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership of the app directory
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 3000

# Start application
CMD ["node", "server.js"]
```

### Docker Compose
```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://user:password@postgres:5432/xwritepro
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis
    volumes:
      - ./logs:/app/logs
      
  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
      
  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=xwritepro
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"
      
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
      
  nginx:
    image: nginx:alpine
    ports:
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend

volumes:
  postgres_data:
  redis_data:
```

### Environment Variables
```bash
# .env.example
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/xwritepro
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-token-secret

# AI Services
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=your-anthropic-api-key

# External APIs
TWITTER_API_KEY=your-twitter-api-key
TWITTER_API_SECRET=your-twitter-api-secret
TWITTER_ACCESS_TOKEN=your-twitter-access-token
TWITTER_ACCESS_TOKEN_SECRET=your-twitter-access-token-secret

# Email
SENDGRID_API_KEY=your-sendgrid-api-key
FROM_EMAIL=noreply@xwritepro.com

# Payments
STRIPE_PUBLISHABLE_KEY=your-stripe-publishable-key
STRIPE_SECRET_KEY=your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=your-stripe-webhook-secret

# Monitoring
SENTRY_DSN=your-sentry-dsn
LOG_LEVEL=info

# Security
CORS_ORIGIN=http://localhost:3000
SESSION_SECRET=your-session-secret
```

This backend architecture provides a comprehensive foundation for XWrite Pro, including user management, AI integration, real-time features, analytics, and production-ready deployment configurations. The system is designed to be scalable, secure, and maintainable.