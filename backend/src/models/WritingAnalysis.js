const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WritingAnalysis = sequelize.define('WritingAnalysis', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    content_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'content',
            key: 'id'
        }
    },
    user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    analysis_type: {
        type: DataTypes.ENUM(
            'readability',
            'tone',
            'engagement',
            'grammar',
            'sentiment',
            'seo',
            'accessibility',
            'comprehensive'
        ),
        allowNull: false
    },
    score: {
        type: DataTypes.FLOAT,
        allowNull: true,
        validate: {
            min: 0,
            max: 100
        }
    },
    feedback: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    suggestions: {
        type: DataTypes.JSONB,
        defaultValue: []
    },
    highlights: {
        type: DataTypes.JSONB,
        defaultValue: []
    },
    detailed_analysis: {
        type: DataTypes.JSONB,
        defaultValue: {}
    },
    ai_model: {
        type: DataTypes.STRING,
        allowNull: true
    },
    processing_time_ms: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    cost_credits: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    }
}, {
    tableName: 'writing_analyses',
    timestamps: true,
    indexes: [
        {
            fields: ['content_id', 'analysis_type']
        },
        {
            fields: ['user_id', 'created_at']
        },
        {
            fields: ['analysis_type', 'created_at']
        },
        {
            fields: ['content_id', 'created_at']
        }
    ]
});

// Instance methods
WritingAnalysis.prototype.getSuggestionsByType = function(type) {
    return this.suggestions.filter(suggestion => suggestion.type === type);
};

WritingAnalysis.prototype.getHighlightsByType = function(type) {
    return this.highlights.filter(highlight => highlight.type === type);
};

WritingAnalysis.prototype.getOverallScore = function() {
    if (!this.detailed_analysis) return this.score;
    
    const scores = Object.values(this.detailed_analysis)
        .filter(value => typeof value === 'number' && value >= 0 && value <= 100);
    
    return scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : this.score;
};

// Class methods
WritingAnalysis.findByContentId = function(contentId, options = {}) {
    return this.findAll({
        where: { content_id: contentId },
        order: [['created_at', 'DESC']],
        ...options
    });
};

WritingAnalysis.findByUserId = function(userId, options = {}) {
    return this.findAll({
        where: { user_id: userId },
        order: [['created_at', 'DESC']],
        ...options
    });
};

WritingAnalysis.findLatestByType = function(contentId, analysisType) {
    return this.findOne({
        where: {
            content_id: contentId,
            analysis_type: analysisType
        },
        order: [['created_at', 'DESC']]
    });
};

WritingAnalysis.getUserAnalysisStats = async function(userId, startDate, endDate) {
    const { Op, fn, col } = require('sequelize');
    
    return await WritingAnalysis.findAll({
        where: {
            user_id: userId,
            created_at: {
                [Op.between]: [startDate, endDate]
            }
        },
        attributes: [
            'analysis_type',
            [fn('count', col('*')), 'analysis_count'],
            [fn('avg', col('score')), 'average_score'],
            [fn('sum', col('cost_credits')), 'total_credits_used']
        ],
        group: ['analysis_type'],
        order: [[fn('count', col('*')), 'DESC']]
    });
};

WritingAnalysis.getPerformanceTrends = async function(userId, analysisType, startDate, endDate) {
    const { Op, fn, col } = require('sequelize');
    
    return await WritingAnalysis.findAll({
        where: {
            user_id: userId,
            analysis_type: analysisType,
            created_at: {
                [Op.between]: [startDate, endDate]
            }
        },
        attributes: [
            [fn('date', col('created_at')), 'date'],
            [fn('avg', col('score')), 'average_score'],
            [fn('count', col('*')), 'analysis_count']
        ],
        group: [fn('date', col('created_at'))],
        order: [[fn('date', col('created_at')), 'ASC']]
    });
};

WritingAnalysis.getTopSuggestions = async function(userId, analysisType, limit = 10) {
    const analyses = await WritingAnalysis.findAll({
        where: {
            user_id: userId,
            analysis_type: analysisType
        },
        order: [['created_at', 'DESC']],
        limit: 50 // Get recent analyses to find common suggestions
    });
    
    const allSuggestions = analyses.flatMap(analysis => analysis.suggestions || []);
    
    // Count frequency of each suggestion type
    const suggestionCounts = {};
    allSuggestions.forEach(suggestion => {
        const key = `${suggestion.type}-${suggestion.category}`;
        suggestionCounts[key] = (suggestionCounts[key] || 0) + 1;
    });
    
    // Return most common suggestions
    return Object.entries(suggestionCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, limit)
        .map(([key, count]) => ({
            suggestion: key,
            frequency: count
        }));
};

// Scopes
WritingAnalysis.addScope('byType', (type) => ({
    where: {
        analysis_type: type
    }
}));

WritingAnalysis.addScope('recent', (days = 30) => ({
    where: {
        created_at: {
            [require('sequelize').Op.gte]: new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        }
    }
}));

WritingAnalysis.addScope('byScoreRange', (minScore, maxScore) => ({
    where: {
        score: {
            [require('sequelize').Op.between]: [minScore, maxScore]
        }
    }
}));

// Associations will be defined in the model index file
WritingAnalysis.associate = (models) => {
    WritingAnalysis.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
    });
    
    WritingAnalysis.belongsTo(models.Content, {
        foreignKey: 'content_id',
        as: 'content'
    });
};

module.exports = WritingAnalysis;