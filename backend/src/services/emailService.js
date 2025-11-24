const nodemailer = require('nodemailer');
const { AppError } = require('../middleware/errorHandler');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransporter({
            host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
            port: parseInt(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER || 'apikey',
                pass: process.env.SMTP_PASS || process.env.SENDGRID_API_KEY
            }
        });
        
        this.fromEmail = process.env.FROM_EMAIL || 'noreply@xwritepro.com';
        this.appName = 'XWrite Pro';
    }
    
    async sendEmail(options) {
        try {
            const mailOptions = {
                from: `"${this.appName}" <${this.fromEmail}>`,
                to: options.to,
                subject: options.subject,
                text: options.text,
                html: options.html
            };
            
            if (options.cc) mailOptions.cc = options.cc;
            if (options.bcc) mailOptions.bcc = options.bcc;
            if (options.replyTo) mailOptions.replyTo = options.replyTo;
            
            const result = await this.transporter.sendMail(mailOptions);
            return result;
        } catch (error) {
            console.error('Email sending failed:', error);
            throw new AppError('Failed to send email', 500);
        }
    }
    
    async sendWelcomeEmail(user) {
        const subject = `Welcome to ${this.appName}!`;
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Welcome to ${this.appName}</title>
            <style>
                body { font-family: 'Inter', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #ff6b6b, #4ecdc4); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #ffffff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
                .feature { background: #f8f9fa; padding: 20px; margin: 15px 0; border-radius: 8px; border-left: 4px solid #ff6b6b; }
                .cta-button { display: inline-block; background: linear-gradient(135deg, #ff6b6b, #ff8e8e); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 10px 5px; }
                .footer { text-align: center; margin-top: 30px; padding: 20px; color: #666; font-size: 14px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Welcome to ${this.appName}, ${user.first_name || user.username}!</h1>
                    <p>Your AI-powered writing assistant is ready to help you create amazing content.</p>
                </div>
                
                <div class="content">
                    <p>Hi ${user.first_name || user.username},</p>
                    
                    <p>Welcome to ${this.appName}! We're thrilled to have you on board. Your journey to creating better, more engaging content starts now.</p>
                    
                    <div class="feature">
                        <h3>🚀 Get Started Quickly</h3>
                        <p>Visit your dashboard to start writing with real-time AI analysis and feedback.</p>
                        <a href="${process.env.FRONTEND_URL}/dashboard" class="cta-button">Go to Dashboard</a>
                    </div>
                    
                    <div class="feature">
                        <h3>✍️ Real-Time Writing Analysis</h3>
                        <p>Get instant feedback on your writing style, tone, readability, and engagement potential as you type.</p>
                    </div>
                    
                    <div class="feature">
                        <h3>📊 Performance Analytics</h3>
                        <p>Track your content performance, audience engagement, and writing improvement over time.</p>
                    </div>
                    
                    <div class="feature">
                        <h3>🤖 AI-Powered Suggestions</h3>
                        <p>Receive personalized recommendations to improve your content and boost engagement.</p>
                    </div>
                    
                    <div class="feature">
                        <h3>💡 Content Ideas</h3>
                        <p>Never run out of ideas with our AI-powered content suggestion engine.</p>
                        <a href="${process.env.FRONTEND_URL}/dashboard/ideas" class="cta-button">Get Content Ideas</a>
                    </div>
                    
                    <h3>Quick Tips for Success:</h3>
                    <ul>
                        <li>Start with short posts to get familiar with the analysis features</li>
                        <li>Pay attention to the engagement score predictions</li>
                        <li>Experiment with different tones and writing styles</li>
                        <li>Review your analytics weekly to track improvement</li>
                        <li>Use the content ideas generator when you're stuck</li>
                    </ul>
                    
                    <p>If you have any questions or need help, don't hesitate to reach out to our support team.</p>
                    
                    <p>Happy writing!<br>
                    The ${this.appName} Team</p>
                </div>
                
                <div class="footer">
                    <p>You received this email because you signed up for ${this.appName}.</p>
                    <p><a href="${process.env.FRONTEND_URL}/unsubscribe">Unsubscribe</a> | <a href="${process.env.FRONTEND_URL}/privacy">Privacy Policy</a></p>
                </div>
            </div>
        </body>
        </html>
        `;
        
        const text = `
        Welcome to ${this.appName}, ${user.first_name || user.username}!
        
        Your AI-powered writing assistant is ready to help you create amazing content.
        
        Get started quickly by visiting your dashboard: ${process.env.FRONTEND_URL}/dashboard
        
        Key features you'll love:
        - Real-time writing analysis
        - Performance analytics
        - AI-powered suggestions
        - Content ideas generator
        
        Quick tips:
        - Start with short posts to get familiar with the features
        - Pay attention to engagement score predictions
        - Experiment with different tones and styles
        - Review analytics weekly to track improvement
        
        If you need help, contact our support team.
        
        Happy writing!
        The ${this.appName} Team
        `;
        
        return await this.sendEmail({
            to: user.email,
            subject,
            text,
            html
        });
    }
    
    async sendEmailVerification(user, verificationToken) {
        const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
        const subject = `Verify your email - ${this.appName}`;
        
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Verify Your Email</title>
            <style>
                body { font-family: 'Inter', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #ff6b6b, #4ecdc4); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #ffffff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
                .cta-button { display: inline-block; background: linear-gradient(135deg, #ff6b6b, #ff8e8e); color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px; margin: 20px 0; }
                .footer { text-align: center; margin-top: 30px; padding: 20px; color: #666; font-size: 14px; }
                .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Verify Your Email</h1>
                    <p>Complete your ${this.appName} registration</p>
                </div>
                
                <div class="content">
                    <p>Hi ${user.first_name || user.username},</p>
                    
                    <p>Thank you for signing up for ${this.appName}! To complete your registration and start using our AI-powered writing assistant, please verify your email address.</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${verificationUrl}" class="cta-button">Verify Email Address</a>
                    </div>
                    
                    <div class="warning">
                        <strong>Important:</strong> This verification link will expire in 24 hours for security reasons.
                    </div>
                    
                    <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                    <p><code>${verificationUrl}</code></p>
                    
                    <p>If you didn't create an account with ${this.appName}, you can safely ignore this email.</p>
                    
                    <p>Best regards,<br>
                    The ${this.appName} Team</p>
                </div>
                
                <div class="footer">
                    <p><a href="${process.env.FRONTEND_URL}/unsubscribe">Unsubscribe</a> | <a href="${process.env.FRONTEND_URL}/privacy">Privacy Policy</a></p>
                </div>
            </div>
        </body>
        </html>
        `;
        
        const text = `
        Hi ${user.first_name || user.username},
        
        Thank you for signing up for ${this.appName}! To complete your registration, please verify your email address by clicking the link below:
        
        ${verificationUrl}
        
        This verification link will expire in 24 hours for security reasons.
        
        If you didn't create an account with ${this.appName}, you can safely ignore this email.
        
        Best regards,
        The ${this.appName} Team
        `;
        
        return await this.sendEmail({
            to: user.email,
            subject,
            text,
            html
        });
    }
    
    async sendPasswordReset(user, resetToken) {
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
        const subject = `Password Reset Request - ${this.appName}`;
        
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Password Reset</title>
            <style>
                body { font-family: 'Inter', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #ff6b6b, #4ecdc4); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #ffffff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
                .cta-button { display: inline-block; background: linear-gradient(135deg, #ff6b6b, #ff8e8e); color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px; margin: 20px 0; }
                .footer { text-align: center; margin-top: 30px; padding: 20px; color: #666; font-size: 14px; }
                .warning { background: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 20px 0; color: #721c24; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Password Reset Request</h1>
                    <p>Reset your ${this.appName} password</p>
                </div>
                
                <div class="content">
                    <p>Hi ${user.first_name || user.username},</p>
                    
                    <p>We received a request to reset your ${this.appName} password. If you made this request, click the button below to reset your password:</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${resetUrl}" class="cta-button">Reset Password</a>
                    </div>
                    
                    <div class="warning">
                        <strong>Security Notice:</strong> This password reset link will expire in 1 hour for security reasons. If you didn't request this reset, please ignore this email.
                    </div>
                    
                    <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                    <p><code>${resetUrl}</code></p>
                    
                    <p>After resetting your password, you'll be able to log in to your account with your new credentials.</p>
                    
                    <p>If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
                    
                    <p>Best regards,<br>
                    The ${this.appName} Team</p>
                </div>
                
                <div class="footer">
                    <p><a href="${process.env.FRONTEND_URL}/unsubscribe">Unsubscribe</a> | <a href="${process.env.FRONTEND_URL}/privacy">Privacy Policy</a></p>
                </div>
            </div>
        </body>
        </html>
        `;
        
        const text = `
        Hi ${user.first_name || user.username},
        
        We received a request to reset your ${this.appName} password. If you made this request, click the link below:
        
        ${resetUrl}
        
        This password reset link will expire in 1 hour for security reasons.
        
        If you didn't request this reset, please ignore this email.
        
        Best regards,
        The ${this.appName} Team
        `;
        
        return await this.sendEmail({
            to: user.email,
            subject,
            text,
            html
        });
    }
    
    async sendWeeklyReport(user, reportData) {
        const subject = `Your Weekly Writing Report - ${this.appName}`;
        
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Weekly Report</title>
            <style>
                body { font-family: 'Inter', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #ff6b6b, #4ecdc4); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #ffffff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
                .stat-box { background: #f8f9fa; padding: 20px; margin: 15px 0; border-radius: 8px; border-left: 4px solid #4ecdc4; }
                .stat-number { font-size: 24px; font-weight: bold; color: #ff6b6b; }
                .cta-button { display: inline-block; background: linear-gradient(135deg, #4ecdc4, #44a08d); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 10px 5px; }
                .footer { text-align: center; margin-top: 30px; padding: 20px; color: #666; font-size: 14px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Your Weekly Writing Report</h1>
                    <p>See how your content performed this week</p>
                </div>
                
                <div class="content">
                    <p>Hi ${user.first_name || user.username},</p>
                    
                    <p>Here's your weekly report showing how your content performed and how you've improved as a writer:</p>
                    
                    <div class="stat-box">
                        <h3>📈 Content Performance</h3>
                        <div class="stat-number">${reportData.totalPosts || 0}</div>
                        <p>Posts published this week</p>
                        
                        <div class="stat-number">${reportData.avgEngagement || 0}%</div>
                        <p>Average engagement rate</p>
                        
                        <div class="stat-number">${reportData.totalReach || 0}</div>
                        <p>Total reach this week</p>
                    </div>
                    
                    <div class="stat-box">
                        <h3>✍️ Writing Improvement</h3>
                        <div class="stat-number">${reportData.avgReadability || 0}</div>
                        <p>Average readability score</p>
                        
                        <div class="stat-number">${reportData.analysesRun || 0}</div>
                        <p>AI analyses completed</p>
                        
                        <div class="stat-number">${reportData.improvement || 0}%</div>
                        <p>Improvement from last week</p>
                    </div>
                    
                    <div class="stat-box">
                        <h3>🏆 Top Performing Content</h3>
                        <p>Your best content this week:</p>
                        <p><strong>${reportData.topContent || 'No content published'}</strong></p>
                        <p>Engagement: ${reportData.topContentEngagement || 0}%</p>
                    </div>
                    
                    <h3>💡 Recommendations for Next Week:</h3>
                    <ul>
                        ${reportData.recommendations?.map(rec => `<li>${rec}</li>`).join('') || '<li>Keep up the great work!</li>'}
                    </ul>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${process.env.FRONTEND_URL}/analytics" class="cta-button">View Full Analytics</a>
                        <a href="${process.env.FRONTEND_URL}/dashboard" class="cta-button">Create New Content</a>
                    </div>
                    
                    <p>Keep writing and improving! We'll send you another report next week.</p>
                    
                    <p>Best regards,<br>
                    The ${this.appName} Team</p>
                </div>
                
                <div class="footer">
                    <p>You can manage your email preferences in your account settings.</p>
                    <p><a href="${process.env.FRONTEND_URL}/settings/notifications">Manage Preferences</a> | <a href="${process.env.FRONTEND_URL}/privacy">Privacy Policy</a></p>
                </div>
            </div>
        </body>
        </html>
        `;
        
        const text = `
        Hi ${user.first_name || user.username},
        
        Here's your weekly writing report:
        
        Content Performance:
        - Posts published: ${reportData.totalPosts || 0}
        - Average engagement: ${reportData.avgEngagement || 0}%
        - Total reach: ${reportData.totalReach || 0}
        
        Writing Improvement:
        - Average readability: ${reportData.avgReadability || 0}
        - AI analyses completed: ${reportData.analysesRun || 0}
        - Weekly improvement: ${reportData.improvement || 0}%
        
        Top performing content: ${reportData.topContent || 'No content published'}
        
        View full analytics: ${process.env.FRONTEND_URL}/analytics
        Create new content: ${process.env.FRONTEND_URL}/dashboard
        
        Keep writing and improving!
        The ${this.appName} Team
        `;
        
        return await this.sendEmail({
            to: user.email,
            subject,
            text,
            html
        });
    }
    
    async sendSubscriptionConfirmation(user, planDetails) {
        const subject = `Welcome to ${planDetails.name} - ${this.appName}`;
        
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Subscription Confirmed</title>
            <style>
                body { font-family: 'Inter', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #4ecdc4, #44a08d); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #ffffff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
                .feature { background: #f8f9fa; padding: 20px; margin: 15px 0; border-radius: 8px; border-left: 4px solid #4ecdc4; }
                .cta-button { display: inline-block; background: linear-gradient(135deg, #4ecdc4, #44a08d); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 10px 5px; }
                .footer { text-align: center; margin-top: 30px; padding: 20px; color: #666; font-size: 14px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Welcome to ${planDetails.name}!</h1>
                    <p>Your subscription is now active</p>
                </div>
                
                <div class="content">
                    <p>Hi ${user.first_name || user.username},</p>
                    
                    <p>Great news! Your ${planDetails.name} subscription is now active. You now have access to all the premium features that will help you create even better content.</p>
                    
                    <div class="feature">
                        <h3>📊 Advanced Analytics</h3>
                        <p>Get detailed insights into your content performance and audience engagement.</p>
                    </div>
                    
                    <div class="feature">
                        <h3>🤖 Enhanced AI Analysis</h3>
                        <p>Access more sophisticated writing analysis and personalized recommendations.</p>
                    </div>
                    
                    <div class="feature">
                        <h3>💡 Priority Content Ideas</h3>
                        <p>Get premium content suggestions tailored to your niche and audience.</p>
                    </div>
                    
                    <div class="feature">
                        <h3>📈 Performance Tracking</h3>
                        <p>Track your writing improvement over time with detailed metrics.</p>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${process.env.FRONTEND_URL}/dashboard" class="cta-button">Start Creating</a>
                        <a href="${process.env.FRONTEND_URL}/analytics" class="cta-button">View Analytics</a>
                    </div>
                    
                    <p><strong>Subscription Details:</strong></p>
                    <ul>
                        <li>Plan: ${planDetails.name}</li>
                        <li>Price: ${planDetails.price}</li>
                        <li>Billing cycle: ${planDetails.interval}</li>
                        <li>Next billing date: ${planDetails.nextBillingDate}</li>
                    </ul>
                    
                    <p>You can manage your subscription anytime from your account settings.</p>
                    
                    <p>Thank you for choosing ${this.appName}! We're excited to help you create amazing content.</p>
                    
                    <p>Best regards,<br>
                    The ${this.appName} Team</p>
                </div>
                
                <div class="footer">
                    <p>Questions? Contact our support team at support@xwritepro.com</p>
                    <p><a href="${process.env.FRONTEND_URL}/settings/billing">Manage Subscription</a> | <a href="${process.env.FRONTEND_URL}/privacy">Privacy Policy</a></p>
                </div>
            </div>
        </body>
        </html>
        `;
        
        const text = `
        Hi ${user.first_name || user.username},
        
        Great news! Your ${planDetails.name} subscription is now active.
        
        You now have access to:
        - Advanced analytics
        - Enhanced AI analysis
        - Priority content ideas
        - Performance tracking
        
        Start creating: ${process.env.FRONTEND_URL}/dashboard
        View analytics: ${process.env.FRONTEND_URL}/analytics
        
        Subscription Details:
        - Plan: ${planDetails.name}
        - Price: ${planDetails.price}
        - Billing cycle: ${planDetails.interval}
        - Next billing date: ${planDetails.nextBillingDate}
        
        Thank you for choosing ${this.appName}!
        
        Best regards,
        The ${this.appName} Team
        `;
        
        return await this.sendEmail({
            to: user.email,
            subject,
            text,
            html
        });
    }
    
    // Admin notification emails
    async sendAdminNotification(type, data) {
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@xwritepro.com';
        const subject = `${this.appName} Admin Notification - ${type}`;
        
        const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Admin Notification</title>
        </head>
        <body>
            <h2>${this.appName} Admin Notification</h2>
            <p><strong>Type:</strong> ${type}</p>
            <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
            <h3>Data:</h3>
            <pre>${JSON.stringify(data, null, 2)}</pre>
        </body>
        </html>
        `;
        
        const text = `
        ${this.appName} Admin Notification
        
        Type: ${type}
        Timestamp: ${new Date().toISOString()}
        
        Data:
        ${JSON.stringify(data, null, 2)}
        `;
        
        try {
            return await this.sendEmail({
                to: adminEmail,
                subject,
                text,
                html
            });
        } catch (error) {
            console.error('Failed to send admin notification:', error);
        }
    }
}

module.exports = new EmailService();