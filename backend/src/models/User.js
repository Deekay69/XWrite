const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const { hashPassword } = require('../config/auth');

const User = sequelize.define('User', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        },
        set(value) {
            this.setDataValue('email', value.toLowerCase().trim());
        }
    },
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            len: [3, 30],
            isAlphanumeric: true
        },
        set(value) {
            this.setDataValue('username', value.toLowerCase().trim());
        }
    },
    password_hash: {
        type: DataTypes.STRING,
        allowNull: false
    },
    first_name: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            len: [1, 100]
        },
        set(value) {
            this.setDataValue('first_name', value ? value.trim() : null);
        }
    },
    last_name: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            len: [1, 100]
        },
        set(value) {
            this.setDataValue('last_name', value ? value.trim() : null);
        }
    },
    avatar_url: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            isUrl: true
        }
    },
    bio: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [0, 500]
        }
    },
    website: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            isUrl: true
        }
    },
    twitter_handle: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            len: [1, 100]
        }
    },
    email_verified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    email_verification_token: {
        type: DataTypes.STRING,
        allowNull: true
    },
    email_verification_expires: {
        type: DataTypes.DATE,
        allowNull: true
    },
    password_reset_token: {
        type: DataTypes.STRING,
        allowNull: true
    },
    password_reset_expires: {
        type: DataTypes.DATE,
        allowNull: true
    },
    two_factor_secret: {
        type: DataTypes.STRING,
        allowNull: true
    },
    two_factor_enabled: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    login_attempts: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    lock_until: {
        type: DataTypes.DATE,
        allowNull: true
    },
    last_login: {
        type: DataTypes.DATE,
        allowNull: true
    },
    subscription_tier: {
        type: DataTypes.ENUM('free', 'starter', 'professional', 'enterprise'),
        defaultValue: 'free'
    },
    subscription_status: {
        type: DataTypes.ENUM('active', 'inactive', 'cancelled', 'suspended'),
        defaultValue: 'active'
    },
    trial_ends_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    stripe_customer_id: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
    api_key: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
    api_key_last_used: {
        type: DataTypes.DATE,
        allowNull: true
    },
    preferences: {
        type: DataTypes.JSONB,
        defaultValue: {
            notifications: {
                email: true,
                push: false,
                sms: false
            },
            privacy: {
                profile_visible: true,
                analytics_tracking: true
            },
            writing: {
                default_tone: 'neutral',
                target_audience: 'general',
                content_length: 'medium'
            }
        }
    },
    metadata: {
        type: DataTypes.JSONB,
        defaultValue: {
            total_content_created: 0,
            total_analyses_run: 0,
            average_engagement_score: 0,
            preferred_content_types: [],
            peak_activity_hours: [],
            top_performing_hashtags: []
        }
    }
}, {
    tableName: 'users',
    timestamps: true,
    paranoid: true, // Soft deletes
    indexes: [
        {
            unique: true,
            fields: ['email']
        },
        {
            unique: true,
            fields: ['username']
        },
        {
            unique: true,
            fields: ['stripe_customer_id']
        },
        {
            unique: true,
            fields: ['api_key']
        },
        {
            fields: ['subscription_tier', 'subscription_status']
        },
        {
            fields: ['email_verified']
        },
        {
            fields: ['created_at']
        }
    ]
});

// Hooks
User.beforeCreate(async (user) => {
    if (user.password_hash) {
        user.password_hash = await hashPassword(user.password_hash);
    }
});

User.beforeUpdate(async (user) => {
    if (user.changed('password_hash') && user.password_hash) {
        user.password_hash = await hashPassword(user.password_hash);
    }
});

// Instance methods
User.prototype.toJSON = function() {
    const values = Object.assign({}, this.get());
    
    // Remove sensitive information
    delete values.password_hash;
    delete values.email_verification_token;
    delete values.password_reset_token;
    delete values.two_factor_secret;
    
    return values;
};

User.prototype.getFullName = function() {
    if (this.first_name && this.last_name) {
        return `${this.first_name} ${this.last_name}`;
    }
    return this.username;
};

User.prototype.isLocked = function() {
    return !!(this.lock_until && this.lock_until > Date.now());
};

User.prototype.incLoginAttempts = function() {
    // If we have a previous lock that has expired, restart at 1
    if (this.lock_until && this.lock_until < Date.now()) {
        return this.update({
            login_attempts: 1,
            lock_until: null
        });
    }
    
    const updates = { login_attempts: this.login_attempts + 1 };
    
    // Lock account after 5 failed attempts for 2 hours
    if (this.login_attempts + 1 >= 5 && !this.isLocked()) {
        updates.lock_until = Date.now() + 2 * 60 * 60 * 1000; // 2 hours
    }
    
    return this.update(updates);
};

User.prototype.resetLoginAttempts = function() {
    return this.update({
        login_attempts: 0,
        lock_until: null
    });
};

User.prototype.updateMetadata = function(key, value) {
    const metadata = this.metadata || {};
    metadata[key] = value;
    return this.update({ metadata });
};

User.prototype.incrementMetadata = function(key, increment = 1) {
    const metadata = this.metadata || {};
    metadata[key] = (metadata[key] || 0) + increment;
    return this.update({ metadata });
};

// Class methods
User.findByEmail = function(email) {
    return this.findOne({ where: { email: email.toLowerCase().trim() } });
};

User.findByUsername = function(username) {
    return this.findOne({ where: { username: username.toLowerCase().trim() } });
};

User.findByApiKey = function(apiKey) {
    return this.findOne({ where: { api_key: apiKey } });
};

User.findByStripeCustomerId = function(stripeCustomerId) {
    return this.findOne({ where: { stripe_customer_id: stripeCustomerId } });
};

// Scopes
User.addScope('active', {
    where: {
        subscription_status: 'active',
        email_verified: true
    }
});

User.addScope('subscribed', {
    where: {
        subscription_tier: {
            [require('sequelize').Op.not]: 'free'
        },
        subscription_status: 'active'
    }
});

User.addScope('trial', {
    where: {
        trial_ends_at: {
            [require('sequelize').Op.gt]: new Date()
        }
    }
});

// Associations will be defined in the model index file
User.associate = (models) => {
    User.hasMany(models.Content, {
        foreignKey: 'user_id',
        as: 'content'
    });
    
    User.hasMany(models.Analytics, {
        foreignKey: 'user_id',
        as: 'analytics'
    });
    
    User.hasMany(models.WritingAnalysis, {
        foreignKey: 'user_id',
        as: 'writing_analyses'
    });
    
    User.hasOne(models.Subscription, {
        foreignKey: 'user_id',
        as: 'subscription'
    });
};

module.exports = User;