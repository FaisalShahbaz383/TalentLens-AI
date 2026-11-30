import React, { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import CircularGauge from '../components/CircularGauge';
import ReportDrawer from '../components/ReportDrawer';
import toast from 'react-hot-toast';
import {
  UploadCloud,
  FileText,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Award,
  Layers,
  History,
  TrendingUp,
  X,
  ChevronRight,
  User,
  GraduationCap,
  Copy,
  Clock,
  ArrowUpRight,
} from 'lucide-react';

const CandidateWorkspace = () => {
  const { user } = useAuth();

  // Mode: 'posted' vs 'custom'
  const [matchMode, setMatchMode] = useState('posted'); // 'posted' | 'custom'

  // Jobs state
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customDescription, setCustomDescription] = useState('');

  // File state
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Analysis process state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0); 
  // 0: idle, 1: "Extracting PDF text...", 2: "Computing vector embeddings & AI feedback...", 3: "Finalizing score report..."

  // Current Active Report
  const [currentReport, setCurrentReport] = useState(null);

  // Submission History state
  const [submissions, setSubmissions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Drawer state for inspecting past history reports
  const [drawerReport, setDrawerReport] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Fetch available jobs on mount
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await api.get('/jobs');
        if (res.data.success && res.data.jobs) {
          setJobs(res.data.jobs);
          if (res.data.jobs.length > 0) {
            setSelectedJobId(res.data.jobs[0]._id);
          }
        }
      } catch (err) {
        console.error('Error fetching jobs:', err.message);
      }
    };

    fetchJobs();
    fetchSubmissionHistory();
  }, []);

  const fetchSubmissionHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.get('/analyze/my-submissions');
      if (res.data.success && res.data.submissions) {
        setSubmissions(res.data.submissions);
        // If there are submissions and no current report active, load the most recent one as active
        if (res.data.submissions.length > 0 && !currentReport) {
          const top = res.data.submissions[0];
          setCurrentReport({
            applicationId: top._id,
            jobTitle: top.job ? `${top.job.title} (${top.job.company})` : (top.customJobTitle || 'Custom Role Analysis'),
            resumeFileName: top.resumeFileName,
            finalMatchScore: top.finalMatchScore,
            atsScore: top.atsScore,
            embeddingSimilarity: top.embeddingSimilarity,
            roleFitScore: top.roleFitScore,
            matchedSkills: top.matchedSkills || [],
            missingSkills: top.missingSkills || [],
            sectionFeedback: top.sectionFeedback || {},
            improvementSuggestions: top.improvementSuggestions || [],
            createdAt: top.createdAt,
          });
        }
      }
    } catch (err) {
      console.error('Error loading submissions history:', err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (uploadedFile) => {
    if (!uploadedFile.name.toLowerCase().endsWith('.pdf') && uploadedFile.type !== 'application/pdf') {
      toast.error('Invalid file type. Please upload a PDF resume (.pdf).');
      return;
    }
    if (uploadedFile.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds 5MB limit. Please upload a smaller PDF.');
      return;
    }
    setFile(uploadedFile);
    toast.success(`Selected: ${uploadedFile.name}`);
  };

  const handleRemoveFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Submit and run analysis with multi-step status feedback
  const handleAnalyze = async (e) => {
    e.preventDefault();

    if (!file) {
      toast.error('Please upload your resume PDF first.');
      return;
    }

    if (matchMode === 'posted' && !selectedJobId) {
      toast.error('Please select an open job to match against.');
      return;
    }

    if (matchMode === 'custom' && (!customDescription.trim() || !customTitle.trim())) {
      toast.error('Please enter both target role title and job description text.');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisStep(1); // "Extracting PDF text..."

    // Step progression animation timer
    const stepTimer = setTimeout(() => {
      setAnalysisStep(2); // "Computing vector embeddings & AI feedback..."
    }, 1200);

    const formData = new FormData();
    formData.append('resume', file);

    if (matchMode === 'posted') {
      formData.append('jobId', selectedJobId);
    } else {
      formData.append('customJobTitle', customTitle.trim());
      formData.append('customJobDescription', customDescription.trim());
    }

    try {
      const res = await api.post('/analyze/match', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setAnalysisStep(3); // "Finalizing score report..."

      if (res.data.success && res.data.analysis) {
        setTimeout(() => {
          setCurrentReport(res.data.analysis);
          setIsAnalyzing(false);
          setAnalysisStep(0);
          toast.success('Resume successfully analyzed!');
          fetchSubmissionHistory(); // Refresh history
        }, 600);
      }
    } catch (err) {
      clearTimeout(stepTimer);
      setIsAnalyzing(false);
      setAnalysisStep(0);
      const msg = err.response?.data?.message || 'Error occurred during AI resume analysis.';
      toast.error(msg);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied suggestion to clipboard!');
  };

  const viewPastSubmission = (sub) => {
    setDrawerReport({
      candidateName: sub.candidateName || user?.name,
      candidateEmail: sub.candidateEmail || user?.email,
      jobTitle: sub.job ? `${sub.job.title} (${sub.job.company})` : (sub.customJobTitle || 'Custom Role Analysis'),
      resumeFileName: sub.resumeFileName,
      finalMatchScore: sub.finalMatchScore,
      atsScore: sub.atsScore,
      embeddingSimilarity: sub.embeddingSimilarity,
      roleFitScore: sub.roleFitScore,
      matchedSkills: sub.matchedSkills || [],
      missingSkills: sub.missingSkills || [],
      sectionFeedback: sub.sectionFeedback || {},
      improvementSuggestions: sub.improvementSuggestions || [],
    });
    setIsDrawerOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Page Title & Overview */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Candidate Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Upload your resume and match it against open roles to view your ATS score and skill insights.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-xs text-slate-400 block">Logged in as</span>
            <span className="text-sm font-semibold text-slate-200">{user?.name}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold">
            {user?.name?.charAt(0) || 'C'}
          </div>
        </div>
      </div>

      {/* Main Analyzer & Input Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form: PDF Upload & Job Selection (5 Cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <UploadCloud className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Upload & Target</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">Max 5MB PDF</span>
          </div>

          <form onSubmit={handleAnalyze} className="space-y-5">
            {/* Drag & Drop PDF Dropzone */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Resume PDF File
              </label>

              {!file ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                    isDragging
                      ? 'border-indigo-400 bg-indigo-500/10 scale-[1.01]'
                      : 'border-slate-700 bg-slate-800/40 hover:bg-slate-800/80 hover:border-slate-600'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-200">
                      Drag & drop your resume PDF here
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      or click to browse your local documents
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-slate-800/80 border border-indigo-500/30 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-200 truncate">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        {(file.size / 1024).toFixed(1)} KB • PDF
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Target Role Selector Mode (Posted Job vs Custom JD) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-300">
                  Target Evaluation Method
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-800/60 rounded-xl border border-slate-700/60 mb-3">
                <button
                  type="button"
                  onClick={() => setMatchMode('posted')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition ${
                    matchMode === 'posted'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Match Against Posted Job
                </button>
                <button
                  type="button"
                  onClick={() => setMatchMode('custom')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition ${
                    matchMode === 'custom'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Paste Custom Job Description
                </button>
              </div>

              {matchMode === 'posted' ? (
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                    Select Live Posted Job ({jobs.length} open)
                  </label>
                  <select
                    value={selectedJobId}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  >
                    {jobs.map((j) => (
                      <option key={j._id} value={j._id}>
                        {j.title} — {j.company} ({j.location})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Target Role Title
                    </label>
                    <input
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="e.g. Senior Cloud DevOps Engineer"
                      className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Paste Job Requirements / Description
                    </label>
                    <textarea
                      rows={4}
                      value={customDescription}
                      onChange={(e) => setCustomDescription(e.target.value)}
                      placeholder="Paste responsibilities, required tech stack, and qualifications..."
                      className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Multi-step Status Submit Button */}
            <button
              type="submit"
              disabled={isAnalyzing || !file}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>
                    {analysisStep === 1
                      ? 'Extracting PDF text...'
                      : analysisStep === 2
                      ? 'Computing vector embeddings & AI feedback...'
                      : 'Finalizing score report...'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Run Hybrid AI Resume Analysis</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Panel: Detailed AI Report View (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {currentReport ? (
            <div className="space-y-6">
              {/* Report Header Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Analysis Complete
                    </span>
                    <span className="text-xs text-slate-400">
                      {currentReport.resumeFileName || 'resume.pdf'}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white">
                    {currentReport.jobTitle}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Analyzed on {new Date(currentReport.createdAt || Date.now()).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => viewPastSubmission(currentReport)}
                    className="px-3.5 py-2 text-xs font-semibold text-indigo-300 bg-slate-800 hover:bg-slate-700 border border-indigo-500/30 rounded-xl transition flex items-center gap-1.5"
                  >
                    <span>Full Drawer</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 3 Visual Score Gauges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CircularGauge
                  score={currentReport.finalMatchScore}
                  label="Final Match Score"
                  sublabel="OVERALL FIT"
                  size={140}
                />
                <CircularGauge
                  score={currentReport.atsScore}
                  label="ATS Resume Score"
                  sublabel="ATS AUDIT"
                  size={140}
                />
                <CircularGauge
                  score={currentReport.embeddingSimilarity}
                  label="Semantic Embedding"
                  sublabel="SEMANTIC MATCH"
                  size={140}
                />
              </div>

              {/* Skill Gap Matrix */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-indigo-400" />
                    Skill Gap Matrix
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    {currentReport.matchedSkills?.length || 0} matched / {currentReport.missingSkills?.length || 0} gaps
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Matched Skills */}
                  <div>
                    <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider block mb-2">
                      Verified Matching Skills
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {currentReport.matchedSkills && currentReport.matchedSkills.length > 0 ? (
                        currentReport.matchedSkills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 shadow-sm"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400 italic">No direct keyword skills matched.</span>
                      )}
                    </div>
                  </div>

                  {/* Missing Skills */}
                  <div className="pt-3 border-t border-slate-800">
                    <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider block mb-2">
                      Missing or Unsubstantiated Requirements
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {currentReport.missingSkills && currentReport.missingSkills.length > 0 ? (
                        currentReport.missingSkills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-950/40 text-amber-300 border border-amber-500/30 shadow-sm"
                          >
                            <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-400">Zero critical skill gaps detected!</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section-Wise Qualitative Feedback */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  Section-Wise Feedback & ATS Audit
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/60">
                    <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                      <User className="w-3.5 h-3.5" />
                      Executive Summary
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {currentReport.sectionFeedback?.summary || 'Summary is well-positioned for the target role.'}
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/60">
                    <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                      <Briefcase className="w-3.5 h-3.5" />
                      Experience & STAR Metrics
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {currentReport.sectionFeedback?.experience || 'Experience demonstrates core accomplishments.'}
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/60">
                    <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                      <TrendingUp className="w-3.5 h-3.5" />
                      Technical Stack
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {currentReport.sectionFeedback?.skills || 'Skills are clearly identified and formatted.'}
                    </p>
                  </div>

                  <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/60">
                    <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                      <GraduationCap className="w-3.5 h-3.5" />
                      Education & Degree
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {currentReport.sectionFeedback?.education || 'Education credentials verified.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actionable Resume Rewrites */}
              <div className="bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/40 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    Actionable Resume Rewrites (4 Key Recommendations)
                  </h3>
                  <span className="text-[11px] text-slate-400">Click to copy</span>
                </div>

                <div className="space-y-3">
                  {currentReport.improvementSuggestions?.map((suggestion, idx) => (
                    <div
                      key={idx}
                      onClick={() => copyToClipboard(suggestion)}
                      className="p-3.5 bg-slate-900/80 hover:bg-slate-850 border border-slate-800 hover:border-indigo-500/40 rounded-2xl transition cursor-pointer flex items-start justify-between gap-3 group"
                    >
                      <div className="flex items-start gap-3">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <p className="text-xs text-slate-200 leading-relaxed group-hover:text-white">
                          {suggestion}
                        </p>
                      </div>
                      <Copy className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 shrink-0 mt-0.5 transition" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-4">
              <div className="w-16 h-16 rounded-3xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">No Resume Analyzed Yet</h3>
                <p className="text-xs text-slate-400 max-w-sm mt-1">
                  Upload your PDF resume on the left panel and select a target job to generate your full AI match score, ATS report, and skill gap matrix.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Submission History Section */}
      <div className="pt-8 border-t border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Submission History</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {submissions.length} Total Evaluated
          </span>
        </div>

        {submissions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {submissions.map((sub) => {
              const displayTitle = sub.job
                ? `${sub.job.title} (${sub.job.company})`
                : (sub.customJobTitle || 'Custom Role Analysis');

              return (
                <div
                  key={sub._id}
                  onClick={() => viewPastSubmission(sub)}
                  className="p-5 bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-2xl shadow-lg transition cursor-pointer hover:scale-[1.01] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {new Date(sub.createdAt).toLocaleDateString()}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          sub.finalMatchScore >= 85
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : sub.finalMatchScore >= 70
                            ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {sub.finalMatchScore}% Match
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-100 truncate">
                      {displayTitle}
                    </h4>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {sub.resumeFileName || 'resume.pdf'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-slate-800/80">
                    <div className="text-slate-400">
                      ATS Score: <span className="text-slate-200 font-semibold">{sub.atsScore}/100</span>
                    </div>
                    <div className="text-slate-400 text-right">
                      Embedding: <span className="text-slate-200 font-semibold">{sub.embeddingSimilarity}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 bg-slate-900 border border-slate-800 rounded-2xl text-center text-xs text-slate-400">
            No past resume analyses found. Run your first analysis above to build your track record!
          </div>
        )}
      </div>

      {/* Report Drawer for past submissions */}
      <ReportDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        report={drawerReport}
      />
    </div>
  );
};

export default CandidateWorkspace;
