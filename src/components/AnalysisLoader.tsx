import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Loader2, Circle, X } from 'lucide-react';
import type { AnalysisStage } from '../services/analysisService';

interface AnalysisLoaderProps {
  stage: AnalysisStage;
  onCancel: () => void;
}

const PIPELINE_STEPS: Array<{
  id: AnalysisStage;
  label: string;
  detail: string;
}> = [
  {
    id: 'reading',
    label: 'Reading project request & validating input',
    detail: 'Checking length limits and preserving verbatim text.',
  },
  {
    id: 'extracting',
    label: 'Extracting requirements, ambiguity & missing decisions',
    detail: 'Gemini Stage 1 structured extraction with verbatim source quotes.',
  },
  {
    id: 'verifying',
    label: 'Verifying original client evidence (Check A)',
    detail: 'Deterministic substring and normalized quote verification.',
  },
  {
    id: 'assessing',
    label: 'Assessing semantic support & unsupported assumptions (Check B)',
    detail: 'Separate Gemini verification ensuring quotes justify each claim.',
  },
  {
    id: 'readiness',
    label: 'Calculating readiness & assembling project brief',
    detail: 'Deterministic TypeScript rules compute readiness status.',
  },
];

const STAGE_ORDER: Record<AnalysisStage, number> = {
  idle: -1,
  reading: 0,
  extracting: 1,
  verifying: 2,
  assessing: 3,
  readiness: 4,
  complete: 5,
  error: -1,
};

export const AnalysisLoader: React.FC<AnalysisLoaderProps> = ({
  stage,
  onCancel,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const currentIdx = STAGE_ORDER[stage] ?? 0;
  const progressPct = Math.min(
    95,
    Math.max(12, Math.round(((currentIdx + 0.5) / PIPELINE_STEPS.length) * 100))
  );

  return (
    <div
      className="editorial-card p-6 sm:p-8 bg-white space-y-6"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCD4C4] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[4px] bg-[#E5A91A] border border-[#111111] text-[#111111] flex items-center justify-center shrink-0">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-lg text-[#111111]">
              Running Evidence-First Scoping Pipeline
            </h3>
            <p className="text-xs sm:text-sm text-[#5C574E]">
              Live verification stages update only as each step executes.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer self-start sm:self-auto"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>

      {/* Animated Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[#5C574E]">PIPELINE PROGRESS</span>
          <span className="font-bold text-[#111111]">{progressPct}%</span>
        </div>
        <div className="w-full h-2.5 rounded-[2px] bg-[#F2EDE2] border border-[#111111]/20 overflow-hidden">
          <motion.div
            className="h-full bg-[#E5A91A]"
            initial={{ width: '8%' }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
          />
        </div>
      </div>

      {/* Real-time Stage Checklist */}
      <div className="space-y-2.5">
        {PIPELINE_STEPS.map((step, idx) => {
          const isDone = idx < currentIdx;
          const isActive = idx === currentIdx;
          return (
            <div
              key={step.id}
              className={`p-3.5 rounded-[4px] border flex items-start gap-3 transition-colors ${
                isDone
                  ? 'bg-[#E8F3EC]/60 border-[#2D6A4F]/40'
                  : isActive
                    ? 'bg-[#FBF0CF]/65 border-[#111111]'
                    : 'bg-[#FAF7F0] border-[#DCD4C4] opacity-60'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2D6A4F]" />
                ) : isActive ? (
                  <Loader2 className="w-4 h-4 text-[#111111] animate-spin" />
                ) : (
                  <Circle className="w-4 h-4 text-[#7C766B]" />
                )}
              </div>
              <div>
                <div className="text-xs sm:text-sm font-semibold text-[#111111]">
                  {step.label}
                </div>
                <div className="text-xs text-[#5C574E] mt-0.5">{step.detail}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Loading Skeleton Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 animate-pulse">
        <div className="lg:col-span-5 h-32 rounded-[4px] bg-[#F2EDE2]" />
        <div className="lg:col-span-7 space-y-3">
          <div className="h-14 rounded-[4px] bg-[#F2EDE2]" />
          <div className="h-14 rounded-[4px] bg-[#F2EDE2]" />
        </div>
      </div>
    </div>
  );
};
