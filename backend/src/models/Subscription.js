const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Subscription = sequelize.define('Subscription', {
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
    stripe_customer_id: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
    stripe_subscription_id: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
    plan_id: {
        type: DataTypes.STRING,
        allowNull: false
    },
    plan_name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('active', 'inactive', 'cancelled', 'past_due', 'incomplete', 'incomplete_expired', 'trialing'),
        defaultValue: 'active'
    },
    current_period_start: {
        type: DataTypes.DATE,
        allowNull: true
    },
    current_period_end: {
        type: DataTypes.DATE,
        allowNull: true
    },
    cancel_at_period_end: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    cancelled_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    trial_start: {
        type: DataTypes.DATE,
        allowNull: true
    },
    trial_end: {
        type: DataTypes.DATE,
        allowNull: true
    },
    billing_cycle_anchor: {
        type: DataTypes.DATE,
        allowNull: true
    },
    latest_invoice_id: {
        type: DataTypes.STRING,
        allowNull: true
    },
    payment_method_id: {
        type: DataTypes.STRING,
        allowNull: true
    },
    default_payment_method: {
        type: DataTypes.STRING,
        allowNull: true
    },
    metadata: {
        type: DataTypes.JSONB,
        defaultValue: {
            features_used: [],
            usage_limits: {},
            upgrade_prompts_shown: 0,
            downgrade_attempts: 0,
            support_tickets: 0,
            feature_requests: []
        }
    }
}, {
    tableName: 'subscriptions',
    timestamps: true,
    paranoid: true,
    indexes: [
        {
            unique: true,
            fields: ['user_id']
        },
        {
            unique: true,
            fields: ['stripe_customer_id']
        },
        {
            unique: true,
            fields: ['stripe_subscription_id']
        },
        {
            fields: ['status']
        },
        {
            fields: ['current_period_end']
        },
        {
            fields: ['trial_end']
        }
    ]
});

// Instance methods
Subscription.prototype.isActive = function() {
    return this.status === 'active' || this.status === 'trialing';
};

Subscription.prototype.isTrial = function() {
    return this.status === 'trialing';
};

Subscription.prototype.isCancelled = function() {
    return this.status === 'cancelled' || this.cancel_at_period_end;
};

Subscription.prototype.isPastDue = function() {
    return this.status === 'past_due';
};

Subscription.prototype.getDaysUntilRenewal = function() {
    if (!this.current_period_end) return 0;
    const now = new Date();
    const renewalDate = new Date(this.current_period_end);
    const diffTime = renewalDate - now;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

Subscription.prototype.getDaysUntilTrialEnd = function() {
    if (!this.trial_end) return 0;
    const now = new Date();
    const trialEndDate = new Date(this.trial_end);
    const diffTime = trialEndDate - now;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

Subscription.prototype.updateMetadata = function(key, value) {
    const metadata = this.metadata || {};
    metadata[key] = value;
    return this.update({ metadata });
};

Subscription.prototype.incrementMetadata = function(key, increment = 1) {
    const metadata = this.metadata || {};
    metadata[key] = (metadata[key] || 0) + increment;
    return this.update({ metadata });
};

// Class methods
Subscription.findByUserId = function(userId) {
    return this.findOne({ where: { user_id: userId } });
};

Subscription.findByStripeCustomerId = function(stripeCustomerId) {
    return this.findOne({ where: { stripe_customer_id: stripeCustomerId } });
};

Subscription.findByStripeSubscriptionId = function(stripeSubscriptionId) {
    return this.findOne({ where: { stripe_subscription_id: stripeSubscriptionId } });
};

Subscription.findActiveSubscriptions = function() {
    return this.findAll({
        where: {
            status: {
                [require('sequelize').Op.in]: ['active', 'trialing']
            }
        }
    });
};

Subscription.findExpiringSubscriptions = function(days = 7) {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    
    return this.findAll({
        where: {
            current_period_end: {
                [require('sequelize').Op.lte]: expiryDate
            },
            cancel_at_period_end: false,
            status: 'active'
        }
    });
};

Subscription.findTrialEndingSubscriptions = function(days = 3) {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    
    return this.findAll({
        where: {
            trial_end: {
                [require('sequelize').Op.lte]: expiryDate
            },
            status: 'trialing'
        }
    });
};

// Scopes
Subscription.addScope('active', {
    where: {
        status: {
            [require('sequelize').Op.in]: ['active', 'trialing']
        }
    }
});

Subscription.addScope('trial', {
    where: {
        status: 'trialing'
    }
});

Subscription.addScope('cancelled', {
    where: {
        status: 'cancelled'
    }
});

Subscription.addScope('past_due', {
    where: {
        status: 'past_due'
    }
});

Subscription.addScope('expiring', (days = 7) => {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    
    return {
        where: {
            current_period_end: {
                [require('sequelize').Op.lte]: expiryDate
            },
            cancel_at_period_end: false,
            status: 'active'
        }
    };
});

// Associations will be defined in the model index file
Subscription.associate = (models) => {
    Subscription.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
    });
};

module.exports = Subscription;