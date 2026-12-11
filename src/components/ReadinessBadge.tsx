import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  HelpCircle,
  Info,
  MessageCircleQuestion,
  OctagonAlert,
  ShieldAlert,
} from 'lucide-react';
import type { ProjectAnalysis, ReadinessResult } from '../types';
import { isRequirementInConfirmedScope } from '../utils/classification';

interface ReadinessBadgeProps {
  readiness: ReadinessResult;
  analysis: ProjectAnalysis;
}

export const ReadinessBadge: React.FC<ReadinessBadgeProps> = ({
  readiness,
  analysis,
}) => {
  const [showFormula, setShowFormula] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const confirmedCount = analysis.requirements.filter(
    isRequirementInConfirmedScope
  ).length;
  const unclearCount = analysis.requirements.filter(
    (r) => r.classification === 'UNCLEAR' && r.reviewStatus === 'OPEN'
  ).length;
  const openMissingCount = analysis.missingDecisions.filter(
    (d) => !d.resolved
  ).length;
  const resolvedMissingCount = analysis.missingDecisions.filter(
    (d) => d.resolved
  ).length;
  const activeUnsupportedCount = analysis.requirements.filter(
    (r) =>
      r.unsupportedInterpretation &&
      r.reviewStatus !== 'REJECTED' &&
      r.reviewStatus !== 'DEFERRED' &&
      !r.humanApproved
  ).length;
  const openQuestionsCount = analysis.clarificationQuestions.filter(
    (q) => q.status === 'OPEN'
  ).length;
  const answeredQuestionsCount = analysis.clarificationQuestions.filter(
    (q) => q.status !== 'OPEN'
  ).length;

  const totalReqs = Math.max(1, analysis.requirements.length);
  const totalDecisions = Math.max(1, analysis.missingDecisions.length);
  const totalQuestions = Math.max(1, analysis.clarificationQuestions.length);

  const confirmedPct = Math.round((confirmedCount / totalReqs) * 100);
  const decisionsPct =
    analysis.missingDecisions.length > 0
      ? Math.round((resolvedMissingCount / totalDecisions) * 100)
      : 100;
  const questionsPct =
    analysis.clarificationQuestions.length > 0
      ? Math.round((answeredQuestionsCount / totalQuestions) * 100)
      : 100;

  const styles =
    readiness.verdict === 'READY_FOR_ESTIMATION'
      ? {
          bannerBg: 'bg-[#E8F3EC]',
          badge: 'bg-[#2D6A4F] text-white border-[#111111]',
          icon: <CheckCircle2 className="w-6 h-6 text-[#2D6A4F]" />,
          label: 'READY FOR ESTIMATION',
        }
      : readiness.verdict === 'NEEDS_CLARIFICATION'
        ? {
            bannerBg: 'bg-[#FBF0CF]',
            badge: 'bg-[#E5A91A] text-[#111111] border-[#111111]',
            icon: <AlertTriangle className="w-6 h-6 text-[#B57308]" />,
            label: 'NEEDS CLARIFICATION',
          }
        : {
            bannerBg: 'bg-[#FCECE9]',
            badge: 'bg-[#B83A2D] text-white border-[#111111]',
            icon: <OctagonAlert className="w-6 h-6 text-[#B83A2D]" />,
            label: 'BLOCKED',
          };

  return (
    <section
      className="editorial-card bg-white overflow-hidden"
      aria-label="Project readiness dashboard"
    >
      {/* Top Status Banner */}
      <div
        className={`p-5 sm:p-6 border-b-[1.5px] border-[#111111] ${styles.bannerBg}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-[4px] bg-white border border-[#111111] shrink-0">
              {styles.icon}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5C574E]">
                  Project Readiness Dashboard
                </span>
                <span
                  className={`inline-flex items-center px-3 py-0.5 rounded-[3px] border font-mono text-xs font-bold tracking-wide ${styles.badge}`}
                >
                  {styles.label}
                </span>
              </div>
              <p className="text-sm sm:text-base font-semibold text-[#111111] leading-snug">
                {readiness.reason}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowFormula((p) => !p)}
            className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer self-start lg:self-center shrink-0"
          >
            <Info className="w-3.5 h-3.5" />
            <span>How readiness is calculated</span>
            {showFormula ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {showFormula && (
          <div className="mt-4 p-4 rounded-[4px] bg-white border border-[#111111] text-xs text-[#2B2925] space-y-1.5">
            <div className="font-mono font-bold uppercase text-[#111111]">
              Deterministic Rule Engine (Zero Subjective AI Scoring)
            </div>
            <ul className="space-y-1 list-disc pl-4">
              <li>
                <strong>BLOCKED:</strong> Triggered if zero confirmed/approved
                requirements exist, OR any unresolved unsupported assumption
                remains active, OR any <code>BLOCKER</code> decision/question is
                open.
              </li>
              <li>
                <strong>NEEDS CLARIFICATION:</strong> Triggered when no blockers
                remain, but open <code>UNCLEAR</code> requirements or{' '}
                <code>HIGH</code>/<code>MEDIUM</code> decisions/questions are
                unresolved.
              </li>
              <li>
                <strong>READY FOR ESTIMATION:</strong> Triggered only when a
                verified baseline exists and all blocker/high-priority gaps are
                resolved or reviewed.
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Metrics & Visual Breakdown Grid */}
      <div className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-[4px] bg-[#E8F3EC]/65 border border-[#2D6A4F]/30">
            <div className="font-mono text-[10px] font-bold uppercase text-[#2D6A4F]">
              Confirmed Scope
            </div>
            <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
              {confirmedCount}
            </div>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#FBF0CF]/70 border border-[#B57308]/35">
            <div className="font-mono text-[10px] font-bold uppercase text-[#B57308]">
              Unclear Open
            </div>
            <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
              {unclearCount}
            </div>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#EFECE4] border border-[#DCD4C4]">
            <div className="font-mono text-[10px] font-bold uppercase text-[#5C574E]">
              Missing Open
            </div>
            <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
              {openMissingCount}
            </div>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#FCECE9]/75 border border-[#B83A2D]/35">
            <div className="font-mono text-[10px] font-bold uppercase text-[#B83A2D]">
              Unsupported
            </div>
            <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
              {activeUnsupportedCount}
            </div>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#FCECE9]/45 border border-[#B83A2D]/25">
            <div className="font-mono text-[10px] font-bold uppercase text-[#B83A2D]">
              Blockers
            </div>
            <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
              {readiness.unresolvedBlockers.length}
            </div>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4]">
            <div className="font-mono text-[10px] font-bold uppercase text-[#111111]">
              Open Questions
            </div>
            <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
              {openQuestionsCount}
            </div>
          </div>
        </div>

        {/* Animated Progress Breakdown Bars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {[
            {
              label: 'Scope Verification Coverage',
              detail: `${confirmedCount} of ${analysis.requirements.length} items verified or approved`,
              pct: confirmedPct,
              color: 'bg-[#2D6A4F]',
              icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F]" />,
            },
            {
              label: 'Missing Decisions Resolved',
              detail: `${resolvedMissingCount} of ${analysis.missingDecisions.length} decisions resolved`,
              pct: decisionsPct,
              color: 'bg-[#E5A91A]',
              icon: <HelpCircle className="w-3.5 h-3.5 text-[#B57308]" />,
            },
            {
              label: 'Client Questions Addressed',
              detail: `${answeredQuestionsCount} of ${analysis.clarificationQuestions.length} answered or deferred`,
              pct: questionsPct,
              color: 'bg-[#111111]',
              icon: <MessageCircleQuestion className="w-3.5 h-3.5 text-[#111111]" />,
            },
          ].map((bar) => (
            <div
              key={bar.label}
              className="p-3.5 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#111111]">
                  {bar.icon}
                  {bar.label}
                </span>
                <span className="font-mono font-bold text-[#111111] tabular-nums">
                  {bar.pct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-[2px] bg-[#EFECE4] overflow-hidden">
                <motion.div
                  className={`h-full ${bar.color}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${bar.pct}%` }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.45,
                    ease: 'easeOut',
                  }}
                />
              </div>
              <div className="font-mono text-[11px] text-[#5C574E]">
                {bar.detail}
              </div>
            </div>
          ))}
        </div>

        {/* Unresolved Blockers */}
        {readiness.unresolvedBlockers.length > 0 && (
          <div className="p-4 rounded-[4px] bg-[#FCECE9]/65 border border-[#B83A2D] space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#B83A2D]">
              <ShieldAlert className="w-4 h-4" />
              Critical Blockers Preventing Estimation (
              {readiness.unresolvedBlockers.length})
            </div>
            <ul className="space-y-1 text-xs sm:text-sm text-[#111111]">
              {readiness.unresolvedBlockers.map((blocker, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#B83A2D] font-bold">•</span>
                  <span>{blocker}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Next Steps & Disclaimer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#DCD4C4] text-xs">
          <div className="flex items-start gap-2 text-[#111111]">
            <Compass className="w-4 h-4 text-[#B57308] shrink-0 mt-0.5" />
            <span>
              <strong className="font-bold">Recommended next step:</strong>{' '}
              {readiness.recommendedAction}
            </span>
          </div>
          <div className="font-mono text-[11px] text-[#5C574E] shrink-0">
            {readiness.disclaimer}
          </div>
        </div>
      </div>
    </section>
  );
};
