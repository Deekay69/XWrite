const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { asyncHandler } = require('../middleware/errorHandler');

// Analytics routes
router.get('/overview', asyncHandler(analyticsController.getOverview));
router.get('/performance', asyncHandler(analyticsController.getPerformance));
router.get('/engagement', asyncHandler(analyticsController.getEngagement));
router.get('/writing-patterns', asyncHandler(analyticsController.getWritingPatterns));
router.get('/audience-insights', asyncHandler(analyticsController.getAudienceInsights));
router.get('/competitive-analysis', asyncHandler(analyticsController.getCompetitiveAnalysis));
router.post('/compare-content', asyncHandler(analyticsController.compareContent));
router.get('/export', asyncHandler(analyticsController.exportAnalytics));

module.exports = router;