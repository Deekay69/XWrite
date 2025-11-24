const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Analytics = sequelize.define('Analytics', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    content_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
            model: 'content',
            key: 'id'
        }
    },
    metric_type: {
        type: DataTypes.ENUM(
            'impression',
            'like',
            'retweet',
            'reply',
            'quote',
            'bookmark',
            'click',
            'profile_visit',
            'follow',
            'unfollow',
            'share',
            'view',
            'engagement',
            'reach'
        ),
        allowNull: false
    },
    metric_value: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    platform: {
        type: DataTypes.ENUM('twitter', 'linkedin', 'facebook', 'instagram', 'website', 'app'),
        defaultValue: 'twitter'
    },
    recorded_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    source: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'api'
    },
    metadata: {
        type: DataTypes.JSONB,
        defaultValue: {
            device_type: null,
            location: null,
            referrer: null,
            utm_campaign: null,
            utm_source: null,
            utm_medium: null,
            user_agent: null
        }
    }
}, {
    tableName: 'analytics',
    timestamps: true,
    indexes: [
        {
            fields: ['user_id', 'metric_type', 'recorded_at']
        },
        {
            fields: ['content_id', 'metric_type', 'recorded_at']
        },
        {
            fields: ['user_id', 'platform', 'recorded_at']
        },
        {
            fields: ['recorded_at']
        },
        {
            fields: ['metric_type', 'recorded_at']
        }
    ]
});

// Class methods
Analytics.recordMetric = async (userId, contentId, metricType, value = 1, platform = 'twitter', metadata = {}) => {
    return await Analytics.create({
        user_id: userId,
        content_id: contentId,
        metric_type: metricType,
        metric_value: value,
        platform,
        metadata
    });
};

Analytics.getMetricsForUser = async (userId, startDate, endDate, metricTypes = null) => {
    const whereClause = {
        user_id: userId,
        recorded_at: {
            [require('sequelize').Op.between]: [startDate, endDate]
        }
    };
    
    if (metricTypes && metricTypes.length > 0) {
        whereClause.metric_type = {
            [require('sequelize').Op.in]: metricTypes
        };
    }
    
    return await Analytics.findAll({
        where: whereClause,
        order: [['recorded_at', 'ASC']]
    });
};

Analytics.getMetricsForContent = async (contentId, startDate, endDate, metricTypes = null) => {
    const whereClause = {
        content_id: contentId,
        recorded_at: {
            [require('sequelize').Op.between]: [startDate, endDate]
        }
    };
    
    if (metricTypes && metricTypes.length > 0) {
        whereClause.metric_type = {
            [require('sequelize').Op.in]: metricTypes
        };
    }
    
    return await Analytics.findAll({
        where: whereClause,
        order: [['recorded_at', 'ASC']]
    });
};

Analytics.getAggregatedMetrics = async (userId, startDate, endDate, groupBy = 'day') => {
    const { Op, fn, col } = require('sequelize');
    
    let groupByClause;
    switch (groupBy) {
        case 'hour':
            groupByClause = [fn('date_trunc', 'hour', col('recorded_at'))];
            break;
        case 'day':
            groupByClause = [fn('date', col('recorded_at'))];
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
    
    return await Analytics.findAll({
        where: {
            user_id: userId,
            recorded_at: {
                [Op.between]: [startDate, endDate]
            }
        },
        attributes: [
            ...groupByClause,
            'metric_type',
            [fn('sum', col('metric_value')), 'total_value'],
            [fn('count', col('*')), 'record_count']
        ],
        group: [...groupByClause, 'metric_type'],
        order: groupByClause
    });
};

Analytics.getTopPerformingContent = async (userId, startDate, endDate, limit = 10) => {
    const { Op } = require('sequelize');
    
    return await Analytics.findAll({
        where: {
            user_id: userId,
            metric_type: 'engagement',
            recorded_at: {
                [Op.between]: [startDate, endDate]
            }
        },
        attributes: [
            'content_id',
            [Op.fn('sum', Op.col('metric_value')), 'total_engagement']
        ],
        group: ['content_id'],
        order: [[Op.fn('sum', Op.col('metric_value')), 'DESC']],
        limit,
        include: [{
            model: require('./Content'),
            as: 'content',
            attributes: ['title', 'content', 'published_at']
        }]
    });
};

Analytics.getEngagementRate = async (userId, startDate, endDate) => {
    const { Op } = require('sequelize');
    
    const impressions = await Analytics.sum('metric_value', {
        where: {
            user_id: userId,
            metric_type: 'impression',
            recorded_at: {
                [Op.between]: [startDate, endDate]
            }
        }
    });
    
    const totalEngagement = await Analytics.sum('metric_value', {
        where: {
            user_id: userId,
            metric_type: {
                [Op.in]: ['like', 'retweet', 'reply', 'quote']
            },
            recorded_at: {
                [Op.between]: [startDate, endDate]
            }
        }
    });
    
    const impressionsValue = impressions || 1;
    const engagementValue = totalEngagement || 0;
    
    return {
        impressions: impressionsValue,
        total_engagement: engagementValue,
        engagement_rate: (engagementValue / impressionsValue) * 100
    };
};

Analytics.getGrowthMetrics = async (userId, startDate, endDate) => {
    const { Op } = require('sequelize');
    
    // Get followers gained/lost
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
    
    // Get total content published
    const contentPublished = await Analytics.count({
        where: {
            user_id: userId,
            metric_type: 'impression',
            recorded_at: {
                [Op.between]: [startDate, endDate]
            }
        },
        distinct: true,
        col: 'content_id'
    });
    
    return {
        followers_gained: follows || 0,
        followers_lost: unfollows || 0,
        net_follower_growth: (follows || 0) - (unfollows || 0),
        content_published: contentPublished || 0
    };
};

Analytics.getPlatformMetrics = async (userId, startDate, endDate) => {
    const { Op } = require('sequelize');
    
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
            [Op.fn('sum', Op.col('metric_value')), 'total_value'],
            [Op.fn('count', Op.col('*')), 'record_count']
        ],
        group: ['platform', 'metric_type'],
        order: ['platform', 'metric_type']
    });
};

// Scopes
Analytics.addScope('recent', (days = 30) => ({
    where: {
        recorded_at: {
            [require('sequelize').Op.gte]: new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        }
    }
}));

Analytics.addScope('byMetricType', (metricType) => ({
    where: {
        metric_type: metricType
    }
}));

Analytics.addScope('byPlatform', (platform) => ({
    where: {
        platform: platform
    }
}));

// Associations will be defined in the model index file
Analytics.associate = (models) => {
    Analytics.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
    });
    
    Analytics.belongsTo(models.Content, {
        foreignKey: 'content_id',
        as: 'content'
    });
};

module.exports = Analytics;