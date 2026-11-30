const express = require('express');
const router = express.Router();
const { matchResume, getMySubmissions } = require('../controllers/analysisController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Candidate routes
router.post('/match', protect, authorize('candidate'), upload.single('resume'), matchResume);
router.get('/my-submissions', protect, authorize('candidate'), getMySubmissions);

module.exports = router;
