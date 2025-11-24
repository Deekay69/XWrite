const { Content, Analytics, WritingAnalysis } = require('../models');
const { AppError, ValidationError, NotFoundError } = require('../middleware/errorHandler');
const aiService = require('../services/aiService');
const Joi = require('joi');

// Validation schemas
const createContentSchema = Joi.object({
    title: Joi.string().max(500).optional(),
    content: Joi.string().min(1).max(5000).required(),
    content_type: Joi.string().valid('post', 'thread', 'reply', 'quote').default('post'),
    status: Joi.string().valid('draft', 'published', 'scheduled').default('draft'),
    scheduled_for: Joi.date().iso().greater('now').optional(),
    platform: Joi.string().valid('twitter', 'linkedin', 'facebook', 'instagram').default('twitter'),
    tags: Joi.array().items(Joi.string()).optional(),
    category: Joi.string().optional()
});

const updateContentSchema = Joi.object({
    title: Joi.string().max(500).optional(),
    content: Joi.string().min(1).max(5000).optional(),
    status: Joi.string().valid('draft', 'published', 'scheduled', 'archived').optional(),
    scheduled_for: Joi.date().iso().greater('now').optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    category: Joi.string().optional()
});

const analyzeContentSchema = Joi.object({
    content: Joi.string().min(1).max(5000).required(),
    analysis_types: Joi.array().items(
        Joi.string().valid('readability', 'tone', 'engagement', 'grammar', 'sentiment', 'seo', 'comprehensive')
    ).default(['comprehensive']),
    options: Joi.object({
        include_suggestions: Joi.boolean().default(true),
        detailed_analysis: Joi.boolean().default(false)
    }).optional()
});

class ContentController {
    // Get all content for user
    async getContent(req, res, next) {
        try {
            const user = req.user;
            const { 
                status, 
                content_type, 
                page = 1, 
                limit = 20, 
                sort_by = 'created_at',
                sort_order = 'DESC',
                search 
            } = req.query;
            
            // Build where clause
            const whereClause = { user_id: user.id };
            
            if (status) {
                whereClause.status = status;
            }
            
            if (content_type) {
                whereClause.content_type = content_type;
            }
            
            if (search) {
                whereClause[require('sequelize').Op.or] = [
                    { title: { [require('sequelize').Op.iLike]: `%${search}%` } },
                    { content: { [require('sequelize').Op.iLike]: `%${search}%` } }
                ];
            }
            
            // Calculate pagination
            const offset = (page - 1) * limit;
            
            // Find content with pagination
            const { count, rows: content } = await Content.findAndCountAll({
                where: whereClause,
                order: [[sort_by, sort_order]],
                limit: parseInt(limit),
                offset: parseInt(offset),
                include: [
                    {
                        model: Analytics,
                        as: 'analytics',
                        attributes: ['metric_type', 'metric_value', 'recorded_at']
                    },
                    {
                        model: WritingAnalysis,
                        as: 'writing_analyses',
                        attributes: ['analysis_type', 'score', 'created_at']
                    }
                ]
            });
            
            const totalPages = Math.ceil(count / limit);
            
            res.json({
                success: true,
                data: {
                    content,
                    pagination: {
                        page: parseInt(page),
                        limit: parseInt(limit),
                        total_items: count,
                        total_pages: totalPages,
                        has_next: page < totalPages,
                        has_previous: page > 1
                    }
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get specific content
    async getContentById(req, res, next) {
        try {
            const { id } = req.params;
            const user = req.user;
            
            const content = await Content.findOne({
                where: { id, user_id: user.id },
                include: [
                    {
                        model: Analytics,
                        as: 'analytics',
                        attributes: ['metric_type', 'metric_value', 'recorded_at']
                    },
                    {
                        model: WritingAnalysis,
                        as: 'writing_analyses',
                        attributes: ['analysis_type', 'score', 'feedback', 'suggestions', 'created_at']
                    }
                ]
            });
            
            if (!content) {
                throw new NotFoundError('Content not found');
            }
            
            res.json({
                success: true,
                data: { content }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Create new content
    async createContent(req, res, next) {
        try {
            const user = req.user;
            
            // Validate input
            const { error, value } = createContentSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            // Check content limits based on subscription tier
            const contentCount = await Content.count({
                where: { 
                    user_id: user.id,
                    created_at: {
                        [require('sequelize').Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
                    }
                }
            });
            
            const limits = {
                free: 5,
                starter: 20,
                professional: 100,
                enterprise: -1 // unlimited
            };
            
            const userLimit = limits[user.subscription_tier] || limits.free;
            
            if (userLimit !== -1 && contentCount >= userLimit) {
                throw new AppError(`Daily content limit reached for your ${user.subscription_tier} plan`, 403);
            }
            
            // Create content
            const content = await Content.create({
                ...value,
                user_id: user.id
            });
            
            // Run initial analysis if not draft
            if (value.status !== 'draft') {
                setImmediate(async () => {
                    try {
                        await this.analyzeContentInternal(content, user);
                    } catch (analysisError) {
                        console.error('Initial analysis failed:', analysisError);
                    }
                });
            }
            
            // Update user's content count
            await user.incrementMetadata('total_content_created');
            
            res.status(201).json({
                success: true,
                message: 'Content created successfully',
                data: { content }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Update content
    async updateContent(req, res, next) {
        try {
            const { id } = req.params;
            const user = req.user;
            
            // Validate input
            const { error, value } = updateContentSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            // Find content
            const content = await Content.findOne({
                where: { id, user_id: user.id }
            });
            
            if (!content) {
                throw new NotFoundError('Content not found');
            }
            
            // Update content
            await content.update(value);
            
            // Re-analyze if content changed and not draft
            if (value.content && content.status !== 'draft') {
                setImmediate(async () => {
                    try {
                        await this.analyzeContentInternal(content, user);
                    } catch (analysisError) {
                        console.error('Re-analysis failed:', analysisError);
                    }
                });
            }
            
            res.json({
                success: true,
                message: 'Content updated successfully',
                data: { content }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Delete content
    async deleteContent(req, res, next) {
        try {
            const { id } = req.params;
            const user = req.user;
            
            const content = await Content.findOne({
                where: { id, user_id: user.id }
            });
            
            if (!content) {
                throw new NotFoundError('Content not found');
            }
            
            await content.destroy();
            
            res.json({
                success: true,
                message: 'Content deleted successfully'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Analyze content
    async analyzeContent(req, res, next) {
        try {
            const user = req.user;
            
            // Validate input
            const { error, value } = analyzeContentSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            // Check analysis limits
            const analysisCount = await WritingAnalysis.count({
                where: {
                    user_id: user.id,
                    created_at: {
                        [require('sequelize').Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
                    }
                }
            });
            
            const limits = {
                free: 10,
                starter: 50,
                professional: 200,
                enterprise: -1 // unlimited
            };
            
            const userLimit = limits[user.subscription_tier] || limits.free;
            
            if (userLimit !== -1 && analysisCount >= userLimit) {
                throw new AppError(`Daily analysis limit reached for your ${user.subscription_tier} plan`, 403);
            }
            
            // Perform AI analysis
            const startTime = Date.now();
            const analysisResults = await aiService.analyzeWriting(
                value.content,
                value.analysis_types
            );
            const processingTime = Date.now() - startTime;
            
            // Save analysis results
            const analysisPromises = Object.entries(analysisResults).map(async ([type, result]) => {
                return WritingAnalysis.create({
                    user_id: user.id,
                    content_id: null, // Not tied to specific content
                    analysis_type: type,
                    score: result.score || result.engagement_score || result.overall_score || 0,
                    feedback: result.feedback || result.summary || '',
                    suggestions: result.suggestions || result.priority_improvements || [],
                    detailed_analysis: result,
                    ai_model: 'gpt-4',
                    processing_time_ms: processingTime,
                    cost_credits: this.calculateCost(type, value.analysis_types)
                });
            });
            
            const savedAnalyses = await Promise.all(analysisPromises);
            
            // Update user's analysis count
            await user.incrementMetadata('total_analyses_run', savedAnalyses.length);
            
            res.json({
                success: true,
                message: 'Content analyzed successfully',
                data: {
                    analysis_results: analysisResults,
                    analyses: savedAnalyses,
                    processing_time_ms: processingTime
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Generate content ideas
    async generateContentIdeas(req, res, next) {
        try {
            const user = req.user;
            const { count = 5, include_trends = true } = req.query;
            
            // Get user's recent content
            const recentContent = await Content.findAll({
                where: { user_id: user.id },
                order: [['created_at', 'DESC']],
                limit: 10
            });
            
            // Get trending topics (mock data for now)
            let trends = [];
            if (include_trends) {
                trends = [
                    'AI in content creation',
                    'Productivity hacks',
                    'Remote work tips',
                    'Social media trends',
                    'Writing techniques',
                    'Content strategy',
                    'Audience engagement',
                    'Personal branding'
                ];
            }
            
            // Generate ideas
            const ideas = await aiService.generateContentIdeas(
                {
                    industry: user.metadata?.preferred_industry || 'general',
                    audience: user.metadata?.target_audience || 'general',
                    content_style: user.preferences?.writing?.default_tone || 'neutral',
                    goals: user.metadata?.content_goals || 'engagement and growth'
                },
                recentContent,
                trends,
                parseInt(count)
            );
            
            res.json({
                success: true,
                message: 'Content ideas generated successfully',
                data: { ideas }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Improve content
    async improveContent(req, res, next) {
        try {
            const user = req.user;
            const { content, improvement_type, target_platform = 'twitter' } = req.body;
            
            if (!content || !improvement_type) {
                throw new ValidationError('Content and improvement type are required');
            }
            
            const improvements = await aiService.improveContent(
                content,
                improvement_type,
                target_platform
            );
            
            res.json({
                success: true,
                message: 'Content improvements generated successfully',
                data: improvements
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get content performance
    async getContentPerformance(req, res, next) {
        try {
            const user = req.user;
            const { period = '30d' } = req.query;
            
            // Calculate date range
            const endDate = new Date();
            const startDate = new Date();
            
            switch (period) {
                case '7d':
                    startDate.setDate(endDate.getDate() - 7);
                    break;
                case '30d':
                    startDate.setDate(endDate.getDate() - 30);
                    break;
                case '90d':
                    startDate.setDate(endDate.getDate() - 90);
                    break;
                case '1y':
                    startDate.setFullYear(endDate.getFullYear() - 1);
                    break;
                default:
                    startDate.setDate(endDate.getDate() - 30);
            }
            
            // Get content performance data
            const performanceData = await Content.findAll({
                where: {
                    user_id: user.id,
                    status: 'published',
                    published_at: {
                        [require('sequelize').Op.between]: [startDate, endDate]
                    }
                },
                include: [
                    {
                        model: Analytics,
                        as: 'analytics',
                        attributes: ['metric_type', 'metric_value', 'recorded_at']
                    }
                ],
                order: [['published_at', 'DESC']]
            });
            
            // Calculate aggregated metrics
            const totalPosts = performanceData.length;
            const totalEngagement = performanceData.reduce((sum, content) => {
                const engagementMetrics = content.analytics?.filter(a => 
                    ['like', 'retweet', 'reply', 'quote'].includes(a.metric_type)
                ) || [];
                return sum + engagementMetrics.reduce((s, m) => s + m.metric_value, 0);
            }, 0);
            
            const totalImpressions = performanceData.reduce((sum, content) => {
                const impressionMetrics = content.analytics?.filter(a => a.metric_type === 'impression') || [];
                return sum + impressionMetrics.reduce((s, m) => s + m.metric_value, 0);
            }, 0);
            
            const avgEngagementRate = totalImpressions > 0 ? (totalEngagement / totalImpressions) * 100 : 0;
            
            res.json({
                success: true,
                data: {
                    period,
                    total_posts: totalPosts,
                    total_engagement: totalEngagement,
                    total_impressions: totalImpressions,
                    avg_engagement_rate: avgEngagementRate,
                    content: performanceData
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Internal method for content analysis
    async analyzeContentInternal(content, user) {
        try {
            const analysisResults = await aiService.analyzeWriting(content.content, ['comprehensive']);
            
            const analysisPromises = Object.entries(analysisResults.comprehensive || analysisResults).map(async ([type, result]) => {
                return WritingAnalysis.create({
                    user_id: user.id,
                    content_id: content.id,
                    analysis_type: type === 'comprehensive' ? 'comprehensive' : type,
                    score: result.score || result.engagement_score || result.overall_score || 0,
                    feedback: result.feedback || result.summary || '',
                    suggestions: result.suggestions || result.priority_improvements || [],
                    detailed_analysis: result,
                    ai_model: 'gpt-4',
                    processing_time_ms: 0,
                    cost_credits: this.calculateCost(type, ['comprehensive'])
                });
            });
            
            await Promise.all(analysisPromises);
            
            // Update content with analysis scores
            const overallScore = analysisResults.comprehensive?.overall_score || 
                               analysisResults.engagement?.engagement_score || 0;
            
            await content.update({
                engagement_score: overallScore,
                readability_score: analysisResults.comprehensive?.readability?.score || 0
            });
            
        } catch (error) {
            console.error('Content analysis failed:', error);
        }
    }
    
    // Calculate analysis cost
    calculateCost(analysisType, analysisTypes) {
        const baseCosts = {
            readability: 1,
            tone: 2,
            engagement: 3,
            grammar: 2,
            sentiment: 2,
            seo: 3,
            comprehensive: 10
        };
        
        if (analysisType === 'comprehensive') {
            return baseCosts.comprehensive;
        }
        
        return baseCosts[analysisType] || 1;
    }
}

module.exports = new ContentController();