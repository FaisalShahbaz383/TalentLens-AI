const Job = require('../models/Job');
const Application = require('../models/Application');
const { extractTextFromPDF, analyzeResumeAgainstJob } = require('../services/aiService');

/**
 * @desc    Upload PDF resume, analyze against a posted job or custom JD, and generate AI report
 * @route   POST /api/analyze/match
 * @access  Private (Candidate only)
 */
const matchResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No resume PDF file uploaded. Please upload a valid .pdf file.',
      });
    }

    const { jobId, customJobTitle, customJobDescription } = req.body;

    let targetJob = null;
    let jobDescriptionToAnalyze = '';
    let targetJobTitle = customJobTitle || 'Target Position';

    if (jobId && jobId.trim() !== '') {
      targetJob = await Job.findById(jobId);
      if (!targetJob) {
        return res.status(404).json({
          success: false,
          message: 'The selected job posting could not be found.',
        });
      }
      jobDescriptionToAnalyze = `${targetJob.title} at ${targetJob.company}\nLocation: ${targetJob.location}\nRequired Skills: ${targetJob.requiredSkills.join(', ')}\n\n${targetJob.description}`;
      targetJobTitle = `${targetJob.title} (${targetJob.company})`;
    } else if (customJobDescription && customJobDescription.trim() !== '') {
      jobDescriptionToAnalyze = customJobDescription.trim();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Please either select an existing job posting or provide a custom job description.',
      });
    }

    // Phase 1: PDF Text Extraction
    console.log(`[Analysis] Extracting text from uploaded PDF: ${req.file.originalname} (${req.file.size} bytes)...`);
    const resumeText = await extractTextFromPDF(req.file.buffer);

    // Phase 2: Hybrid AI Pipeline (Embeddings + LLM Analysis)
    console.log('[Analysis] Running hybrid vector & structured LLM analysis...');
    const aiResult = await analyzeResumeAgainstJob(
      resumeText,
      jobDescriptionToAnalyze,
      targetJobTitle
    );

    // Phase 3: Persist Application record if applied to a job, or save custom analysis to candidate history
    let savedApplication = null;
    const applicationPayload = {
      job: targetJob ? targetJob._id : null,
      customJobTitle: targetJob ? '' : (customJobTitle || 'Custom Job Analysis'),
      candidate: req.user._id,
      candidateName: req.user.name,
      candidateEmail: req.user.email,
      resumeFileName: req.file.originalname || 'resume.pdf',
      resumeText,
      atsScore: aiResult.atsScore,
      embeddingSimilarity: aiResult.embeddingSimilarity,
      roleFitScore: aiResult.roleFitScore,
      finalMatchScore: aiResult.finalMatchScore,
      matchedSkills: aiResult.matchedSkills,
      missingSkills: aiResult.missingSkills,
      sectionFeedback: aiResult.sectionFeedback,
      improvementSuggestions: aiResult.improvementSuggestions,
    };

    if (targetJob) {
      // Check if candidate previously applied for this job; if so, update with latest analysis
      const existingApp = await Application.findOne({
        job: targetJob._id,
        candidate: req.user._id,
      });

      if (existingApp) {
        Object.assign(existingApp, applicationPayload);
        savedApplication = await existingApp.save();
      } else {
        savedApplication = await Application.create(applicationPayload);
      }
    } else {
      // Persist custom analysis into history for candidate tracking
      savedApplication = await Application.create(applicationPayload);
    }

    return res.status(200).json({
      success: true,
      message: 'Resume analyzed successfully.',
      analysis: {
        applicationId: savedApplication ? savedApplication._id : null,
        jobId: targetJob ? targetJob._id : null,
        jobTitle: targetJobTitle,
        resumeFileName: req.file.originalname,
        finalMatchScore: aiResult.finalMatchScore,
        atsScore: aiResult.atsScore,
        roleFitScore: aiResult.roleFitScore,
        embeddingSimilarity: aiResult.embeddingSimilarity,
        matchedSkills: aiResult.matchedSkills,
        missingSkills: aiResult.missingSkills,
        sectionFeedback: aiResult.sectionFeedback,
        improvementSuggestions: aiResult.improvementSuggestions,
        isFallback: aiResult.isFallback || false,
        createdAt: savedApplication ? savedApplication.createdAt : new Date(),
      },
    });
  } catch (error) {
    console.error('[MatchResume Error]:', error.message);
    const statusCode = error.message.includes('quota') ? 429 : 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Error processing resume analysis.',
    });
  }
};

/**
 * @desc    Get candidate's past resume analyses and submissions
 * @route   GET /api/analyze/my-submissions
 * @access  Private (Candidate only)
 */
const getMySubmissions = async (req, res) => {
  try {
    const submissions = await Application.find({ candidate: req.user._id })
      .populate('job', 'title company location requiredSkills')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: submissions.length,
      submissions,
    });
  } catch (error) {
    console.error('[GetMySubmissions Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching past submissions.',
    });
  }
};

module.exports = {
  matchResume,
  getMySubmissions,
};
