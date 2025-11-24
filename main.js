// XWrite Pro - Main JavaScript File
// Interactive functionality for the SaaS application

// Global variables
let currentSection = 'writing';
let writingEditor = null;
let charts = {};

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Main initialization function
function initializeApp() {
    // Initialize based on current page
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    switch(currentPage) {
        case 'index.html':
        case '':
            initializeLandingPage();
            break;
        case 'dashboard.html':
            initializeDashboard();
            break;
        case 'analytics.html':
            initializeAnalytics();
            break;
    }
    
    // Initialize common features
    initializeScrollAnimations();
    initializeNavigation();
}

// Landing Page Initialization
function initializeLandingPage() {
    // Initialize typewriter effect
    if (document.getElementById('typed-text')) {
        const typed = new Typed('#typed-text', {
            strings: [
                'Write Better<br><span class="gradient-text">Content</span>',
                'Boost Your<br><span class="gradient-text">Engagement</span>',
                'Grow Your<br><span class="gradient-text">Audience</span>'
            ],
            typeSpeed: 60,
            backSpeed: 40,
            backDelay: 2000,
            loop: true,
            showCursor: true,
            cursorChar: '|'
        });
    }
    
    // Initialize particle background
    initializeParticles();
    
    // Initialize counter animations
    initializeCounters();
    
    // Initialize reveal animations
    initializeRevealAnimations();
}

// Dashboard Initialization
function initializeDashboard() {
    // Initialize writing editor
    initializeWritingEditor();
    
    // Initialize navigation
    initializeDashboardNavigation();
    
    // Initialize floating action button
    initializeFloatingAction();
    
    // Initialize real-time analysis
    initializeRealTimeAnalysis();
    
    // Initialize charts if on analytics section
    if (document.getElementById('engagement-chart')) {
        initializeDashboardCharts();
    }
}

// Analytics Page Initialization
function initializeAnalytics() {
    // Initialize filter tabs
    initializeFilterTabs();
    
    // Initialize charts
    initializeAnalyticsCharts();
    
    // Initialize export functionality
    initializeExportFunctionality();
}

// Particle Background System
function initializeParticles() {
    const container = document.getElementById('particles-container');
    if (!container) return;
    
    // Create p5.js sketch for particles
    const sketch = (p) => {
        let particles = [];
        
        p.setup = () => {
            const canvas = p.createCanvas(container.offsetWidth, container.offsetHeight);
            canvas.parent(container);
            
            // Create particles
            for (let i = 0; i < 50; i++) {
                particles.push({
                    x: p.random(p.width),
                    y: p.random(p.height),
                    vx: p.random(-0.5, 0.5),
                    vy: p.random(-0.5, 0.5),
                    size: p.random(2, 6),
                    opacity: p.random(0.1, 0.3)
                });
            }
        };
        
        p.draw = () => {
            p.clear();
            
            // Update and draw particles
            particles.forEach(particle => {
                // Update position
                particle.x += particle.vx;
                particle.y += particle.vy;
                
                // Wrap around edges
                if (particle.x < 0) particle.x = p.width;
                if (particle.x > p.width) particle.x = 0;
                if (particle.y < 0) particle.y = p.height;
                if (particle.y > p.height) particle.y = 0;
                
                // Draw particle
                p.fill(255, 107, 107, particle.opacity * 255);
                p.noStroke();
                p.circle(particle.x, particle.y, particle.size);
            });
        };
        
        p.windowResized = () => {
            p.resizeCanvas(container.offsetWidth, container.offsetHeight);
        };
    };
    
    new p5(sketch);
}

// Counter Animation
function initializeCounters() {
    const counters = document.querySelectorAll('.stats-counter');
    
    counters.forEach(counter => {
        const target = parseInt(counter.getAttribute('data-target'));
        const duration = 2000;
        const increment = target / (duration / 16);
        let current = 0;
        
        const updateCounter = () => {
            current += increment;
            if (current < target) {
                counter.textContent = Math.floor(current).toLocaleString();
                requestAnimationFrame(updateCounter);
            } else {
                counter.textContent = target.toLocaleString();
            }
        };
        
        // Start animation when element is visible
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    updateCounter();
                    observer.unobserve(entry.target);
                }
            });
        });
        
        observer.observe(counter);
    });
}

// Reveal Animations
function initializeRevealAnimations() {
    const revealElements = document.querySelectorAll('.reveal-text');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    revealElements.forEach(element => {
        observer.observe(element);
    });
}

// Scroll Animations
function initializeScrollAnimations() {
    // Smooth scroll for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Navigation
function initializeNavigation() {
    // Mobile menu toggle
    const mobileMenuButton = document.querySelector('.md\\:hidden button');
    if (mobileMenuButton) {
        mobileMenuButton.addEventListener('click', function() {
            // Add mobile menu functionality here
            console.log('Mobile menu clicked');
        });
    }
}

// Dashboard Navigation
function initializeDashboardNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const sectionName = this.getAttribute('data-section');
            switchSection(sectionName);
        });
    });
}

// Switch Dashboard Section
function switchSection(sectionName) {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');
    
    // Update navigation
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-section') === sectionName) {
            item.classList.add('active');
        }
    });
    
    // Update sections
    sections.forEach(section => {
        section.classList.add('hidden');
        if (section.id === sectionName + '-section') {
            section.classList.remove('hidden');
        }
    });
    
    currentSection = sectionName;
    
    // Initialize section-specific features
    if (sectionName === 'analytics') {
        initializeDashboardCharts();
    }
}

// Writing Editor
function initializeWritingEditor() {
    const editor = document.getElementById('writing-editor');
    if (!editor) return;
    
    writingEditor = editor;
    
    // Add event listeners for real-time analysis
    editor.addEventListener('input', function() {
        updateWritingAnalysis();
        updateMetrics();
    });
    
    editor.addEventListener('keyup', function() {
        updateWritingAnalysis();
        updateMetrics();
    });
}

// Real-time Writing Analysis
function updateWritingAnalysis() {
    const text = writingEditor.value;
    const suggestionsContainer = document.getElementById('suggestions-container');
    
    if (!suggestionsContainer) return;
    
    // Clear existing suggestions
    suggestionsContainer.innerHTML = '';
    
    if (text.length === 0) {
        suggestionsContainer.innerHTML = `
            <div class="suggestion-item">
                <div class="font-medium text-gray-900">Start writing to see analysis</div>
                <div class="text-sm text-gray-600">Our AI will provide real-time feedback as you type</div>
            </div>
        `;
        return;
    }
    
    // Generate mock suggestions based on text length and content
    const suggestions = generateWritingSuggestions(text);
    
    suggestions.forEach(suggestion => {
        const suggestionElement = document.createElement('div');
        suggestionElement.className = 'suggestion-item';
        suggestionElement.innerHTML = `
            <div class="font-medium text-gray-900">${suggestion.title}</div>
            <div class="text-sm text-gray-600">${suggestion.description}</div>
        `;
        suggestionsContainer.appendChild(suggestionElement);
    });
}

// Generate Writing Suggestions
function generateWritingSuggestions(text) {
    const suggestions = [];
    const wordCount = text.split(' ').length;
    const charCount = text.length;
    
    // Engagement suggestions
    if (charCount < 100) {
        suggestions.push({
            title: 'Consider expanding your content',
            description: 'Longer posts tend to get more engagement. Try adding more detail or context.'
        });
    }
    
    if (charCount > 280) {
        suggestions.push({
            title: 'Great length for a thread',
            description: 'This content might work better as a multi-part thread.'
        });
    }
    
    // Hook analysis
    const firstSentence = text.split('.')[0];
    if (firstSentence && firstSentence.length < 50) {
        suggestions.push({
            title: 'Strong opening hook',
            description: 'Your first sentence is concise and attention-grabbing. Good job!'
        });
    }
    
    // Tone analysis
    if (text.includes('!')) {
        suggestions.push({
            title: 'Enthusiastic tone detected',
            description: 'Your excitement is contagious. This positive energy engages readers well.'
        });
    }
    
    // Question detection
    if (text.includes('?')) {
        suggestions.push({
            title: 'Great use of questions',
            description: 'Asking questions encourages audience interaction and boosts engagement.'
        });
    }
    
    // Hashtag suggestions
    if (!text.includes('#')) {
        suggestions.push({
            title: 'Add relevant hashtags',
            description: 'Hashtags help your content reach a wider audience interested in your topic.'
        });
    }
    
    return suggestions;
}

// Update Writing Metrics
function updateMetrics() {
    const text = writingEditor.value;
    const charCount = text.length;
    const wordCount = text.split(' ').filter(word => word.length > 0).length;
    
    // Update character count
    const charCountElement = document.getElementById('char-count');
    if (charCountElement) {
        charCountElement.textContent = charCount;
    }
    
    // Calculate readability score (simplified)
    const readabilityScore = Math.max(0, Math.min(100, 100 - (wordCount / 10)));
    const readabilityElement = document.getElementById('readability-score');
    if (readabilityElement) {
        readabilityElement.textContent = Math.round(readabilityScore);
    }
    
    // Calculate engagement score
    const engagementScore = calculateEngagementScore(text);
    const engagementElement = document.getElementById('engagement-score');
    const engagementFill = document.getElementById('engagement-fill');
    const engagementLabel = document.getElementById('engagement-label');
    
    if (engagementElement) {
        engagementElement.textContent = engagementScore + '%';
    }
    
    if (engagementFill) {
        engagementFill.style.width = engagementScore + '%';
    }
    
    if (engagementLabel) {
        if (engagementScore >= 80) {
            engagementLabel.textContent = 'Excellent';
        } else if (engagementScore >= 60) {
            engagementLabel.textContent = 'Good';
        } else if (engagementScore >= 40) {
            engagementLabel.textContent = 'Fair';
        } else {
            engagementLabel.textContent = 'Needs Improvement';
        }
    }
    
    // Update tone analysis
    const toneElement = document.getElementById('tone-analysis');
    if (toneElement) {
        const tone = analyzeTone(text);
        toneElement.textContent = tone;
    }
}

// Calculate Engagement Score
function calculateEngagementScore(text) {
    if (text.length === 0) return 0;
    
    let score = 50; // Base score
    
    // Length factors
    if (text.length > 100 && text.length < 200) score += 15;
    if (text.length >= 200 && text.length < 280) score += 20;
    if (text.length >= 280) score += 25;
    
    // Question marks
    const questionCount = (text.match(/\?/g) || []).length;
    score += questionCount * 5;
    
    // Exclamation marks
    const exclamationCount = (text.match(/!/g) || []).length;
    score += exclamationCount * 3;
    
    // Hashtags
    const hashtagCount = (text.match(/#/g) || []).length;
    score += hashtagCount * 2;
    
    // Numbers (data-driven content)
    const numberCount = (text.match(/\d/g) || []).length;
    score += numberCount * 1;
    
    // Cap at 100
    return Math.min(100, Math.max(0, score));
}

// Analyze Tone
function analyzeTone(text) {
    if (text.length === 0) return '-';
    
    const positiveWords = ['great', 'amazing', 'awesome', 'fantastic', 'wonderful', 'excited', 'happy', 'love'];
    const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'angry', 'sad', 'disappointed'];
    const questionWords = ['what', 'how', 'why', 'when', 'where', 'who'];
    
    const lowerText = text.toLowerCase();
    
    let positiveCount = 0;
    let negativeCount = 0;
    let questionCount = 0;
    
    positiveWords.forEach(word => {
        if (lowerText.includes(word)) positiveCount++;
    });
    
    negativeWords.forEach(word => {
        if (lowerText.includes(word)) negativeCount++;
    });
    
    questionWords.forEach(word => {
        if (lowerText.includes(word)) questionCount++;
    });
    
    if (questionCount > 0) return 'Inquisitive';
    if (positiveCount > negativeCount) return 'Positive';
    if (negativeCount > positiveCount) return 'Critical';
    if (text.includes('!')) return 'Enthusiastic';
    
    return 'Neutral';
}

// Floating Action Button
function initializeFloatingAction() {
    const floatingBtn = document.getElementById('floating-action');
    if (!floatingBtn) return;
    
    floatingBtn.addEventListener('click', function() {
        // Scroll to writing editor
        const editor = document.getElementById('writing-editor');
        if (editor) {
            editor.scrollIntoView({ behavior: 'smooth' });
            editor.focus();
        }
    });
}

// Dashboard Charts
function initializeDashboardCharts() {
    // Engagement Chart
    const engagementChart = echarts.init(document.getElementById('engagement-chart'));
    if (engagementChart) {
        const engagementOption = {
            tooltip: {
                trigger: 'axis'
            },
            xAxis: {
                type: 'category',
                data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
            },
            yAxis: {
                type: 'value'
            },
            series: [{
                name: 'Engagement',
                type: 'line',
                data: [120, 132, 101, 134, 90, 230, 210],
                smooth: true,
                lineStyle: {
                    color: '#ff6b6b'
                },
                areaStyle: {
                    color: {
                        type: 'linear',
                        x: 0,
                        y: 0,
                        x2: 0,
                        y2: 1,
                        colorStops: [{
                            offset: 0, color: 'rgba(255, 107, 107, 0.3)'
                        }, {
                            offset: 1, color: 'rgba(255, 107, 107, 0.1)'
                        }]
                    }
                }
            }]
        };
        engagementChart.setOption(engagementOption);
        charts.engagement = engagementChart;
    }
    
    // Content Chart
    const contentChart = echarts.init(document.getElementById('content-chart'));
    if (contentChart) {
        const contentOption = {
            tooltip: {
                trigger: 'item'
            },
            series: [{
                name: 'Content Type',
                type: 'pie',
                radius: ['40%', '70%'],
                data: [
                    { value: 35, name: 'Tips & Advice' },
                    { value: 25, name: 'Personal Stories' },
                    { value: 20, name: 'Industry News' },
                    { value: 20, name: 'Behind Scenes' }
                ],
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowOffsetX: 0,
                        shadowColor: 'rgba(0, 0, 0, 0.5)'
                    }
                },
                color: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4']
            }]
        };
        contentChart.setOption(contentOption);
        charts.content = contentChart;
    }
}

// Analytics Charts
function initializeAnalyticsCharts() {
    // Engagement Trends Chart
    const engagementTrendsChart = echarts.init(document.getElementById('engagement-trends-chart'));
    if (engagementTrendsChart) {
        const option = {
            tooltip: {
                trigger: 'axis'
            },
            legend: {
                data: ['Likes', 'Retweets', 'Replies']
            },
            xAxis: {
                type: 'category',
                data: ['Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5', 'Jan 6', 'Jan 7']
            },
            yAxis: {
                type: 'value'
            },
            series: [
                {
                    name: 'Likes',
                    type: 'line',
                    data: [120, 132, 101, 134, 90, 230, 210],
                    smooth: true,
                    lineStyle: { color: '#3b82f6' }
                },
                {
                    name: 'Retweets',
                    type: 'line',
                    data: [80, 95, 75, 98, 65, 180, 165],
                    smooth: true,
                    lineStyle: { color: '#10b981' }
                },
                {
                    name: 'Replies',
                    type: 'line',
                    data: [45, 52, 38, 58, 32, 95, 88],
                    smooth: true,
                    lineStyle: { color: '#8b5cf6' }
                }
            ]
        };
        engagementTrendsChart.setOption(option);
        charts.engagementTrends = engagementTrendsChart;
    }
    
    // Content Performance Chart
    const contentPerformanceChart = echarts.init(document.getElementById('content-performance-chart'));
    if (contentPerformanceChart) {
        const option = {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                }
            },
            xAxis: {
                type: 'category',
                data: ['Tips', 'Stories', 'News', 'Behind Scenes', 'Personal']
            },
            yAxis: {
                type: 'value'
            },
            series: [{
                name: 'Engagement Rate',
                type: 'bar',
                data: [95, 87, 72, 89, 78],
                itemStyle: {
                    color: function(params) {
                        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57'];
                        return colors[params.dataIndex];
                    }
                }
            }]
        };
        contentPerformanceChart.setOption(option);
        charts.contentPerformance = contentPerformanceChart;
    }
    
    // Audience Chart
    const audienceChart = echarts.init(document.getElementById('audience-chart'));
    if (audienceChart) {
        const option = {
            tooltip: {
                trigger: 'item'
            },
            series: [{
                name: 'Audience',
                type: 'pie',
                radius: '70%',
                data: [
                    { value: 35, name: 'Tech Professionals' },
                    { value: 25, name: 'Content Creators' },
                    { value: 20, name: 'Entrepreneurs' },
                    { value: 20, name: 'Students' }
                ],
                color: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4']
            }]
        };
        audienceChart.setOption(option);
        charts.audience = audienceChart;
    }
}

// Filter Tabs
function initializeFilterTabs() {
    const filterTabs = document.querySelectorAll('.filter-tab');
    
    filterTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // Remove active class from all tabs
            filterTabs.forEach(t => t.classList.remove('active'));
            
            // Add active class to clicked tab
            this.classList.add('active');
            
            // Update charts based on selected period
            const period = this.getAttribute('data-period');
            updateChartsForPeriod(period);
        });
    });
}

// Update Charts for Period
function updateChartsForPeriod(period) {
    // This would typically fetch new data based on the period
    // For demo purposes, we'll just update with mock data
    
    if (charts.engagementTrends) {
        // Update engagement trends with new data
        const newData = generateMockDataForPeriod(period);
        charts.engagementTrends.setOption({
            xAxis: {
                data: newData.dates
            },
            series: [
                { data: newData.likes },
                { data: newData.retweets },
                { data: newData.replies }
            ]
        });
    }
}

// Generate Mock Data for Period
function generateMockDataForPeriod(period) {
    const data = {
        '7d': {
            dates: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            likes: [120, 132, 101, 134, 90, 230, 210],
            retweets: [80, 95, 75, 98, 65, 180, 165],
            replies: [45, 52, 38, 58, 32, 95, 88]
        },
        '30d': {
            dates: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            likes: [850, 920, 1100, 1050],
            retweets: [580, 650, 780, 720],
            replies: [320, 380, 450, 410]
        },
        '90d': {
            dates: ['Month 1', 'Month 2', 'Month 3'],
            likes: [2800, 3200, 3500],
            retweets: [1900, 2200, 2400],
            replies: [1100, 1300, 1400]
        },
        '1y': {
            dates: ['Q1', 'Q2', 'Q3', 'Q4'],
            likes: [8500, 9200, 11000, 10500],
            retweets: [5800, 6500, 7800, 7200],
            replies: [3200, 3800, 4500, 4100]
        }
    };
    
    return data[period] || data['7d'];
}

// Export Functionality
function initializeExportFunctionality() {
    const exportBtn = document.querySelector('.export-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', function() {
            // Simulate export functionality
            const notification = document.createElement('div');
            notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
            notification.textContent = 'Report exported successfully!';
            document.body.appendChild(notification);
            
            // Remove notification after 3 seconds
            setTimeout(() => {
                notification.remove();
            }, 3000);
        });
    }
}

// Real-time Analysis
function initializeRealTimeAnalysis() {
    // This would typically connect to an AI service
    // For demo purposes, we'll use the existing update functions
    
    // Initialize with empty state
    updateWritingAnalysis();
    updateMetrics();
}

// Resize Charts on Window Resize
window.addEventListener('resize', function() {
    Object.values(charts).forEach(chart => {
        if (chart && chart.resize) {
            chart.resize();
        }
    });
});

// Utility Functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Error Handling
window.addEventListener('error', function(e) {
    console.error('Application error:', e.error);
    // Could implement error reporting here
});

// Performance Monitoring
if ('performance' in window) {
    window.addEventListener('load', function() {
        setTimeout(function() {
            const perfData = performance.getEntriesByType('navigation')[0];
            console.log('Page load time:', perfData.loadEventEnd - perfData.loadEventStart, 'ms');
        }, 0);
    });
}

// Service Worker Registration (for PWA capabilities)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        // Uncomment when service worker is implemented
        // navigator.serviceWorker.register('/sw.js');
    });
}

// Export functions for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        calculateEngagementScore,
        analyzeTone,
        generateWritingSuggestions
    };
}