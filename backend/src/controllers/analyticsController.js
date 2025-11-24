const { Analytics, Content, User } = require('../models');
const { AppError, ValidationError, NotFoundError } = require('../middleware/errorHandler');
const { sequelize } = require('../config/database');
const { Op, fn, col } = require('sequelize');
const Joi = require('joi');

// Validation schemas
const analyticsQuerySchema = Joi.object({
    period: Joi.string().valid('7d', '30d', '90d', '1y').default('30d'),
    start_date: Joi.date().iso().optional(),
    end_date: Joi.date().iso().optional(),
    metric_types: Joi.array().items(
        Joi.string().valid('impression', 'like', 'retweet', 'reply', 'quote', 'bookmark', 'click', 'profile_visit', 'follow', 'unfollow')
    ).optional(),
    group_by: Joi.string().valid('day', 'week', 'month').default('day'),
    platform: Joi.string().valid('twitter', 'linkedin', 'facebook', 'instagram').optional()
});

const performanceComparisonSchema = Joi.object({
    content_ids: Joi.array().items(Joi.string().uuid()).min(2).max(10).required(),
    metric_types: Joi.array().items(
        Joi.string().valid('impression', 'like', 'retweet', 'reply', 'quote', 'bookmark', 'click', 'profile_visit', 'follow', 'unfollow')
    ).default(['impression', 'like', 'retweet', 'reply'])
});

class AnalyticsController {
    // Get analytics overview
    async getOverview(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = analyticsQuerySchema.validate(req.query);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { period, start_date, end_date, metric_types } = value;
            
            // Calculate date range
            const range = this.calculateDateRange(period, start_date, end_date);
            
            // Get key metrics
            const metrics = await this.getKeyMetrics(user.id, range.start, range.end);
            
            // Get engagement trends
            const engagementTrends = await this.getEngagementTrends(user.id, range.start, range.end, value.group_by);
            
            // Get top performing content
            const topContent = await this.getTopPerformingContent(user.id, range.start, range.end, 5);
            
            // Get growth metrics
            const growthMetrics = await this.getGrowthMetrics(user.id, range.start, range.end);
            
            res.json({
                success: true,
                data: {
                    period: range,
                    metrics,
                    engagement_trends: engagementTrends,
                    top_content: topContent,
                    growth_metrics: growthMetrics
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get detailed performance metrics
    async getPerformance(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = analyticsQuerySchema.validate(req.query);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { period, start_date, end_date, metric_types } = value;
            const range = this.calculateDateRange(period, start_date, end_date);
            
            // Get performance data
            const performanceData = await this.getPerformanceData(
                user.id, 
                range.start, 
                range.end, 
                metric_types
            );
            
            // Get content performance breakdown
            const contentPerformance = await this.getContentPerformanceBreakdown(
                user.id,
                range.start,
                range.end
            );
            
            // Get platform performance
            const platformPerformance = await this.getPlatformPerformance(
                user.id,
                range.start,
                range.end
            );
            
            res.json({
                success: true,
                data: {
                    period: range,
                    performance: performanceData,
                    content_breakdown: contentPerformance,
                    platform_performance: platformPerformance
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get engagement analytics
    async getEngagement(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = analyticsQuerySchema.validate(req.query);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { period, start_date, end_date, group_by } = value;
            const range = this.calculateDateRange(period, start_date, end_date);
            
            // Get engagement trends
            const engagementTrends = await this.getEngagementTrends(
                user.id,
                range.start,
                range.end,
                group_by
            );
            
            // Get engagement by content type
            const engagementByContentType = await this.getEngagementByContentType(
                user.id,
                range.start,
                range.end
            );
            
            // Get peak engagement times
            const peakEngagementTimes = await this.getPeakEngagementTimes(
                user.id,
                range.start,
                range.end
            );
            
            res.json({
                success: true,
                data: {
                    period: range,
                    engagement_trends: engagementTrends,
                    by_content_type: engagementByContentType,
                    peak_times: peakEngagementTimes
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get writing pattern analysis
    async getWritingPatterns(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = analyticsQuerySchema.validate(req.query);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { period, start_date, end_date } = value;
            const range = this.calculateDateRange(period, start_date, end_date);
            
            // Get writing analysis data
            const writingAnalyses = await WritingAnalysis.findAll({
                where: {
                    user_id: user.id,
                    created_at: {
                        [Op.between]: [range.start, range.end]
                    }
                },
                include: [
                    {
                        model: Content,
                        as: 'content',
                        attributes: ['title', 'content_type', 'published_at']
                    }
                ],
                order: [['created_at', 'DESC']]
            });
            
            // Analyze patterns
            const patterns = await this.analyzeWritingPatterns(writingAnalyses);
            
            // Get improvement trends
            const improvementTrends = await this.getImprovementTrends(
                user.id,
                range.start,
                range.end
            );
            
            res.json({
                success: true,
                data: {
                    period: range,
                    writing_analyses: writingAnalyses,
                    patterns: patterns,
                    improvement_trends: improvementTrends
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get audience insights
    async getAudienceInsights(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = analyticsQuerySchema.validate(req.query);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { period, start_date, end_date } = value;
            const range = this.calculateDateRange(period, start_date, end_date);
            
            // Get audience data
            const audienceData = await this.getAudienceData(
                user.id,
                range.start,
                range.end
            );
            
            // Get optimal posting times
            const optimalTimes = await this.getOptimalPostingTimes(
                user.id,
                range.start,
                range.end
            );
            
            // Get content preferences
            const contentPreferences = await this.getContentPreferences(
                user.id,
                range.start,
                range.end
            );
            
            res.json({
                success: true,
                data: {
                    period: range,
                    audience_data: audienceData,
                    optimal_times: optimalTimes,
                    content_preferences: contentPreferences
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get competitive analysis
    async getCompetitiveAnalysis(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = analyticsQuerySchema.validate(req.query);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { period, start_date, end_date } = value;
            const range = this.calculateDateRange(period, start_date, end_date);
            
            // Get user's performance
            const userPerformance = await this.getUserPerformance(
                user.id,
                range.start,
                range.end
            );
            
            // Get industry benchmarks (mock data for now)
            const industryBenchmarks = await this.getIndustryBenchmarks(
                user.metadata?.industry || 'general',
                range.start,
                range.end
            );
            
            // Calculate competitive score
            const competitiveScore = await this.calculateCompetitiveScore(
                userPerformance,
                industryBenchmarks
            );
            
            res.json({
                success: true,
                data: {
                    period: range,
                    user_performance: userPerformance,
                    industry_benchmarks: industryBenchmarks,
                    competitive_score: competitiveScore
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Compare content performance
    async compareContent(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = performanceComparisonSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { content_ids, metric_types } = value;
            
            // Get content data
            const contentData = await Content.findAll({
                where: {
                    id: { [Op.in]: content_ids },
                    user_id: user.id
                },
                include: [
                    {
                        model: Analytics,
                        as: 'analytics',
                        where: {
                            metric_type: { [Op.in]: metric_types }
                        },
                        attributes: ['metric_type', 'metric_value', 'recorded_at']
                    }
                ]
            });
            
            // Calculate comparison metrics
            const comparison = await this.calculateContentComparison(
                contentData,
                metric_types
            );
            
            res.json({
                success: true,
                data: {
                    comparison,
                    content: contentData
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Export analytics data
    async exportAnalytics(req, res, next) {
        try {
            const user = req.user;
            const { format = 'json', period = '30d' } = req.query;
            
            const range = this.calculateDateRange(period);
            
            // Get all analytics data
            const analyticsData = await this.getExportData(
                user.id,
                range.start,
                range.end
            );
            
            if (format === 'csv') {
                const csv = this.convertToCSV(analyticsData);
                res.setHeader('Content-Type', 'text/csv');
                res.setHeader('Content-Disposition', `attachment; filename="analytics_${Date.now()}.csv"`);
                res.send(csv);
            } else {
                res.json({
                    success: true,
                    data: analyticsData
                });
            }
            
        } catch (error) {
            next(error);
        }
    }
    
    // Helper methods
    calculateDateRange(period, start_date, end_date) {
        if (start_date && end_date) {
            return {
                start: new Date(start_date),
                end: new Date(end_date)
            };
        }
        
        const end = new Date();
        const start = new Date();
        
        switch (period) {
            case '7d':
                start.setDate(end.getDate() - 7);
                break;
            case '30d':
                start.setDate(end.getDate() - 30);
                break;
            case '90d':
                start.setDate(end.getDate() - 90);
                break;
            case '1y':
                start.setFullYear(end.getFullYear() - 1);
                break;
            default:
                start.setDate(end.getDate() - 30);
        }
        
        return { start, end };
    }
    
    async getKeyMetrics(userId, startDate, endDate) {
        const metrics = await Analytics.findAll({
            where: {
                user_id: userId,
                recorded_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                'metric_type',
                [fn('sum', col('metric_value')), 'total_value'],
                [fn('avg', col('metric_value')), 'avg_value'],
                [fn('count', col('*')), 'record_count']
            ],
            group: ['metric_type']
        });
        
        const metricMap = {};
        metrics.forEach(m => {
            metricMap[m.metric_type] = {
                total: parseInt(m.dataValues.total_value),
                average: parseFloat(m.dataValues.avg_value),
                count: parseInt(m.dataValues.record_count)
            };
        });
        
        // Calculate engagement rate
        const impressions = metricMap.impression?.total || 1;
        const totalEngagement = (metricMap.like?.total || 0) + 
                               (metricMap.retweet?.total || 0) + 
                               (metricMap.reply?.total || 0) + 
                               (metricMap.quote?.total || 0);
        
        return {
            ...metricMap,
            engagement_rate: (totalEngagement / impressions) * 100,
            total_engagement: totalEngagement
        };
    }
    
    async getEngagementTrends(userId, startDate, endDate, groupBy = 'day') {
        let groupByClause;
        switch (groupBy) {
            case 'hour':
                groupByClause = [fn('date_trunc', 'hour', col('recorded_at'))];
                break;
            case 'week':
                groupByClause = [fn('date_trunc', 'week', col('recorded_at'))];
                break;
            case 'month':
                groupByClause = [fn('date_trunc', 'month', col('recorded_at'))];
                break;
            default:
                groupByClause = [fn('date', col('recorded_at'))];
        }
        
        const trends = await Analytics.findAll({
            where: {
                user_id: userId,
                recorded_at: {
                    [Op.between]: [startDate, endDate]
                },
                metric_type: {
                    [Op.in]: ['impression', 'like', 'retweet', 'reply', 'quote']
                }
            },
            attributes: [
                ...groupByClause,
                'metric_type',
                [fn('sum', col('metric_value')), 'total_value']
            ],
            group: [...groupByClause, 'metric_type'],
            order: groupByClause
        });
        
        return trends;
    }
    
    async getTopPerformingContent(userId, startDate, endDate, limit = 5) {
        return await Content.findAll({
            where: {
                user_id: userId,
                status: 'published',
                published_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            include: [
                {
                    model: Analytics,
                    as: 'analytics',
                    attributes: ['metric_type', 'metric_value']
                }
            ],
            order: [['created_at', 'DESC']],
            limit
        });
    }
    
    async getGrowthMetrics(userId, startDate, endDate) {
        const follows = await Analytics.sum('metric_value', {
            where: {
                user_id: userId,
                metric_type: 'follow',
                recorded_at: {
                    [Op.between]: [startDate, endDate]
                }
            }
        });
        
        const unfollows = await Analytics.sum('metric_value', {
            where: {
                user_id: userId,
                metric_type: 'unfollow',
                recorded_at: {
                    [Op.between]: [startDate, endDate]
                }
            }
        });
        
        const contentPublished = await Content.count({
            where: {
                user_id: userId,
                status: 'published',
                published_at: {
                    [Op.between]: [startDate, endDate]
                }
            }
        });
        
        return {
            followers_gained: follows || 0,
            followers_lost: unfollows || 0,
            net_follower_growth: (follows || 0) - (unfollows || 0),
            content_published: contentPublished || 0
        };
    }
    
    async getPerformanceData(userId, startDate, endDate, metricTypes) {
        const whereClause = {
            user_id: userId,
            recorded_at: {
                [Op.between]: [startDate, endDate]
            }
        };
        
        if (metricTypes && metricTypes.length > 0) {
            whereClause.metric_type = {
                [Op.in]: metricTypes
            };
        }
        
        return await Analytics.findAll({
            where: whereClause,
            order: [['recorded_at', 'ASC']]
        });
    }
    
    async getContentPerformanceBreakdown(userId, startDate, endDate) {
        return await Content.findAll({
            where: {
                user_id: userId,
                status: 'published',
                published_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                'content_type',
                [fn('count', col('*')), 'post_count'],
                [fn('avg', col('engagement_score')), 'avg_engagement_score']
            ],
            group: ['content_type'],
            include: [
                {
                    model: Analytics,
                    as: 'analytics',
                    attributes: []
                }
            ]
        });
    }
    
    async getPlatformPerformance(userId, startDate, endDate) {
        return await Analytics.findAll({
            where: {
                user_id: userId,
                recorded_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                'platform',
                'metric_type',
                [fn('sum', col('metric_value')), 'total_value'],
                [fn('count', col('*')), 'record_count']
            ],
            group: ['platform', 'metric_type'],
            order: ['platform', 'metric_type']
        });
    }
    
    async getEngagementByContentType(userId, startDate, endDate) {
        return await Content.findAll({
            where: {
                user_id: userId,
                status: 'published',
                published_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                'content_type',
                [fn('count', col('*')), 'post_count'],
                [fn('avg', col('engagement_score')), 'avg_engagement_score']
            ],
            group: ['content_type']
        });
    }
    
    async getPeakEngagementTimes(userId, startDate, endDate) {
        return await Analytics.findAll({
            where: {
                user_id: userId,
                metric_type: 'engagement',
                recorded_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                [fn('extract', 'hour', col('recorded_at')), 'hour'],
                [fn('sum', col('metric_value')), 'total_engagement']
            ],
            group: [fn('extract', 'hour', col('recorded_at'))],
            order: [[fn('extract', 'hour', col('recorded_at')), 'ASC']]
        });
    }
    
    async analyzeWritingPatterns(analyses) {
        // Analyze patterns in writing analyses
        const patterns = {
            common_issues: [],
            improvement_areas: [],
            strengths: [],
            trends: {}
        };
        
        // Implementation would analyze the analyses array
        // and identify patterns in scores, suggestions, etc.
        
        return patterns;
    }
    
    async getImprovementTrends(userId, startDate, endDate) {
        return await WritingAnalysis.findAll({
            where: {
                user_id: userId,
                created_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                'analysis_type',
                [fn('date', col('created_at')), 'date'],
                [fn('avg', col('score')), 'avg_score'],
                [fn('count', col('*')), 'analysis_count']
            ],
            group: ['analysis_type', fn('date', col('created_at'))],
            order: [fn('date', col('created_at'))]
        });
    }
    
    async getAudienceData(userId, startDate, endDate) {
        // Mock data for now - would integrate with social media APIs
        return {
            demographics: {
                age_groups: { '18-24': 25, '25-34': 40, '35-44': 25, '45+': 10 },
                genders: { male: 45, female: 52, other: 3 },
                locations: { 'US': 60, 'UK': 15, 'Canada': 10, 'Other': 15 }
            },
            interests: ['Technology', 'Business', 'Writing', 'Social Media'],
            behavior: {
                most_active_day: 'Wednesday',
                most_active_hour: 14,
                average_session_time: 2.5
            }
        };
    }
    
    async getOptimalPostingTimes(userId, startDate, endDate) {
        return await Analytics.findAll({
            where: {
                user_id: userId,
                metric_type: 'engagement',
                recorded_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                [fn('extract', 'dow', col('recorded_at')), 'day_of_week'],
                [fn('extract', 'hour', col('recorded_at')), 'hour'],
                [fn('sum', col('metric_value')), 'total_engagement']
            ],
            group: [
                fn('extract', 'dow', col('recorded_at')),
                fn('extract', 'hour', col('recorded_at'))
            ],
            order: [
                [fn('sum', col('metric_value')), 'DESC']
            ],
            limit: 10
        });
    }
    
    async getContentPreferences(userId, startDate, endDate) {
        return await Content.findAll({
            where: {
                user_id: userId,
                status: 'published',
                published_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                'content_type',
                'category',
                [fn('count', col('*')), 'post_count'],
                [fn('avg', col('engagement_score')), 'avg_engagement_score']
            ],
            group: ['content_type', 'category'],
            order: [[fn('avg', col('engagement_score')), 'DESC']]
        });
    }
    
    async getUserPerformance(userId, startDate, endDate) {
        const metrics = await this.getKeyMetrics(userId, startDate, endDate);
        const contentCount = await Content.count({
            where: {
                user_id: userId,
                status: 'published',
                published_at: {
                    [Op.between]: [startDate, endDate]
                }
            }
        });
        
        return {
            ...metrics,
            content_published: contentCount
        };
    }
    
    async getIndustryBenchmarks(industry, startDate, endDate) {
        // Mock industry benchmarks
        return {
            avg_engagement_rate: 3.5,
            avg_impressions_per_post: 1200,
            avg_content_frequency: 3.2,
            top_performing_content_types: ['thread', 'tip', 'story'],
            best_posting_times: ['10:00', '14:00', '18:00'],
            industry_trends: ['Video content', 'Authentic stories', 'Educational content']
        };
    }
    
    async calculateCompetitiveScore(userPerformance, industryBenchmarks) {
        let score = 0;
        let factors = 0;
        
        if (userPerformance.engagement_rate && industryBenchmarks.avg_engagement_rate) {
            score += (userPerformance.engagement_rate / industryBenchmarks.avg_engagement_rate) * 25;
            factors += 25;
        }
        
        if (userPerformance.avg_impressions_per_post && industryBenchmarks.avg_impressions_per_post) {
            score += (userPerformance.avg_impressions_per_post / industryBenchmarks.avg_impressions_per_post) * 25;
            factors += 25;
        }
        
        if (userPerformance.content_published && industryBenchmarks.avg_content_frequency) {
            const userFrequency = userPerformance.content_published / 30; // per day
            score += Math.min(userFrequency / industryBenchmarks.avg_content_frequency, 2) * 25;
            factors += 25;
        }
        
        return factors > 0 ? Math.min(score / factors * 100, 100) : 0;
    }
    
    async calculateContentComparison(contentData, metricTypes) {
        const comparison = {};
        
        contentData.forEach(content => {
            const metrics = {};
            metricTypes.forEach(type => {
                const metric = content.analytics?.find(a => a.metric_type === type);
                metrics[type] = metric ? metric.metric_value : 0;
            });
            
            comparison[content.id] = {
                title: content.title,
                content_type: content.content_type,
                metrics
            };
        });
        
        return comparison;
    }
    
    async getExportData(userId, startDate, endDate) {
        const [analytics, content, writingAnalyses] = await Promise.all([
            Analytics.findAll({
                where: {
                    user_id: userId,
                    recorded_at: {
                        [Op.between]: [startDate, endDate]
                    }
                },
                order: [['recorded_at', 'ASC']]
            }),
            Content.findAll({
                where: {
                    user_id: userId,
                    created_at: {
                        [Op.between]: [startDate, endDate]
                    }
                },
                order: [['created_at', 'ASC']]
            }),
            WritingAnalysis.findAll({
                where: {
                    user_id: userId,
                    created_at: {
                        [Op.between]: [startDate, endDate]
                    }
                },
                order: [['created_at', 'ASC']]
            })
        ]);
        
        return {
            period: { start: startDate, end: endDate },
            analytics,
            content,
            writing_analyses: writingAnalyses
        };
    }
    
    convertToCSV(data) {
        // Convert data to CSV format
        // Implementation would convert the data object to CSV string
        return "CSV conversion not implemented yet";
    }
}

module.exports = new AnalyticsController();