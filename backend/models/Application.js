const mongoose = require('mongoose');

const sectionFeedbackSchema = new mongoose.Schema(
  {
    summary: { type: String, default: '' },
    experience: { type: String, default: '' },
    skills: { type: String, default: '' },
    education: { type: String, default: '' },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: false, // Optional for custom job description analyses
    },
    customJobTitle: {
      type: String,
      default: '',
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Candidate ID is required'],
    },
    candidateName: {
      type: String,
      required: [true, 'Candidate name is required'],
      trim: true,
    },
    candidateEmail: {
      type: String,
      required: [true, 'Candidate email is required'],
      trim: true,
      lowercase: true,
    },
    resumeFileName: {
      type: String,
      default: 'resume.pdf',
    },
    resumeText: {
      type: String,
      required: [true, 'Extracted resume text is required'],
    },
    atsScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    embeddingSimilarity: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    roleFitScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    finalMatchScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    sectionFeedback: {
      type: sectionFeedbackSchema,
      default: () => ({}),
    },
    improvementSuggestions: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for leaderboard rankings and candidate lookup
applicationSchema.index({ job: 1, finalMatchScore: -1 });
applicationSchema.index({ candidate: 1, createdAt: -1 });

module.exports = mongoose.model('Application', applicationSchema);
