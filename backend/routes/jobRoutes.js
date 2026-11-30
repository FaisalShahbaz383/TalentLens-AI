const express = require('express');
const router = express.Router();
const {
  getJobs,
  createJob,
  deleteJob,
  getRecruiterJobs,
  getJobCandidates,
} = require('../controllers/jobController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public route to view open jobs
router.get('/', getJobs);

// Recruiter routes
router.post('/', protect, authorize('recruiter'), createJob);
router.delete('/:id', protect, authorize('recruiter'), deleteJob);
router.get('/recruiter/my-jobs', protect, authorize('recruiter'), getRecruiterJobs);
router.get('/:id/candidates', protect, authorize('recruiter'), getJobCandidates);

module.exports = router;
