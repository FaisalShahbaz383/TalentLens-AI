const Job = require('../models/Job');
const Application = require('../models/Application');

/**
 * @desc    Get all open jobs (with search support)
 * @route   GET /api/jobs
 * @access  Public
 */
const getJobs = async (req, res) => {
  try {
    const { search } = req.query;
    let query = { status: 'open' };

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query = {
        status: 'open',
        $or: [
          { title: searchRegex },
          { company: searchRegex },
          { location: searchRegex },
          { requiredSkills: searchRegex },
          { description: searchRegex },
        ],
      };
    }

    const jobs = await Job.find(query)
      .populate('recruiter', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    console.error('[GetJobs Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching jobs.',
    });
  }
};

/**
 * @desc    Post a new job
 * @route   POST /api/jobs
 * @access  Private (Recruiter only)
 */
const createJob = async (req, res) => {
  try {
    const { title, company, location, description, requiredSkills } = req.body;

    if (!title || !company || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide job title, company name, and full description.',
      });
    }

    // Process skills input (array or comma-separated string)
    let parsedSkills = [];
    if (Array.isArray(requiredSkills)) {
      parsedSkills = requiredSkills.map((s) => s.trim()).filter(Boolean);
    } else if (typeof requiredSkills === 'string') {
      parsedSkills = requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const job = await Job.create({
      recruiter: req.user._id,
      title: title.trim(),
      company: company.trim(),
      location: location && location.trim() !== '' ? location.trim() : 'Remote',
      description: description.trim(),
      requiredSkills: parsedSkills,
      status: 'open',
    });

    return res.status(201).json({
      success: true,
      message: 'Job posted successfully.',
      job,
    });
  } catch (error) {
    console.error('[CreateJob Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating job posting.',
    });
  }
};

/**
 * @desc    Get recruiter's posted jobs with applicant counts
 * @route   GET /api/jobs/recruiter/my-jobs
 * @access  Private (Recruiter only)
 */
const getRecruiterJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ recruiter: req.user._id }).sort({ createdAt: -1 });

    // Fetch applicant count for each job
    const jobsWithCounts = await Promise.all(
      jobs.map(async (job) => {
        const applicantCount = await Application.countDocuments({ job: job._id });
        const jobObj = job.toObject();
        jobObj.applicantCount = applicantCount;
        return jobObj;
      })
    );

    return res.status(200).json({
      success: true,
      count: jobsWithCounts.length,
      jobs: jobsWithCounts,
    });
  } catch (error) {
    console.error('[GetRecruiterJobs Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching recruiter jobs.',
    });
  }
};

/**
 * @desc    Get all candidate applications for a specific job sorted by finalMatchScore descending
 * @route   GET /api/jobs/:id/candidates
 * @access  Private (Recruiter only)
 */
const getJobCandidates = async (req, res) => {
  try {
    const { id } = req.params;

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found.',
      });
    }

    // Fetch candidate applications sorted by finalMatchScore descending (Ranked #1, #2, #3...)
    const candidates = await Application.find({ job: id })
      .populate('candidate', 'name email role')
      .sort({ finalMatchScore: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      job: {
        _id: job._id,
        title: job.title,
        company: job.company,
        location: job.location,
        requiredSkills: job.requiredSkills,
        description: job.description,
        status: job.status,
      },
      count: candidates.length,
      candidates,
    });
  } catch (error) {
    console.error('[GetJobCandidates Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching job candidates.',
    });
  }
};

/**
 * @desc    Delete a job posting and its associated applications
 * @route   DELETE /api/jobs/:id
 * @access  Private (Recruiter only)
 */
const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      });
    }

    // Verify ownership
    const recruiterId = req.user._id ? req.user._id.toString() : req.user.id.toString();
    if (job.recruiter.toString() !== recruiterId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this job posting.',
      });
    }

    // Cascade delete any associated Application records
    const deletedApps = await Application.deleteMany({ job: id });

    // Delete the job record
    await Job.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Job posting and all associated applications deleted successfully.',
      deletedApplicationsCount: deletedApps.deletedCount,
    });
  } catch (error) {
    console.error('[DeleteJob Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error deleting job posting.',
    });
  }
};

module.exports = {
  getJobs,
  createJob,
  deleteJob,
  getRecruiterJobs,
  getJobCandidates,
};
