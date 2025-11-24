const { User, Subscription } = require('../models');
const { AppError, ValidationError, NotFoundError } = require('../middleware/errorHandler');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Joi = require('joi');

// Validation schemas
const createCheckoutSchema = Joi.object({
    price_id: Joi.string().required(),
    success_url: Joi.string().uri().required(),
    cancel_url: Joi.string().uri().required()
});

const updateSubscriptionSchema = Joi.object({
    subscription_id: Joi.string().required(),
    new_price_id: Joi.string().required()
});

class BillingController {
    // Get available plans
    async getPlans(req, res, next) {
        try {
            const plans = [
                {
                    id: 'free',
                    name: 'Free',
                    description: 'Perfect for getting started',
                    price: 0,
                    currency: 'usd',
                    interval: 'month',
                    features: [
                        '5 posts per day',
                        'Basic AI analysis',
                        'Standard analytics',
                        'Community support'
                    ],
                    limits: {
                        posts_per_day: 5,
                        analyses_per_day: 10,
                        content_history_days: 30
                    }
                },
                {
                    id: 'starter',
                    name: 'Starter',
                    description: 'Great for individual creators',
                    price: 9,
                    currency: 'usd',
                    interval: 'month',
                    stripe_price_id: process.env.STRIPE_STARTER_PRICE_ID,
                    features: [
                        '20 posts per day',
                        'Advanced AI analysis',
                        'Detailed analytics',
                        'Priority support',
                        'Content scheduling',
                        'Export reports'
                    ],
                    limits: {
                        posts_per_day: 20,
                        analyses_per_day: 50,
                        content_history_days: 90
                    }
                },
                {
                    id: 'professional',
                    name: 'Professional',
                    description: 'For serious content creators',
                    price: 29,
                    currency: 'usd',
                    interval: 'month',
                    stripe_price_id: process.env.STRIPE_PROFESSIONAL_PRICE_ID,
                    features: [
                        'Unlimited posts',
                        'Premium AI analysis',
                        'Advanced analytics & insights',
                        'Priority support',
                        'Team collaboration',
                        'Custom integrations',
                        'White-label reports'
                    ],
                    limits: {
                        posts_per_day: -1, // unlimited
                        analyses_per_day: 200,
                        content_history_days: 365
                    }
                },
                {
                    id: 'enterprise',
                    name: 'Enterprise',
                    description: 'For teams and organizations',
                    price: 99,
                    currency: 'usd',
                    interval: 'month',
                    stripe_price_id: process.env.STRIPE_ENTERPRISE_PRICE_ID,
                    features: [
                        'Everything in Professional',
                        'Multiple team members',
                        'Advanced security',
                        'Dedicated support',
                        'Custom AI models',
                        'API access',
                        'SLA guarantee'
                    ],
                    limits: {
                        posts_per_day: -1, // unlimited
                        analyses_per_day: -1, // unlimited
                        content_history_days: -1 // unlimited
                    }
                }
            ];
            
            res.json({
                success: true,
                data: { plans }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Create checkout session
    async createCheckoutSession(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = createCheckoutSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { price_id, success_url, cancel_url } = value;
            
            // Create or get Stripe customer
            let customerId = user.stripe_customer_id;
            if (!customerId) {
                const customer = await stripe.customers.create({
                    email: user.email,
                    name: user.getFullName(),
                    metadata: {
                        user_id: user.id
                    }
                });
                customerId = customer.id;
                await user.update({ stripe_customer_id: customerId });
            }
            
            // Create checkout session
            const session = await stripe.checkout.sessions.create({
                customer: customerId,
                payment_method_types: ['card'],
                line_items: [
                    {
                        price: price_id,
                        quantity: 1
                    }
                ],
                mode: 'subscription',
                success_url: `${success_url}?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: cancel_url,
                metadata: {
                    user_id: user.id
                }
            });
            
            res.json({
                success: true,
                data: {
                    session_id: session.id,
                    checkout_url: session.url
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Handle Stripe webhook
    async handleWebhook(req, res, next) {
        try {
            const sig = req.headers['stripe-signature'];
            let event;
            
            try {
                event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
            } catch (err) {
                console.error('Webhook signature verification failed:', err.message);
                return res.status(400).send(`Webhook Error: ${err.message}`);
            }
            
            // Handle the event
            switch (event.type) {
                case 'checkout.session.completed':
                    await this.handleCheckoutSessionCompleted(event.data.object);
                    break;
                    
                case 'customer.subscription.created':
                    await this.handleSubscriptionCreated(event.data.object);
                    break;
                    
                case 'customer.subscription.updated':
                    await this.handleSubscriptionUpdated(event.data.object);
                    break;
                    
                case 'customer.subscription.deleted':
                    await this.handleSubscriptionDeleted(event.data.object);
                    break;
                    
                case 'invoice.payment_succeeded':
                    await this.handlePaymentSucceeded(event.data.object);
                    break;
                    
                case 'invoice.payment_failed':
                    await this.handlePaymentFailed(event.data.object);
                    break;
                    
                default:
                    console.log(`Unhandled event type: ${event.type}`);
            }
            
            res.json({ received: true });
            
        } catch (error) {
            console.error('Webhook handler error:', error);
            res.status(500).send('Internal Server Error');
        }
    }
    
    // Get user's subscription
    async getSubscription(req, res, next) {
        try {
            const user = req.user;
            
            const subscription = await Subscription.findOne({
                where: { user_id: user.id }
            });
            
            if (!subscription) {
                return res.json({
                    success: true,
                    data: {
                        subscription: null,
                        plan: 'free'
                    }
                });
            }
            
            // Get Stripe subscription details
            let stripeSubscription = null;
            if (subscription.stripe_subscription_id) {
                try {
                    stripeSubscription = await stripe.subscriptions.retrieve(
                        subscription.stripe_subscription_id
                    );
                } catch (error) {
                    console.error('Error fetching Stripe subscription:', error);
                }
            }
            
            res.json({
                success: true,
                data: {
                    subscription: {
                        ...subscription.toJSON(),
                        stripe_details: stripeSubscription
                    }
                }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Update subscription
    async updateSubscription(req, res, next) {
        try {
            const user = req.user;
            const { error, value } = updateSubscriptionSchema.validate(req.body);
            if (error) {
                throw new ValidationError('Validation failed', error.details);
            }
            
            const { subscription_id, new_price_id } = value;
            
            // Verify user owns this subscription
            const subscription = await Subscription.findOne({
                where: {
                    user_id: user.id,
                    stripe_subscription_id: subscription_id
                }
            });
            
            if (!subscription) {
                throw new NotFoundError('Subscription not found');
            }
            
            // Update Stripe subscription
            const updatedSubscription = await stripe.subscriptions.update(
                subscription_id,
                {
                    items: [
                        {
                            id: subscription.stripe_subscription_id,
                            price: new_price_id
                        }
                    ]
                }
            );
            
            // Update local subscription record
            await subscription.update({
                plan_id: new_price_id,
                status: updatedSubscription.status
            });
            
            res.json({
                success: true,
                message: 'Subscription updated successfully',
                data: { subscription: updatedSubscription }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Cancel subscription
    async cancelSubscription(req, res, next) {
        try {
            const user = req.user;
            const { subscription_id } = req.params;
            
            // Verify user owns this subscription
            const subscription = await Subscription.findOne({
                where: {
                    user_id: user.id,
                    stripe_subscription_id: subscription_id
                }
            });
            
            if (!subscription) {
                throw new NotFoundError('Subscription not found');
            }
            
            // Cancel at period end
            await stripe.subscriptions.update(subscription_id, {
                cancel_at_period_end: true
            });
            
            // Update local record
            await subscription.update({
                cancel_at_period_end: true
            });
            
            res.json({
                success: true,
                message: 'Subscription will be cancelled at the end of the current billing period'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get billing history
    async getBillingHistory(req, res, next) {
        try {
            const user = req.user;
            
            if (!user.stripe_customer_id) {
                return res.json({
                    success: true,
                    data: { invoices: [] }
                });
            }
            
            const invoices = await stripe.invoices.list({
                customer: user.stripe_customer_id,
                limit: 10
            });
            
            res.json({
                success: true,
                data: { invoices: invoices.data }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Get payment methods
    async getPaymentMethods(req, res, next) {
        try {
            const user = req.user;
            
            if (!user.stripe_customer_id) {
                return res.json({
                    success: true,
                    data: { payment_methods: [] }
                });
            }
            
            const paymentMethods = await stripe.paymentMethods.list({
                customer: user.stripe_customer_id,
                type: 'card'
            });
            
            res.json({
                success: true,
                data: { payment_methods: paymentMethods.data }
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Add payment method
    async addPaymentMethod(req, res, next) {
        try {
            const user = req.user;
            const { payment_method_id } = req.body;
            
            if (!payment_method_id) {
                throw new ValidationError('Payment method ID is required');
            }
            
            // Create or get Stripe customer
            let customerId = user.stripe_customer_id;
            if (!customerId) {
                const customer = await stripe.customers.create({
                    email: user.email,
                    name: user.getFullName(),
                    metadata: {
                        user_id: user.id
                    }
                });
                customerId = customer.id;
                await user.update({ stripe_customer_id: customerId });
            }
            
            // Attach payment method to customer
            await stripe.paymentMethods.attach(payment_method_id, {
                customer: customerId
            });
            
            res.json({
                success: true,
                message: 'Payment method added successfully'
            });
            
        } catch (error) {
            next(error);
        }
    }
    
    // Webhook event handlers
    async handleCheckoutSessionCompleted(session) {
        const userId = session.metadata.user_id;
        const user = await User.findByPk(userId);
        
        if (user) {
            // Update user subscription tier based on price ID
            const priceId = session.line_items[0].price.id;
            let newPlan = 'free';
            
            if (priceId === process.env.STRIPE_STARTER_PRICE_ID) {
                newPlan = 'starter';
            } else if (priceId === process.env.STRIPE_PROFESSIONAL_PRICE_ID) {
                newPlan = 'professional';
            } else if (priceId === process.env.STRIPE_ENTERPRISE_PRICE_ID) {
                newPlan = 'enterprise';
            }
            
            await user.update({
                subscription_tier: newPlan,
                subscription_status: 'active'
            });
            
            // Send confirmation email
            const { emailService } = require('../services/emailService');
            await emailService.sendSubscriptionConfirmation(user, {
                name: newPlan.charAt(0).toUpperCase() + newPlan.slice(1),
                price: session.amount_total / 100,
                interval: 'month'
            });
        }
    }
    
    async handleSubscriptionCreated(subscription) {
        const customerId = subscription.customer;
        const user = await User.findOne({ where: { stripe_customer_id: customerId } });
        
        if (user) {
            await Subscription.create({
                user_id: user.id,
                stripe_customer_id: customerId,
                stripe_subscription_id: subscription.id,
                plan_id: subscription.items.data[0].price.id,
                plan_name: subscription.items.data[0].price.nickname || 'Unknown Plan',
                status: subscription.status,
                current_period_start: new Date(subscription.current_period_start * 1000),
                current_period_end: new Date(subscription.current_period_end * 1000),
                trial_start: subscription.trial_start ? new Date(subscription.trial_start * 1000) : null,
                trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null
            });
        }
    }
    
    async handleSubscriptionUpdated(subscription) {
        const subscriptionRecord = await Subscription.findOne({
            where: { stripe_subscription_id: subscription.id }
        });
        
        if (subscriptionRecord) {
            await subscriptionRecord.update({
                status: subscription.status,
                current_period_start: new Date(subscription.current_period_start * 1000),
                current_period_end: new Date(subscription.current_period_end * 1000),
                cancel_at_period_end: subscription.cancel_at_period_end
            });
        }
    }
    
    async handleSubscriptionDeleted(subscription) {
        const subscriptionRecord = await Subscription.findOne({
            where: { stripe_subscription_id: subscription.id }
        });
        
        if (subscriptionRecord) {
            await subscriptionRecord.update({
                status: 'cancelled',
                cancelled_at: new Date()
            });
            
            // Update user to free plan
            const user = await User.findByPk(subscriptionRecord.user_id);
            if (user) {
                await user.update({
                    subscription_tier: 'free',
                    subscription_status: 'inactive'
                });
            }
        }
    }
    
    async handlePaymentSucceeded(invoice) {
        // Handle successful payment
        console.log('Payment succeeded for invoice:', invoice.id);
    }
    
    async handlePaymentFailed(invoice) {
        // Handle failed payment
        console.log('Payment failed for invoice:', invoice.id);
        
        // Could send email notification to user
        // Could update subscription status
    }
}

module.exports = new BillingController();