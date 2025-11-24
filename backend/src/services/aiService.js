const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
const { AppError } = require('../middleware/errorHandler');

class AIService {
    constructor() {
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        
        this.anthropic = new Anthropic({
            apiKey: process.env.ANTHROPIC_API_KEY
        });
    }
    
    async analyzeWriting(content, analysisTypes = ['comprehensive']) {
        try {
            const results = {};
            
            for (const type of analysisTypes) {
                switch (type) {
                    case 'readability':
                        results.readability = await this.analyzeReadability(content);
                        break;
                    case 'tone':
                        results.tone = await this.analyzeTone(content);
                        break;
                    case 'engagement':
                        results.engagement = await this.predictEngagement(content);
                        break;
                    case 'grammar':
                        results.grammar = await this.checkGrammar(content);
                        break;
                    case 'sentiment':
                        results.sentiment = await this.analyzeSentiment(content);
                        break;
                    case 'seo':
                        results.seo = await this.analyzeSEO(content);
                        break;
                    case 'comprehensive':
                        results.comprehensive = await this.comprehensiveAnalysis(content);
                        break;
                    default:
                        throw new AppError(`Unsupported analysis type: ${type}`, 400);
                }
            }
            
            return results;
        } catch (error) {
            throw new AppError(`AI analysis failed: ${error.message}`, 500);
        }
    }
    
    async analyzeReadability(content) {
        const prompt = `
        Analyze the readability of this social media content:
        "${content}"
        
        Provide a detailed analysis including:
        1. Readability score (0-100)
        2. Grade level (1-12)
        3. Word count
        4. Sentence count
        5. Average words per sentence
        6. Complex words (3+ syllables)
        7. Suggestions for improvement
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert in readability analysis. Provide accurate, actionable insights.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.3,
                max_tokens: 500
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return {
                score: result.readability_score || 0,
                grade_level: result.grade_level || 0,
                word_count: result.word_count || 0,
                sentence_count: result.sentence_count || 0,
                avg_words_per_sentence: result.avg_words_per_sentence || 0,
                complex_words: result.complex_words || [],
                suggestions: result.suggestions || [],
                feedback: result.feedback || ''
            };
        } catch (error) {
            // Fallback to basic analysis
            return this.basicReadabilityAnalysis(content);
        }
    }
    
    async analyzeTone(content) {
        const prompt = `
        Analyze the tone of this social media content:
        "${content}"
        
        Provide analysis including:
        1. Primary tone (professional, casual, humorous, serious, enthusiastic, etc.)
        2. Confidence score (0-100)
        3. Emotional analysis (joy, sadness, anger, fear, surprise, disgust scores 0-1)
        4. Formality level (1-10)
        5. Sentiment (positive, negative, neutral)
        6. Suggestions for tone adjustment if needed
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert in tone analysis and emotional intelligence.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.3,
                max_tokens: 500
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return {
                primary_tone: result.primary_tone || 'neutral',
                confidence: result.confidence || 0,
                emotional_scores: {
                    joy: result.joy || 0,
                    sadness: result.sadness || 0,
                    anger: result.anger || 0,
                    fear: result.fear || 0,
                    surprise: result.surprise || 0,
                    disgust: result.disgust || 0
                },
                formality_level: result.formality_level || 5,
                sentiment: result.sentiment || 'neutral',
                suggestions: result.suggestions || []
            };
        } catch (error) {
            return this.basicToneAnalysis(content);
        }
    }
    
    async predictEngagement(content) {
        const prompt = `
        Predict the engagement potential of this social media content:
        "${content}"
        
        Analyze factors that drive engagement:
        1. Engagement score (0-100)
        2. Hook strength (1-10)
        3. Call-to-action effectiveness (1-10)
        4. Emotional appeal (1-10)
        5. Shareability (1-10)
        6. Viral potential (1-10)
        7. Key engagement drivers
        8. Potential improvements
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert in social media engagement prediction.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.3,
                max_tokens: 600
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return {
                engagement_score: result.engagement_score || 0,
                hook_strength: result.hook_strength || 0,
                cta_effectiveness: result.cta_effectiveness || 0,
                emotional_appeal: result.emotional_appeal || 0,
                shareability: result.shareability || 0,
                viral_potential: result.viral_potential || 0,
                engagement_drivers: result.engagement_drivers || [],
                improvements: result.improvements || []
            };
        } catch (error) {
            return this.basicEngagementPrediction(content);
        }
    }
    
    async checkGrammar(content) {
        const prompt = `
        Check the grammar, spelling, and punctuation of this content:
        "${content}"
        
        Provide:
        1. Grammar score (0-100)
        2. Spelling errors count
        3. Grammar errors count
        4. Punctuation errors count
        5. List of specific errors with suggestions
        6. Overall grammar quality assessment
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert grammar checker and writing coach.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.2,
                max_tokens: 800
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return {
                grammar_score: result.grammar_score || 100,
                spelling_errors: result.spelling_errors || 0,
                grammar_errors: result.grammar_errors || 0,
                punctuation_errors: result.punctuation_errors || 0,
                errors: result.errors || [],
                suggestions: result.suggestions || []
            };
        } catch (error) {
            return this.basicGrammarCheck(content);
        }
    }
    
    async analyzeSentiment(content) {
        const prompt = `
        Analyze the sentiment of this content:
        "${content}"
        
        Provide:
        1. Overall sentiment (positive, negative, neutral)
        2. Sentiment score (-1 to 1)
        3. Confidence level (0-100)
        4. Key sentiment indicators
        5. Emotional tone analysis
        6. Context-appropriate sentiment assessment
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert in sentiment analysis and natural language understanding.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.3,
                max_tokens: 400
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return {
                sentiment: result.sentiment || 'neutral',
                score: result.score || 0,
                confidence: result.confidence || 0,
                indicators: result.indicators || [],
                emotional_tone: result.emotional_tone || {},
                context_assessment: result.context_assessment || ''
            };
        } catch (error) {
            return this.basicSentimentAnalysis(content);
        }
    }
    
    async analyzeSEO(content) {
        const prompt = `
        Analyze the SEO potential of this content:
        "${content}"
        
        Provide:
        1. SEO score (0-100)
        2. Keyword density analysis
        3. Meta description suggestions
        4. Header structure recommendations
        5. Internal linking opportunities
        6. Readability for search engines
        7. Mobile optimization suggestions
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an SEO expert with deep knowledge of search engine optimization.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.3,
                max_tokens: 600
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return {
                seo_score: result.seo_score || 0,
                keyword_analysis: result.keyword_analysis || {},
                meta_suggestions: result.meta_suggestions || [],
                header_recommendations: result.header_recommendations || [],
                linking_opportunities: result.linking_opportunities || [],
                readability_score: result.readability_score || 0,
                mobile_suggestions: result.mobile_suggestions || []
            };
        } catch (error) {
            return this.basicSEOAnalysis(content);
        }
    }
    
    async comprehensiveAnalysis(content) {
        const analyses = await Promise.all([
            this.analyzeReadability(content),
            this.analyzeTone(content),
            this.predictEngagement(content),
            this.checkGrammar(content),
            this.analyzeSentiment(content),
            this.analyzeSEO(content)
        ]);
        
        const [readability, tone, engagement, grammar, sentiment, seo] = analyses;
        
        // Calculate overall score
        const scores = [
            readability.score || 0,
            engagement.engagement_score || 0,
            grammar.grammar_score || 0,
            seo.seo_score || 0
        ];
        
        const overallScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
        
        return {
            overall_score: Math.round(overallScore),
            readability,
            tone,
            engagement,
            grammar,
            sentiment,
            seo,
            summary: this.generateSummary(readability, tone, engagement, grammar, sentiment, seo),
            priority_improvements: this.getPriorityImprovements(readability, tone, engagement, grammar, sentiment, seo)
        };
    }
    
    async generateContentIdeas(userProfile, recentContent, trends, count = 5) {
        const prompt = `
        Generate ${count} content ideas for a social media creator with the following profile:
        
        User Profile:
        - Industry/Niche: ${userProfile.industry || 'general'}
        - Audience: ${userProfile.audience || 'general audience'}
        - Content Style: ${userProfile.content_style || 'mixed'}
        - Goals: ${userProfile.goals || 'engagement and growth'}
        
        Recent Content Themes: ${recentContent.slice(0, 10).map(c => c.title || c.content.substring(0, 50)).join(', ')}
        
        Current Trends: ${trends.slice(0, 10).join(', ')}
        
        Generate content ideas that are:
        1. Relevant to the user's niche and audience
        2. Trending or likely to trend
        3. Engaging and shareable
        4. Varied in format (tips, stories, questions, etc.)
        5. Actionable and specific
        
        For each idea, provide:
        - Title/Hook
        - Content format (post, thread, question, etc.)
        - Estimated engagement potential
        - Key points to cover
        - Hashtag suggestions
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert content strategist and social media consultant.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 1200
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return result.ideas || result;
        } catch (error) {
            return this.basicContentIdeas(userProfile, count);
        }
    }
    
    async improveContent(originalContent, improvementType, targetPlatform = 'twitter') {
        const prompt = `
        Improve this social media content for ${targetPlatform}:
        
        Original Content:
        "${originalContent}"
        
        Improvement Type: ${improvementType}
        (Options: engagement, clarity, professionalism, humor, emotion, conciseness)
        
        Provide:
        1. Improved version of the content
        2. Explanation of changes made
        3. Expected impact on engagement
        4. Alternative versions if applicable
        5. Tips for similar improvements in the future
        
        Return the results in JSON format.
        `;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert writing coach and content optimizer.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.5,
                max_tokens: 800
            });
            
            const result = JSON.parse(response.choices[0].message.content);
            return result;
        } catch (error) {
            return this.basicContentImprovement(originalContent, improvementType);
        }
    }
    
    // Fallback basic analysis methods
    basicReadabilityAnalysis(content) {
        const words = content.split(/\s+/).length;
        const sentences = content.split(/[.!?]+/).length;
        const avgWordsPerSentence = words / sentences;
        
        let score = 100;
        
        // Penalize long sentences
        if (avgWordsPerSentence > 20) score -= 20;
        if (avgWordsPerSentence > 30) score -= 20;
        
        // Penalize very long content
        if (words > 100) score -= 10;
        if (words > 200) score -= 10;
        
        return {
            score: Math.max(0, score),
            grade_level: Math.max(1, Math.min(12, avgWordsPerSentence / 2)),
            word_count: words,
            sentence_count: sentences,
            avg_words_per_sentence: avgWordsPerSentence,
            complex_words: [],
            suggestions: [
                avgWordsPerSentence > 20 ? 'Consider shorter sentences' : null,
                words > 200 ? 'Content might be too long for social media' : null
            ].filter(Boolean),
            feedback: 'Basic readability analysis completed'
        };
    }
    
    basicToneAnalysis(content) {
        const exclamationCount = (content.match(/!/g) || []).length;
        const questionCount = (content.match(/\?/g) || []).length;
        const capsCount = (content.match(/[A-Z]/g) || []).length;
        
        let primary_tone = 'neutral';
        if (exclamationCount > 2) primary_tone = 'enthusiastic';
        else if (questionCount > 1) primary_tone = 'inquisitive';
        else if (capsCount > content.length * 0.3) primary_tone = 'aggressive';
        
        return {
            primary_tone,
            confidence: 70,
            emotional_scores: {
                joy: exclamationCount * 0.1,
                sadness: 0,
                anger: 0,
                fear: 0,
                surprise: exclamationCount * 0.05,
                disgust: 0
            },
            formality_level: 5,
            sentiment: 'neutral',
            suggestions: []
        };
    }
    
    basicEngagementPrediction(content) {
        const wordCount = content.split(/\s+/).length;
        const questionCount = (content.match(/\?/g) || []).length;
        const exclamationCount = (content.match(/!/g) || []).length;
        const hashtagCount = (content.match(/#/g) || []).length;
        
        let score = 50;
        
        // Optimal length for engagement
        if (wordCount >= 10 && wordCount <= 50) score += 20;
        
        // Questions drive engagement
        score += questionCount * 10;
        
        // Exclamations show enthusiasm
        score += exclamationCount * 5;
        
        // Hashtags increase discoverability
        score += hashtagCount * 3;
        
        // Penalize very short or very long content
        if (wordCount < 5) score -= 20;
        if (wordCount > 100) score -= 10;
        
        return {
            engagement_score: Math.min(100, Math.max(0, score)),
            hook_strength: 6,
            cta_effectiveness: 5,
            emotional_appeal: 6,
            shareability: 5,
            viral_potential: 4,
            engagement_drivers: [
                questionCount > 0 ? 'Questions encourage responses' : null,
                exclamationCount > 0 ? 'Enthusiastic tone' : null,
                hashtagCount > 0 ? 'Good hashtag usage' : null
            ].filter(Boolean),
            improvements: [
                questionCount === 0 ? 'Add questions to encourage engagement' : null,
                wordCount < 10 ? 'Content might be too short' : null,
                wordCount > 100 ? 'Consider shorter content for better engagement' : null
            ].filter(Boolean)
        };
    }
    
    basicGrammarCheck(content) {
        const commonErrors = [
            { pattern: /\b(there|their|they're)\b/gi, suggestion: 'Check there/their/they\'re usage' },
            { pattern: /\b(your|you're)\b/gi, suggestion: 'Check your/you\'re usage' },
            { pattern: /\b(its|it's)\b/gi, suggestion: 'Check its/it\'s usage' }
        ];
        
        let errors = [];
        commonErrors.forEach(({ pattern, suggestion }) => {
            if (pattern.test(content)) {
                errors.push({
                    type: 'grammar',
                    message: suggestion,
                    suggestions: [suggestion]
                });
            }
        });
        
        return {
            grammar_score: Math.max(70, 100 - (errors.length * 10)),
            spelling_errors: 0,
            grammar_errors: errors.length,
            punctuation_errors: 0,
            errors,
            suggestions: errors.map(e => e.message)
        };
    }
    
    basicSentimentAnalysis(content) {
        const positiveWords = ['great', 'amazing', 'awesome', 'fantastic', 'wonderful', 'love', 'excited', 'happy'];
        const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'angry', 'sad', 'disappointed', 'frustrated'];
        
        const lowerContent = content.toLowerCase();
        const positiveCount = positiveWords.filter(word => lowerContent.includes(word)).length;
        const negativeCount = negativeWords.filter(word => lowerContent.includes(word)).length;
        
        let sentiment = 'neutral';
        let score = 0;
        
        if (positiveCount > negativeCount) {
            sentiment = 'positive';
            score = 0.5 + (positiveCount * 0.1);
        } else if (negativeCount > positiveCount) {
            sentiment = 'negative';
            score = -0.5 - (negativeCount * 0.1);
        }
        
        score = Math.max(-1, Math.min(1, score));
        
        return {
            sentiment,
            score,
            confidence: 60,
            indicators: [
                ...positiveWords.filter(word => lowerContent.includes(word)),
                ...negativeWords.filter(word => lowerContent.includes(word))
            ],
            emotional_tone: {},
            context_assessment: 'Basic sentiment analysis completed'
        };
    }
    
    basicSEOAnalysis(content) {
        const wordCount = content.split(/\s+/).length;
        const hashtagCount = (content.match(/#/g) || []).length;
        const urlCount = (content.match(/https?:\/\//g) || []).length;
        
        let score = 50;
        
        // Good hashtag usage
        if (hashtagCount >= 1 && hashtagCount <= 3) score += 20;
        
        // Optimal length
        if (wordCount >= 10 && wordCount <= 50) score += 15;
        
        // Has links
        if (urlCount > 0) score += 10;
        
        return {
            seo_score: Math.min(100, score),
            keyword_analysis: {
                main_keywords: [],
                density: 0
            },
            meta_suggestions: [],
            header_recommendations: [],
            linking_opportunities: [],
            readability_score: 70,
            mobile_suggestions: []
        };
    }
    
    generateSummary(readability, tone, engagement, grammar, sentiment, seo) {
        const scores = [
            readability.score || 0,
            engagement.engagement_score || 0,
            grammar.grammar_score || 0,
            seo.seo_score || 0
        ];
        
        const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
        
        let summary = '';
        if (avgScore >= 80) {
            summary = 'Excellent content! Your writing shows strong engagement potential and high quality.';
        } else if (avgScore >= 60) {
            summary = 'Good content with room for improvement. Focus on the suggested areas to boost engagement.';
        } else if (avgScore >= 40) {
            summary = 'Content needs improvement. Consider the priority suggestions to enhance quality.';
        } else {
            summary = 'Content requires significant improvement. Focus on grammar, readability, and engagement factors.';
        }
        
        return summary;
    }
    
    getPriorityImprovements(readability, tone, engagement, grammar, sentiment, seo) {
        const improvements = [];
        
        if ((grammar.grammar_score || 100) < 80) {
            improvements.push('Fix grammar and spelling errors');
        }
        
        if ((readability.score || 0) < 60) {
            improvements.push('Improve readability by shortening sentences');
        }
        
        if ((engagement.engagement_score || 0) < 60) {
            improvements.push('Add questions or calls-to-action to boost engagement');
        }
        
        if ((seo.seo_score || 0) < 60) {
            improvements.push('Optimize for search with better hashtags');
        }
        
        return improvements.slice(0, 3);
    }
    
    basicContentIdeas(userProfile, count = 5) {
        const ideas = [
            {
                title: "Share your daily routine",
                format: "post",
                engagement_potential: 75,
                key_points: ["Morning habits", "Work routine", "Evening wind-down"],
                hashtags: ["#dailyroutine", "#productivity", "#lifestyle"]
            },
            {
                title: "Ask your audience a question",
                format: "question",
                engagement_potential: 85,
                key_points: ["Thought-provoking question", "Personal context", "Encourage responses"],
                hashtags: ["#question", "#community", "#discussion"]
            },
            {
                title: "Share a lesson learned",
                format: "story",
                engagement_potential: 80,
                key_points: ["Personal experience", "What you learned", "Advice for others"],
                hashtags: ["#lessonslearned", "#growth", "#wisdom"]
            },
            {
                title: "Behind-the-scenes content",
                format: "post",
                engagement_potential: 70,
                key_points: ["Work process", "Tools used", "Challenges faced"],
                hashtags: ["#behindthescenes", "#process", "#transparency"]
            },
            {
                title: "Share a helpful tip",
                format: "tip",
                engagement_potential: 90,
                key_points: ["Actionable advice", "Clear explanation", "Expected results"],
                hashtags: ["#tip", "#advice", "#helpful"]
            }
        ];
        
        return ideas.slice(0, count);
    }
    
    basicContentImprovement(originalContent, improvementType) {
        const improvements = {
            engagement: {
                improved_content: originalContent + "\n\nWhat do you think? Share your thoughts below! 👇",
                explanation: "Added a call-to-action to encourage engagement",
                expected_impact: "15-25% increase in comments and interactions"
            },
            clarity: {
                improved_content: originalContent.replace(/\b(ur|u|r)\b/g, 'your').replace(/\b(2|too|to)\b/g, 'to'),
                explanation: "Fixed common abbreviations and unclear language",
                expected_impact: "Improved readability and professionalism"
            },
            conciseness: {
                improved_content: originalContent.split('.').slice(0, 2).join('.') + '.',
                explanation: "Removed extra sentences to focus on key message",
                expected_impact: "Better engagement on mobile devices"
            }
        };
        
        return improvements[improvementType] || improvements.engagement;
    }
}

module.exports = new AIService();