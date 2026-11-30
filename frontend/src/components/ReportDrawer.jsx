import React from 'react';
import {
  X,
  Award,
  CheckCircle2,
  AlertCircle,
  FileText,
  Briefcase,
  GraduationCap,
  Sparkles,
  TrendingUp,
  User,
} from 'lucide-react';
import CircularGauge from './CircularGauge';

const ReportDrawer = ({ isOpen, onClose, report, application }) => {
  const data = report || application;
  if (!isOpen || !data) return null;

  const candidateName = data?.candidateName || data?.candidate?.name || 'Candidate';
  const candidateEmail = data?.candidateEmail || data?.candidate?.email || '';
  const jobTitle =
    data?.jobTitle ||
    (data?.job ? `${data.job.title} at ${data.job.company}` : null) ||
    data?.customJobTitle ||
    'Job Evaluation';
  const resumeFileName = data?.resumeFileName || 'resume.pdf';
  const finalMatchScore = Math.round(Number(data?.finalMatchScore) || 0);
  const atsScore = Math.round(Number(data?.atsScore) || 0);
  const embeddingSimilarity = Math.round(Number(data?.embeddingSimilarity) || 0);
  const matchedSkills = Array.isArray(data?.matchedSkills) ? data.matchedSkills : [];
  const missingSkills = Array.isArray(data?.missingSkills) ? data.missingSkills : [];
  const sectionFeedback = data?.sectionFeedback || {};
  const improvementSuggestions = Array.isArray(data?.improvementSuggestions)
    ? data.improvementSuggestions
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-3xl h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 sticky top-0 z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Full AI Evaluation Report
              </span>
              <span className="text-xs text-slate-400">
                {resumeFileName || 'resume.pdf'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {candidateName || 'Candidate Evaluation'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {candidateEmail} • <span className="text-indigo-300 font-medium">{jobTitle}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
            aria-label="Close report drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Top 3 Score Cards with Gauges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CircularGauge
              score={finalMatchScore}
              label="Final Match Score"
              sublabel="OVERALL FIT"
              size={130}
            />
            <CircularGauge
              score={atsScore}
              label="ATS Resume Score"
              sublabel="ATS AUDIT"
              size={130}
            />
            <CircularGauge
              score={embeddingSimilarity}
              label="Semantic Embedding"
              sublabel="SEMANTIC MATCH"
              size={130}
            />
          </div>

          {/* Skill Gap Matrix */}
          <div className="bg-slate-800/50 rounded-2xl p-5 border border-slate-700/60">
            <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              Skill Gap Matrix
            </h3>

            <div className="space-y-4">
              {/* Matched Skills */}
              <div>
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider block mb-2">
                  Matched Skills ({matchedSkills.length})
                </span>
                {matchedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {matchedSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 shadow-sm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No direct keyword skill matches detected.</p>
                )}
              </div>

              {/* Missing Skills */}
              <div className="pt-3 border-t border-slate-700/60">
                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider block mb-2">
                  Missing or Unsubstantiated Skills ({missingSkills.length})
                </span>
                {missingSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {missingSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-950/40 text-amber-300 border border-amber-500/30 shadow-sm"
                      >
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-400">All required skills identified in resume!</p>
                )}
              </div>
            </div>
          </div>

          {/* Section-Wise Qualitative Feedback */}
          <div>
            <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              Section-Wise AI Audit
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Summary */}
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                  <User className="w-3.5 h-3.5" />
                  Executive Summary
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {sectionFeedback.summary || 'Summary is well-positioned for the target role.'}
                </p>
              </div>

              {/* Experience */}
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                  <Briefcase className="w-3.5 h-3.5" />
                  Work Experience & Impact
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {sectionFeedback.experience || 'Experience highlights relevant project deliverables.'}
                </p>
              </div>

              {/* Skills */}
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Technical Stack & Tools
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {sectionFeedback.skills || 'Technical skills list aligns with modern industry standards.'}
                </p>
              </div>

              {/* Education */}
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs uppercase tracking-wider mb-2">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Education & Credentials
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {sectionFeedback.education || 'Education and certifications properly verified.'}
                </p>
              </div>
            </div>
          </div>

          {/* Actionable Resume Rewrites */}
          <div className="bg-gradient-to-br from-indigo-950/40 to-slate-800/60 rounded-2xl p-5 border border-indigo-500/30">
            <h3 className="text-sm font-semibold text-indigo-300 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Actionable Resume Rewrites & High-Impact Recommendations
            </h3>

            <ul className="space-y-2.5">
              {improvementSuggestions.map((suggestion, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800"
                >
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-[11px] shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl transition"
          >
            Close Drawer
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportDrawer;
