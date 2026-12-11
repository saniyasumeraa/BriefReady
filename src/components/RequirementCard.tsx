import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  HelpCircle,
  Quote,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  Classification,
  Requirement,
  RequirementCategory,
  ReviewStatus,
  UncertaintyLevel,
} from '../types';
import { formatRequirementForCopy } from '../utils/briefBuilder';
import { CopyButton } from './CopyButton';

interface RequirementCardProps {
  requirement: Requirement;
  onUpdate: (updated: Requirement) => void;
  onReassessSupport?: (req: Requirement) => Promise<void>;
  onCopySuccess?: (label: string) => void;
  onCopyError?: (message: string) => void;
}

const CATEGORY_OPTIONS: RequirementCategory[] = [
  'GOAL',
  'FUNCTIONAL',
  'PAGE',
  'DELIVERABLE',
  'CONSTRAINT',
  'TIMELINE',
  'RESPONSIBILITY',
  'CONTENT',
  'ACCEPTANCE',
  'OTHER',
];

const CLASSIFICATION_OPTIONS: Classification[] = [
  'CONFIRMED',
  'UNCLEAR',
  'MISSING',
];

function getConfidenceBadge(uncertainty: UncertaintyLevel): {
  label: string;
  classes: string;
} {
  switch (uncertainty) {
    case 'LOW':
      return {
        label: 'High Confidence',
        classes: 'bg-[#E8F3EC] text-[#2D6A4F]',
      };
    case 'MEDIUM':
      return {
        label: 'Moderate Confidence',
        classes: 'bg-[#FBF0CF] text-[#B57308]',
      };
    case 'HIGH':
      return {
        label: 'Low Confidence',
        classes: 'bg-[#FCECE9] text-[#B83A2D]',
      };
  }
}

export const RequirementCard: React.FC<RequirementCardProps> = ({
  requirement,
  onUpdate,
  onReassessSupport,
  onCopySuccess,
  onCopyError,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isReassessing, setIsReassessing] = useState(false);

  const [draftTitle, setDraftTitle] = useState(requirement.title);
  const [draftDescription, setDraftDescription] = useState(
    requirement.description
  );
  const [draftQuote, setDraftQuote] = useState(requirement.sourceQuote);
  const [draftCategory, setDraftCategory] = useState<RequirementCategory>(
    requirement.category
  );
  const [draftClassification, setDraftClassification] =
    useState<Classification>(requirement.classification);
  const [draftNotes, setDraftNotes] = useState(requirement.notes);

  const prefersReducedMotion = useReducedMotion();

  const classificationStyle =
    requirement.classification === 'CONFIRMED'
      ? {
          border: 'border-l-4 border-l-[#2D6A4F]',
          badge: 'bg-[#E8F3EC] text-[#2D6A4F] border-[#2D6A4F]/40',
          icon: <CheckCircle2 className="w-3.5 h-3.5" />,
          label: 'CONFIRMED',
        }
      : requirement.classification === 'UNCLEAR'
        ? {
            border: 'border-l-4 border-l-[#E5A91A]',
            badge: 'bg-[#FBF0CF] text-[#B57308] border-[#B57308]/40',
            icon: <AlertTriangle className="w-3.5 h-3.5" />,
            label: 'UNCLEAR',
          }
        : {
            border: 'border-l-4 border-l-[#5C574E]',
            badge: 'bg-[#EFECE4] text-[#5C574E] border-[#5C574E]/35',
            icon: <HelpCircle className="w-3.5 h-3.5" />,
            label: 'MISSING',
          };

  const confidenceBadge = getConfidenceBadge(requirement.uncertaintyLevel);

  const provenanceLabel = requirement.humanApproved
    ? 'Human-Approved Decision'
    : requirement.quotePresent && requirement.semanticSupport === 'SUPPORTED'
      ? 'Original Client Evidence'
      : 'AI Interpretation (Unconfirmed)';

  const reviewBadge = (status: ReviewStatus) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-bold bg-[#111111] text-[#E5A91A]">
            <UserCheck className="w-3 h-3" />
            HUMAN-APPROVED
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-bold bg-[#FCECE9] text-[#B83A2D] border border-[#B83A2D]/30">
            <XCircle className="w-3 h-3" />
            REJECTED
          </span>
        );
      case 'DEFERRED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-bold bg-[#EFECE4] text-[#5C574E]">
            <Clock className="w-3 h-3" />
            DEFERRED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-medium bg-[#FAF7F0] text-[#5C574E] border border-[#DCD4C4]">
            PENDING REVIEW
          </span>
        );
    }
  };

  const handleSetReviewStatus = (status: ReviewStatus) => {
    onUpdate({
      ...requirement,
      reviewStatus: status,
      humanApproved: status === 'APPROVED',
    });
  };

  const handleStartEdit = () => {
    setDraftTitle(requirement.title);
    setDraftDescription(requirement.description);
    setDraftQuote(requirement.sourceQuote);
    setDraftCategory(requirement.category);
    setDraftClassification(requirement.classification);
    setDraftNotes(requirement.notes);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!draftTitle.trim() || !draftDescription.trim()) return;
    onUpdate({
      ...requirement,
      title: draftTitle.trim(),
      description: draftDescription.trim(),
      sourceQuote: draftQuote.trim(),
      category: draftCategory,
      classification: draftClassification,
      notes: draftNotes.trim(),
      humanEdited: true,
    });
    setIsEditing(false);
  };

  const handleReverify = async () => {
    if (!onReassessSupport) return;
    setIsReassessing(true);
    try {
      await onReassessSupport(requirement);
    } finally {
      setIsReassessing(false);
    }
  };

  return (
    <motion.article
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`editorial-card-soft bg-white p-4 sm:p-5 space-y-3.5 transition-all hover:border-[#111111] ${classificationStyle.border} ${
        requirement.reviewStatus === 'REJECTED' ? 'opacity-65' : ''
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[3px] font-mono text-[11px] font-bold border ${classificationStyle.badge}`}
          >
            {classificationStyle.icon}
            {classificationStyle.label}
          </span>

          <span className="px-2 py-0.5 rounded-[3px] bg-[#F2EDE2] text-[#111111] font-mono text-[10px] font-semibold">
            {requirement.category}
          </span>

          {reviewBadge(requirement.reviewStatus)}

          <span
            className={`px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-medium ${confidenceBadge.classes}`}
          >
            {confidenceBadge.label}
          </span>

          {requirement.humanEdited && (
            <span className="px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-semibold bg-[#FBF0CF] text-[#111111]">
              EDITED
            </span>
          )}
        </div>

        <CopyButton
          text={formatRequirementForCopy(requirement)}
          label="Copy"
          variant="ghost"
          size="sm"
          onCopySuccess={onCopySuccess}
          onCopyError={onCopyError}
        />
      </div>

      {/* Provenance Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5C574E]">
        <span>
          Source:{' '}
          <strong className="text-[#111111]">{provenanceLabel}</strong>
        </span>
        <span>
          AI Proposed: <strong>{requirement.aiProposedClassification}</strong>
        </span>
      </div>

      {/* Separate Unsupported Interpretation Warning */}
      {requirement.unsupportedInterpretation && (
        <div className="flex items-start gap-2.5 p-3 rounded-[4px] bg-[#FCECE9] border border-[#B83A2D] text-xs text-[#6B1D15]">
          <ShieldAlert className="w-4 h-4 text-[#B83A2D] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-mono font-bold uppercase tracking-wider text-[11px] text-[#B83A2D]">
              Unsupported Interpretation Warning
            </div>
            <p className="leading-relaxed">
              {requirement.evidenceWarning ||
                requirement.supportExplanation ||
                'This candidate requirement goes beyond what its cited source quotation establishes.'}
            </p>
          </div>
        </div>
      )}

      {/* Main Content or Inline Editor */}
      {isEditing ? (
        <div className="space-y-3 p-4 rounded-[4px] bg-[#FAF7F0] border border-[#111111]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
                Requirement Title
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
                Classification
              </label>
              <select
                value={draftClassification}
                onChange={(e) =>
                  setDraftClassification(e.target.value as Classification)
                }
                className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                {CLASSIFICATION_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
                Category
              </label>
              <select
                value={draftCategory}
                onChange={(e) =>
                  setDraftCategory(e.target.value as RequirementCategory)
                }
                className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
              Cited Source Quotation (leave empty if human-added)
            </label>
            <input
              type="text"
              value={draftQuote}
              onChange={(e) => setDraftQuote(e.target.value)}
              className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white font-mono text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
              Reviewer Notes
            </label>
            <input
              type="text"
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
              placeholder="Optional clarification or approval rationale..."
              className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="editorial-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="editorial-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Edit
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <h3 className="font-heading font-bold text-base sm:text-lg text-[#111111]">
            {requirement.title}
          </h3>
          <p className="text-sm text-[#2B2925] leading-relaxed">
            {requirement.description}
          </p>
        </div>
      )}

      {/* Source Quote & Evidence Checks */}
      <div className="rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C574E]">
            <Quote className="w-3.5 h-3.5 text-[#111111]" />
            Original Client Evidence
          </span>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            {/* Check A */}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-bold ${
                requirement.quotePresent
                  ? 'bg-[#E8F3EC] text-[#2D6A4F]'
                  : requirement.sourceQuote.trim()
                    ? 'bg-[#FCECE9] text-[#B83A2D]'
                    : 'bg-white text-[#5C574E] border border-[#DCD4C4]'
              }`}
            >
              {requirement.quotePresent ? (
                <>
                  <Check className="w-3 h-3" />
                  CHECK A: {requirement.quoteMatchType}
                </>
              ) : requirement.sourceQuote.trim() ? (
                <>
                  <X className="w-3 h-3" />
                  CHECK A: NOT FOUND
                </>
              ) : (
                'CHECK A: NO QUOTE'
              )}
            </span>

            {/* Check B */}
            {requirement.semanticSupport !== 'NOT_APPLICABLE' && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-bold ${
                  requirement.semanticSupport === 'SUPPORTED'
                    ? 'bg-[#E8F3EC] text-[#2D6A4F]'
                    : requirement.semanticSupport === 'UNSUPPORTED'
                      ? 'bg-[#FCECE9] text-[#B83A2D]'
                      : 'bg-[#FBF0CF] text-[#B57308]'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                CHECK B: {requirement.semanticSupport}
              </span>
            )}
          </div>
        </div>

        {requirement.sourceQuote ? (
          <blockquote className="font-mono text-xs text-[#111111] border-l-2 border-[#E5A91A] pl-3 py-0.5">
            &ldquo;{requirement.sourceQuote}&rdquo;
          </blockquote>
        ) : (
          <p className="font-mono text-xs text-[#7C766B] italic">
            No direct quotation in the client request.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:text-[#B57308] cursor-pointer"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Hide verification details
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Verification &amp; confidence details
              </>
            )}
          </button>

          {onReassessSupport && requirement.sourceQuote.trim() && (
            <button
              type="button"
              disabled={isReassessing}
              onClick={handleReverify}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-white border border-[#111111]/40 hover:border-[#111111] text-[11px] font-semibold text-[#111111] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3 h-3 ${isReassessing ? 'animate-spin' : ''}`}
              />
              {isReassessing ? 'Reassessing...' : 'Reassess Requirement'}
            </button>
          )}
        </div>

        {expanded && (
          <div className="pt-2.5 border-t border-[#DCD4C4] space-y-2 text-xs text-[#2B2925]">
            <div>
              <strong className="text-[#111111]">
                Semantic Support Assessment (Check B):
              </strong>{' '}
              {requirement.supportExplanation || 'Not applicable.'}
            </div>
            <div>
              <strong className="text-[#111111]">
                Uncertainty Level / Confidence:
              </strong>{' '}
              {requirement.uncertaintyLevel} ({confidenceBadge.label})
            </div>
            {requirement.unsupportedAssumptions.length > 0 && (
              <div>
                <strong className="text-[#B83A2D]">
                  Unsupported Assumptions Detected:
                </strong>
                <ul className="list-disc pl-5 mt-1 space-y-0.5 text-[#111111]">
                  {requirement.unsupportedAssumptions.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
            {requirement.notes && (
              <div>
                <strong className="text-[#111111]">Reviewer Notes:</strong>{' '}
                {requirement.notes}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Human Review Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DCD4C4]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              handleSetReviewStatus(
                requirement.reviewStatus === 'APPROVED' ? 'OPEN' : 'APPROVED'
              )
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] text-xs font-bold border transition-colors cursor-pointer ${
              requirement.reviewStatus === 'APPROVED'
                ? 'bg-[#2D6A4F] text-white border-[#111111]'
                : 'bg-[#E8F3EC] text-[#2D6A4F] border-[#2D6A4F]/30 hover:bg-[#2D6A4F] hover:text-white'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            {requirement.reviewStatus === 'APPROVED' ? 'Approved' : 'Approve'}
          </button>

          <button
            type="button"
            onClick={() =>
              handleSetReviewStatus(
                requirement.reviewStatus === 'REJECTED' ? 'OPEN' : 'REJECTED'
              )
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] text-xs font-bold border transition-colors cursor-pointer ${
              requirement.reviewStatus === 'REJECTED'
                ? 'bg-[#B83A2D] text-white border-[#111111]'
                : 'bg-[#FCECE9] text-[#B83A2D] border-[#B83A2D]/30 hover:bg-[#B83A2D] hover:text-white'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            {requirement.reviewStatus === 'REJECTED' ? 'Rejected' : 'Reject'}
          </button>

          <button
            type="button"
            onClick={() =>
              handleSetReviewStatus(
                requirement.reviewStatus === 'DEFERRED' ? 'OPEN' : 'DEFERRED'
              )
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] text-xs font-bold border transition-colors cursor-pointer ${
              requirement.reviewStatus === 'DEFERRED'
                ? 'bg-[#5C574E] text-white border-[#111111]'
                : 'bg-[#F2EDE2] text-[#5C574E] border-[#DCD4C4] hover:bg-[#5C574E] hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {requirement.reviewStatus === 'DEFERRED' ? 'Deferred' : 'Defer'}
          </button>
        </div>

        <button
          type="button"
          onClick={handleStartEdit}
          className="editorial-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit
        </button>
      </div>
    </motion.article>
  );
};
