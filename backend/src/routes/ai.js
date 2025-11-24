const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController'); // Reuse content controller methods
const { asyncHandler } = require('../middleware/errorHandler');

// AI-powered content analysis
router.post('/analyze-writing', asyncHandler(contentController.analyzeContent));
router.post('/generate-content', asyncHandler(contentController.generateContentIdeas));
router.post('/suggest-improvements', asyncHandler(contentController.improveContent));

module.exports = router;