const { sequelize } = require('../config/database');

// Import all models
const User = require('./User');
const Content = require('./Content');
const Analytics = require('./Analytics');
const WritingAnalysis = require('./WritingAnalysis');
const Subscription = require('./Subscription');

// Define associations
const defineAssociations = () => {
    // User associations
    User.hasMany(Content, {
        foreignKey: 'user_id',
        as: 'content'
    });
    
    User.hasMany(Analytics, {
        foreignKey: 'user_id',
        as: 'analytics'
    });
    
    User.hasMany(WritingAnalysis, {
        foreignKey: 'user_id',
        as: 'writing_analyses'
    });
    
    User.hasOne(Subscription, {
        foreignKey: 'user_id',
        as: 'subscription'
    });
    
    // Content associations
    Content.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'user'
    });
    
    Content.hasMany(Analytics, {
        foreignKey: 'content_id',
        as: 'analytics'
    });
    
    Content.hasMany(WritingAnalysis, {
        foreignKey: 'content_id',
        as: 'writing_analyses'
    });
    
    Content.belongsTo(Content, {
        foreignKey: 'thread_parent_id',
        as: 'thread_parent'
    });
    
    Content.hasMany(Content, {
        foreignKey: 'thread_parent_id',
        as: 'thread_replies'
    });
    
    // Analytics associations
    Analytics.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'user'
    });
    
    Analytics.belongsTo(Content, {
        foreignKey: 'content_id',
        as: 'content'
    });
    
    // WritingAnalysis associations
    WritingAnalysis.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'user'
    });
    
    WritingAnalysis.belongsTo(Content, {
        foreignKey: 'content_id',
        as: 'content'
    });
    
    // Subscription associations
    Subscription.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'user'
    });
};

// Call the function to define associations
defineAssociations();

// Export all models
module.exports = {
    sequelize,
    User,
    Content,
    Analytics,
    WritingAnalysis,
    Subscription
};