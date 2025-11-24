const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Content = sequelize.define('Content', {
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
    title: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            len: [0, 500]
        }
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            len: [1, 5000]
        }
    },
    content_type: {
        type: DataTypes.ENUM('post', 'thread', 'reply', 'quote'),
        defaultValue: 'post'
    },
    status: {
        type: DataTypes.ENUM('draft', 'published', 'scheduled', 'archived'),
        defaultValue: 'draft'
    },
    scheduled_for: {
        type: DataTypes.DATE,
        allowNull: true
    },
    published_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    platform: {
        type: DataTypes.ENUM('twitter', 'linkedin', 'facebook', 'instagram'),
        defaultValue: 'twitter'
    },
    platform_post_id: {
        type: DataTypes.STRING,
        allowNull: true
    },
    engagement_score: {
        type: DataTypes.FLOAT,
        allowNull: true,
        validate: {
            min: 0,
            max: 100
        }
    },
    readability_score: {
        type: DataTypes.FLOAT,
        allowNull: true,
        validate: {
            min: 0,
            max: 100
        }
    },
    tone_analysis: {
        type: DataTypes.JSONB,
        defaultValue: {
            primary_tone: 'neutral',
            confidence: 0,
            emotional_scores: {
                joy: 0,
                sadness: 0,
                anger: 0,
                fear: 0,
                surprise: 0,
                disgust: 0
            }
        }
    },
    word_count: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    character_count: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    hashtags: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        defaultValue: []
    },
    mentions: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        defaultValue: []
    },
    urls: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        defaultValue: []
    },
    media_urls: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        defaultValue: []
    },
    is_thread: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    thread_position: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    thread_parent_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
            model: 'content',
            key: 'id'
        }
    },
    performance_metrics: {
        type: DataTypes.JSONB,
        defaultValue: {
            impressions: 0,
            likes: 0,
            retweets: 0,
            replies: 0,
            quotes: 0,
            bookmarks: 0,
            clicks: 0,
            profile_visits: 0,
            follows: 0,
            unfollows: 0,
            engagement_rate: 0,
            click_through_rate: 0
        }
    },
    tags: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        defaultValue: []
    },
    category: {
        type: DataTypes.STRING,
        allowNull: true
    },
    language: {
        type: DataTypes.STRING,
        defaultValue: 'en'
    },
    location: {
        type: DataTypes.STRING,
        allowNull: true
    },
    sentiment_score: {
        type: DataTypes.FLOAT,
        allowNull: true,
        validate: {
            min: -1,
            max: 1
        }
    },
    seo_score: {
        type: DataTypes.FLOAT,
        allowNull: true,
        validate: {
            min: 0,
            max: 100
        }
    },
    accessibility_score: {
        type: DataTypes.FLOAT,
        allowNull: true,
        validate: {
            min: 0,
            max: 100
        }
    },
    metadata: {
        type: DataTypes.JSONB,
        defaultValue: {
            writing_time_seconds: 0,
            edits_count: 0,
            ai_suggestions_used: 0,
            human_edits_count: 0,
            collaboration_count: 0,
            saved_from_templates: [],
            export_formats: [],
            social_media_metadata: {}
        }
    }
}, {
    tableName: 'content',
    timestamps: true,
    paranoid: true,
    indexes: [
        {
            fields: ['user_id', 'created_at']
        },
        {
            fields: ['user_id', 'status']
        },
        {
            fields: ['user_id', 'content_type']
        },
        {
            fields: ['published_at']
        },
        {
            fields: ['platform', 'platform_post_id']
        },
        {
            fields: ['scheduled_for']
        },
        {
            fields: ['tags'],
            using: 'gin'
        },
        {
            fields: ['metadata'],
            using: 'gin'
        }
    ]
});

// Hooks
Content.beforeCreate(async (content) => {
    // Calculate word count and character count
    if (content.content) {
        content.word_count = content.content.split(/\s+/).length;
        content.character_count = content.content.length;
    }
    
    // Extract hashtags, mentions, and URLs
    if (content.content) {
        const hashtags = content.content.match(/#\w+/g);
        const mentions = content.content.match(/@\w+/g);
        const urls = content.content.match(/https?:\/\/[^\s]+/g);
        
        if (hashtags) content.hashtags = hashtags.map(tag => tag.substring(1));
        if (mentions) content.mentions = mentions.map(mention => mention.substring(1));
        if (urls) content.urls = urls;
    }
});

Content.beforeUpdate(async (content) => {
    // Recalculate counts if content changed
    if (content.changed('content')) {
        content.word_count = content.content.split(/\s+/).length;
        content.character_count = content.content.length;
        
        // Re-extract hashtags, mentions, and URLs
        const hashtags = content.content.match(/#\w+/g);
        const mentions = content.content.match(/@\w+/g);
        const urls = content.content.match(/https?:\/\/[^\s]+/g);
        
        content.hashtags = hashtags ? hashtags.map(tag => tag.substring(1)) : [];
        content.mentions = mentions ? mentions.map(mention => mention.substring(1)) : [];
        content.urls = urls || [];
    }
    
    // Set published_at when status changes to published
    if (content.changed('status') && content.status === 'published' && !content.published_at) {
        content.published_at = new Date();
    }
});

// Instance methods
Content.prototype.getEngagementRate = function() {
    const metrics = this.performance_metrics || {};
    const totalEngagement = (metrics.likes || 0) + (metrics.retweets || 0) + (metrics.replies || 0) + (metrics.quotes || 0);
    const impressions = metrics.impressions || 1;
    
    return impressions > 0 ? (totalEngagement / impressions) * 100 : 0;
};

Content.prototype.getPerformanceScore = function() {
    const metrics = this.performance_metrics || {};
    const engagementRate = this.getEngagementRate();
    
    // Calculate performance score based on multiple factors
    let score = 0;
    
    // Engagement rate (40%)
    score += Math.min(engagementRate * 4, 40);
    
    // Readability score (20%)
    if (this.readability_score) {
        score += (this.readability_score / 100) * 20;
    }
    
    // Engagement score from AI (20%)
    if (this.engagement_score) {
        score += (this.engagement_score / 100) * 20;
    }
    
    // Sentiment score (10%)
    if (this.sentiment_score) {
        score += (Math.abs(this.sentiment_score) * 10);
    }
    
    // SEO score (10%)
    if (this.seo_score) {
        score += (this.seo_score / 100) * 10;
    }
    
    return Math.min(score, 100);
};

Content.prototype.isThread = function() {
    return this.is_thread || (this.thread_position && this.thread_position > 1);
};

Content.prototype.getThread = async function() {
    if (!this.is_thread) {
        return [this];
    }
    
    const Content = this.constructor;
    
    if (this.thread_parent_id) {
        // This is a reply in a thread, get the parent and all siblings
        const parent = await Content.findByPk(this.thread_parent_id);
        const siblings = await Content.findAll({
            where: {
                thread_parent_id: this.thread_parent_id
            },
            order: [['thread_position', 'ASC']]
        });
        
        return [parent, ...siblings];
    } else {
        // This is the parent thread, get all children
        const children = await Content.findAll({
            where: {
                thread_parent_id: this.id
            },
            order: [['thread_position', 'ASC']]
        });
        
        return [this, ...children];
    }
};

Content.prototype.updateMetadata = function(key, value) {
    const metadata = this.metadata || {};
    metadata[key] = value;
    return this.update({ metadata });
};

Content.prototype.incrementMetadata = function(key, increment = 1) {
    const metadata = this.metadata || {};
    metadata[key] = (metadata[key] || 0) + increment;
    return this.update({ metadata });
};

// Class methods
Content.findByUserId = function(userId, options = {}) {
    return this.findAll({
        where: { user_id: userId },
        order: [['created_at', 'DESC']],
        ...options
    });
};

Content.findPublished = function(userId, options = {}) {
    return this.findAll({
        where: {
            user_id: userId,
            status: 'published'
        },
        order: [['published_at', 'DESC']],
        ...options
    });
};

Content.findScheduled = function(userId, options = {}) {
    return this.findAll({
        where: {
            user_id: userId,
            status: 'scheduled',
            scheduled_for: {
                [require('sequelize').Op.gt]: new Date()
            }
        },
        order: [['scheduled_for', 'ASC']],
        ...options
    });
};

Content.findByPlatformPostId = function(platform, postId) {
    return this.findOne({
        where: {
            platform,
            platform_post_id: postId
        }
    });
};

Content.findTopPerforming = function(userId, limit = 10) {
    return this.findAll({
        where: {
            user_id: userId,
            status: 'published'
        },
        order: [
            [{ model: sequelize.models.Analytics, as: 'analytics' }, 'engagement_rate', 'DESC']
        ],
        limit,
        include: [{
            model: sequelize.models.Analytics,
            as: 'analytics',
            attributes: ['engagement_rate', 'impressions', 'likes', 'retweets']
        }]
    });
};

Content.findRecent = function(userId, limit = 10) {
    return this.findAll({
        where: { user_id: userId },
        order: [['created_at', 'DESC']],
        limit
    });
};

// Scopes
Content.addScope('published', {
    where: {
        status: 'published'
    }
});

Content.addScope('scheduled', {
    where: {
        status: 'scheduled',
        scheduled_for: {
            [require('sequelize').Op.gt]: new Date()
        }
    }
});

Content.addScope('drafts', {
    where: {
        status: 'draft'
    }
});

Content.addScope('threads', {
    where: {
        is_thread: true
    }
});

Content.addScope('byDate', (startDate, endDate) => ({
    where: {
        created_at: {
            [require('sequelize').Op.between]: [startDate, endDate]
        }
    }
}));

// Associations will be defined in the model index file
Content.associate = (models) => {
    Content.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
    });
    
    Content.hasMany(models.Analytics, {
        foreignKey: 'content_id',
        as: 'analytics'
    });
    
    Content.hasMany(models.WritingAnalysis, {
        foreignKey: 'content_id',
        as: 'writing_analyses'
    });
    
    Content.belongsTo(models.Content, {
        foreignKey: 'thread_parent_id',
        as: 'thread_parent'
    });
    
    Content.hasMany(models.Content, {
        foreignKey: 'thread_parent_id',
        as: 'thread_replies'
    });
};

module.exports = Content;