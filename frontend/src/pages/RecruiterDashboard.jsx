import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ReportDrawer from '../components/ReportDrawer';
import toast from 'react-hot-toast';
import {
  Briefcase,
  Plus,
  Search,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Eye,
  X,
  Trash2,
} from 'lucide-react';

const RecruiterDashboard = () => {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingCandidates, setLoadingCandidates] = useState(false);

  // Post New Job Modal State
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newLocation, setNewLocation] = useState('Remote');
  const [newSkills, setNewSkills] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [postingJob, setPostingJob] = useState(false);

  // Delete Job State
  const [jobToDelete, setJobToDelete] = useState(null);
  const [deletingJob, setDeletingJob] = useState(false);

  // Candidate Report Drawer State
  const [drawerReport, setDrawerReport] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch recruiter's jobs on mount
  useEffect(() => {
    fetchRecruiterJobs();
  }, []);

  const fetchRecruiterJobs = async () => {
    try {
      setLoadingJobs(true);
      const res = await api.get('/jobs/recruiter/my-jobs');
      if (res.data.success && res.data.jobs) {
        setJobs(res.data.jobs);
        if (res.data.jobs.length > 0) {
          // Default to first job if none selected
          const firstJob = res.data.jobs[0];
          setSelectedJob(firstJob);
          fetchCandidatesForJob(firstJob._id);
        }
      }
    } catch (err) {
      console.error('Error fetching recruiter jobs:', err.message);
      toast.error('Failed to load recruiter jobs.');
    } finally {
      setLoadingJobs(false);
    }
  };

  const fetchCandidatesForJob = async (jobId) => {
    try {
      setLoadingCandidates(true);
      const res = await api.get(`/jobs/${jobId}/candidates`);
      if (res.data.success && res.data.candidates) {
        setCandidates(res.data.candidates);
      }
    } catch (err) {
      console.error('Error fetching candidates:', err.message);
      toast.error('Failed to load candidate applications.');
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleSelectJob = (job) => {
    setSelectedJob(job);
    fetchCandidatesForJob(job._id);
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCompany.trim() || !newDescription.trim()) {
      toast.error('Please fill in Title, Company, and Description.');
      return;
    }

    setPostingJob(true);
    try {
      const res = await api.post('/jobs', {
        title: newTitle.trim(),
        company: newCompany.trim(),
        location: newLocation.trim() || 'Remote',
        requiredSkills: newSkills,
        description: newDescription.trim(),
      });

      if (res.data.success) {
        toast.success('Job posted successfully!');
        setIsPostModalOpen(false);
        // Reset form
        setNewTitle('');
        setNewCompany('');
        setNewLocation('Remote');
        setNewSkills('');
        setNewDescription('');
        // Refresh jobs and select new one
        await fetchRecruiterJobs();
      }
    } catch (err) {
      console.error('Error posting job:', err.message);
      toast.error(err.response?.data?.message || 'Failed to post job.');
    } finally {
      setPostingJob(false);
    }
  };

  const confirmDeleteJob = async () => {
    if (!jobToDelete) return;
    setDeletingJob(true);
    try {
      const res = await api.delete(`/jobs/${jobToDelete._id}`);
      if (res.data.success) {
        toast.success('Job posting and associated applications deleted.');
        const remaining = jobs.filter((j) => j._id !== jobToDelete._id);
        setJobs(remaining);
        if (selectedJob?._id === jobToDelete._id) {
          if (remaining.length > 0) {
            setSelectedJob(remaining[0]);
            fetchCandidatesForJob(remaining[0]._id);
          } else {
            setSelectedJob(null);
            setCandidates([]);
          }
        }
        setJobToDelete(null);
      }
    } catch (err) {
      console.error('Error deleting job:', err.message);
      toast.error(err.response?.data?.message || 'Failed to delete job.');
    } finally {
      setDeletingJob(false);
    }
  };

  const openCandidateDrawer = (candidateApp) => {
    setDrawerReport({
      candidateName: candidateApp.candidateName || candidateApp.candidate?.name,
      candidateEmail: candidateApp.candidateEmail || candidateApp.candidate?.email,
      jobTitle: selectedJob ? `${selectedJob.title} (${selectedJob.company})` : 'Role Evaluation',
      resumeFileName: candidateApp.resumeFileName,
      finalMatchScore: candidateApp.finalMatchScore,
      atsScore: candidateApp.atsScore,
      embeddingSimilarity: candidateApp.embeddingSimilarity,
      roleFitScore: candidateApp.roleFitScore,
      matchedSkills: candidateApp.matchedSkills || [],
      missingSkills: candidateApp.missingSkills || [],
      sectionFeedback: candidateApp.sectionFeedback || {},
      improvementSuggestions: candidateApp.improvementSuggestions || [],
    });
    setIsDrawerOpen(true);
  };

  // Filter candidates by search query
  const filteredCandidates = candidates.filter((cand) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = cand.candidateName?.toLowerCase().includes(q);
    const emailMatch = cand.candidateEmail?.toLowerCase().includes(q);
    const skillMatch = cand.matchedSkills?.some((s) => s.toLowerCase().includes(q));
    return nameMatch || emailMatch || skillMatch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Top Header & Post Job Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Recruiter Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Manage your job postings and review ranked candidates.
          </p>
        </div>

        <button
          onClick={() => setIsPostModalOpen(true)}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-indigo-600/30 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Post New Job</span>
        </button>
      </div>

      {/* Main Content Layout: Jobs Sidebar (4 Cols) + Ranked Leaderboard (8 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Job Selector List (4 Cols) */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-400" />
              Active Job Postings ({jobs.length})
            </h2>
          </div>

          {loadingJobs ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Loading postings...</p>
            </div>
          ) : jobs.length > 0 ? (
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {jobs.map((job) => {
                const isSelected = selectedJob?._id === job._id;
                return (
                  <div
                    key={job._id}
                    onClick={() => handleSelectJob(job)}
                    className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-md shadow-indigo-500/10'
                        : 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-bold leading-tight truncate">
                        {job.title}
                      </h4>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-indigo-300">
                          {job.applicantCount || 0}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setJobToDelete(job);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                          title="Delete job posting"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{job.company}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {job.location}
                      </span>
                    </div>

                    {job.requiredSkills && job.requiredSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {job.requiredSkills.slice(0, 3).map((s, i) => (
                          <span
                            key={i}
                            className="text-[10px] px-2 py-0.5 rounded bg-slate-800/80 text-slate-400"
                          >
                            {s}
                          </span>
                        ))}
                        {job.requiredSkills.length > 3 && (
                          <span className="text-[10px] text-slate-500 self-center">
                            +{job.requiredSkills.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              No jobs posted yet. Click "Post New Job" above to create your first pipeline!
            </div>
          )}
        </div>

        {/* Right: Ranked Leaderboard for Selected Job (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          {selectedJob ? (
            <div className="space-y-6">
              {/* Selected Job Overview Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      Live Pipeline Leaderboard
                    </span>
                    <span className="text-xs text-slate-400">
                      {candidates.length} evaluated applicants
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                    {selectedJob.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    {selectedJob.company} • {selectedJob.location}
                  </p>
                </div>

                {/* Search in candidates */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search candidate or skill..."
                    className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>
              </div>

              {/* Ranked Applicant Leaderboard Cards / Table */}
              {loadingCandidates ? (
                <div className="p-16 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col items-center justify-center gap-3">
                  <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-slate-400">Loading ranked applicants...</p>
                </div>
              ) : filteredCandidates.length > 0 ? (
                <div className="space-y-4">
                  {filteredCandidates.map((cand, index) => {
                    const rank = index + 1;
                    const isTopThree = rank <= 3;

                    return (
                      <div
                        key={cand._id}
                        className={`p-5 rounded-3xl border transition shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                          rank === 1
                            ? 'bg-gradient-to-r from-amber-950/20 via-slate-900 to-slate-900 border-amber-500/40 shadow-amber-500/5'
                            : rank === 2
                            ? 'bg-gradient-to-r from-slate-800/40 via-slate-900 to-slate-900 border-slate-600/50'
                            : rank === 3
                            ? 'bg-gradient-to-r from-orange-950/20 via-slate-900 to-slate-900 border-orange-500/30'
                            : 'bg-slate-900 border-slate-800'
                        }`}
                      >
                        {/* Candidate Identity & Rank */}
                        <div className="flex items-start gap-4">
                          {/* Rank Badge */}
                          <div
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center font-extrabold text-sm shrink-0 border ${
                              rank === 1
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-md shadow-amber-500/20'
                                : rank === 2
                                ? 'bg-slate-300/20 text-slate-200 border-slate-300/40'
                                : rank === 3
                                ? 'bg-amber-700/20 text-amber-400 border-amber-700/40'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            #{rank}
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-bold text-white">
                                {cand.candidateName || cand.candidate?.name || 'Anonymous Candidate'}
                              </h3>
                              {rank === 1 && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/30">
                                  Top Match
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400">
                              {cand.candidateEmail || cand.candidate?.email}
                            </p>

                            {/* Skills Pills */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {cand.matchedSkills?.slice(0, 4).map((skill, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/40 text-emerald-300 border border-emerald-500/20"
                                >
                                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                                  {skill}
                                </span>
                              ))}
                              {cand.missingSkills && cand.missingSkills.length > 0 && (
                                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-950/40 text-amber-300 border border-amber-500/20">
                                  <AlertCircle className="w-2.5 h-2.5 text-amber-400" />
                                  {cand.missingSkills.length} missing skills
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Scores & Drawer Button */}
                        <div className="flex items-center gap-6 self-end md:self-center shrink-0">
                          {/* Score Metrics */}
                          <div className="flex items-center gap-4 text-right">
                            <div>
                              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                                ATS Score
                              </span>
                              <span className="text-sm font-bold text-slate-200">
                                {cand.atsScore}
                                <span className="text-xs font-normal text-slate-400">/100</span>
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                                Embedding
                              </span>
                              <span className="text-sm font-bold text-slate-200">
                                {cand.embeddingSimilarity}%
                              </span>
                            </div>

                            <div className="pl-2 border-l border-slate-800">
                              <span className="text-[10px] text-indigo-400 uppercase tracking-wider block font-bold">
                                Final Match
                              </span>
                              <span
                                className={`text-xl font-extrabold ${
                                  cand.finalMatchScore >= 85
                                    ? 'text-emerald-400'
                                    : cand.finalMatchScore >= 70
                                    ? 'text-indigo-400'
                                    : 'text-amber-400'
                                }`}
                              >
                                {cand.finalMatchScore}%
                              </span>
                            </div>
                          </div>

                          {/* View Full AI Report Button */}
                          <button
                            onClick={() => openCandidateDrawer(cand)}
                            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition shadow-md shadow-indigo-600/20 shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Report</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-12 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-200">No applicants found</p>
                  <p className="text-xs text-slate-400">
                    {searchQuery
                      ? 'No applicants match your search criteria.'
                      : 'Candidates who apply or match against this job will be ranked here.'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-16 bg-slate-900 border border-slate-800 rounded-3xl text-center text-xs text-slate-400">
              Select a job posting from the left panel to review its applicant leaderboard.
            </div>
          )}
        </div>
      </div>

      {/* Post New Job Modal */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Post New Job</h3>
                  <p className="text-xs text-slate-400">
                    Create an active opening to begin accepting AI-ranked applicants
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsPostModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePostJob} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Senior Backend Node.js Engineer"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    placeholder="e.g. Acme Tech Innovations"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g. Remote or San Francisco, CA"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Required Skills (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={newSkills}
                    onChange={(e) => setNewSkills(e.target.value)}
                    placeholder="Node.js, MongoDB, TypeScript, Docker"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Job Description & Responsibilities *
                </label>
                <textarea
                  required
                  rows={6}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Detail responsibilities, tech stack, and ideal candidate experience..."
                  className="w-full p-3.5 bg-slate-800 border border-slate-700 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs sm:text-sm font-semibold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingJob}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold rounded-xl transition shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                >
                  {postingJob ? 'Publishing...' : 'Publish Job Opening'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Job Confirmation Modal */}
      {jobToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-slate-100 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-500/10 text-rose-400 rounded-2xl border border-rose-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Job Posting</h3>
                <p className="text-xs text-slate-400">This action cannot be undone</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-white">"{jobToDelete.title}"</span>? All associated candidate applications and rankings for this job will also be permanently removed.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deletingJob}
                onClick={() => setJobToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingJob}
                onClick={confirmDeleteJob}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-rose-600/30 disabled:opacity-50"
              >
                {deletingJob ? 'Deleting...' : 'Delete Job'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Full AI Report Drawer */}
      <ReportDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        report={drawerReport}
      />
    </div>
  );
};

export default RecruiterDashboard;
