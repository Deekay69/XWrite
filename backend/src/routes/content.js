const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController');
const { verifyContentOwnership } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// Content routes
router.get('/', asyncHandler(contentController.getContent));
router.post('/', asyncHandler(contentController.createContent));
router.get('/ideas', asyncHandler(contentController.generateContentIdeas));
router.post('/analyze', asyncHandler(contentController.analyzeContent));
router.post('/improve', asyncHandler(contentController.improveContent));
router.get('/performance', asyncHandler(contentController.getContentPerformance));

// Content ID specific routes
router.get('/:id', verifyContentOwnership, asyncHandler(contentController.getContentById));
router.put('/:id', verifyContentOwnership, asyncHandler(contentController.updateContent));
router.delete('/:id', verifyContentOwnership, asyncHandler(contentController.deleteContent));

module.exports = router;