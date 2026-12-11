import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

interface HeroProps {
  onStartAnalysis: () => void;
  onTryExample: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  onStartAnalysis,
  onTryExample,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const fadeUp = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b-2 border-[#111111] bg-[#FAF7F0] bg-editorial-grid pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24"
    >
      {/* Subtle decorative mustard accent block */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-12 w-72 h-72 rounded-full bg-[#E5A91A]/12 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Asymmetric Left Column: Oversized Editorial Typography */}
          <div className="lg:col-span-7 space-y-7">
            <motion.div
              {...fadeUp(0)}
              className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-[4px] bg-[#FBF0CF] border border-[#111111] text-xs font-mono font-medium uppercase tracking-wider text-[#111111]"
            >
              <span className="w-2 h-2 rounded-full bg-[#E5A91A] border border-[#111111]" />
              <span>Evidence-First Project Scoping Workbench</span>
            </motion.div>

            <motion.h1
              {...fadeUp(0.08)}
              className="font-heading font-bold text-5xl sm:text-6xl lg:text-[74px] leading-[0.96] tracking-[-0.04em] text-[#111111]"
            >
              MAKE THE{' '}
              <span className="relative inline-block">
                <span className="relative z-10">VAGUE</span>
                <motion.span
                  aria-hidden="true"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.55, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="origin-left absolute left-0 right-0 bottom-1 sm:bottom-2 h-4 sm:h-6 bg-[#E5A91A] -z-0"
                />
              </span>{' '}
              CLEAR.
            </motion.h1>

            <motion.p
              {...fadeUp(0.16)}
              className="text-lg sm:text-xl text-[#2B2925] leading-relaxed max-w-xl font-normal"
            >
              Turn scattered client messages into a scope you can actually trust.
            </motion.p>

            <motion.div
              {...fadeUp(0.24)}
              className="flex flex-wrap items-center gap-4 pt-1"
            >
              <button
                type="button"
                onClick={onStartAnalysis}
                className="editorial-btn-primary inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <span>Start Scoping</span>
                <ArrowDownRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onTryExample}
                className="editorial-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <Sparkles className="w-4 h-4 text-[#B57308]" />
                <span>Explore Example</span>
              </button>
            </motion.div>

            <motion.div
              {...fadeUp(0.3)}
              className="pt-3 border-t border-[#DCD4C4] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[#5C574E]"
            >
              <span>
                <strong className="text-[#111111]">CORE RULE:</strong> AI organizes
                evidence — it never invents client commitments.
              </span>
              <span className="text-[#4B5D3E]">
                ● Quote Verification + Semantic Check
              </span>
            </motion.div>
          </div>

          {/* Asymmetric Right Column: Floating Project-Document Illustration */}
          <div className="lg:col-span-5 relative">
            {/* Back decorative architectural sheet */}
            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: [0, -6, 0], rotate: [2, 3, 2] }
              }
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:block absolute -top-4 -right-3 w-full h-full rounded-[6px] bg-[#E5A91A] border-[1.5px] border-[#111111] z-0"
            />

            {/* Main Foreground Document Illustration */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18 }}
              className="relative z-10 editorial-card p-5 sm:p-6 bg-white space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD4C4] pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#111111] shrink-0" />
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5C574E] truncate">
                    CLIENT_REQUEST_AUDIT.BRIEF
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-[3px] bg-[#FBF0CF] border border-[#111111] font-mono text-[10px] font-bold text-[#111111] shrink-0 whitespace-nowrap">
                  NEEDS CLARIFICATION
                </span>
              </div>

              {/* Raw Verbatim Client Snippet */}
              <div className="p-3.5 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4] space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#7C766B]">
                  Verbatim Client Message
                </div>
                <p className="text-xs sm:text-sm text-[#111111] leading-relaxed">
                  &ldquo;Build a{' '}
                  <mark className="bg-[#FBF0CF] px-1 border-b border-[#B57308] text-[#111111]">
                    modern
                  </mark>{' '}
                  <mark className="bg-[#E8F3EC] px-1 border-b border-[#2D6A4F] text-[#111111]">
                    e-commerce website for my clothing business
                  </mark>
                  . Customers can browse &amp; purchase products. Need it{' '}
                  <mark className="bg-[#FBF0CF] px-1 border-b border-[#B57308] text-[#111111]">
                    ASAP
                  </mark>
                  .&rdquo;
                </p>
              </div>

              {/* Evidence Classification Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-[4px] bg-[#E8F3EC] border border-[#2D6A4F]/40">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#2D6A4F]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    CONFIRMED
                  </div>
                  <p className="text-xs font-semibold text-[#111111] mt-1">
                    Clothing e-commerce &amp; checkout
                  </p>
                </div>

                <div className="p-2.5 rounded-[4px] bg-[#FBF0CF] border border-[#B57308]/40">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#B57308]">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    UNCLEAR
                  </div>
                  <p className="text-xs font-semibold text-[#111111] mt-1">
                    &ldquo;Modern&rdquo; &amp; &ldquo;ASAP&rdquo; undefined
                  </p>
                </div>

                <div className="p-2.5 rounded-[4px] bg-[#EFECE4] border border-[#5C574E]/35">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#5C574E]">
                    <HelpCircle className="w-3.5 h-3.5" />
                    MISSING
                  </div>
                  <p className="text-xs font-semibold text-[#111111] mt-1">
                    Payment &amp; shipping rules
                  </p>
                </div>

                <div className="p-2.5 rounded-[4px] bg-[#FCECE9] border border-[#B83A2D]/45">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#B83A2D]">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    UNSUPPORTED
                  </div>
                  <p className="text-xs font-semibold text-[#111111] mt-1">
                    Forced user registration
                  </p>
                </div>
              </div>

              {/* Floating Mustard Verification Stamp */}
              <motion.div
                animate={
                  prefersReducedMotion ? undefined : { y: [0, -4, 0] }
                }
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="flex items-center justify-between px-3 py-2 rounded-[4px] bg-[#111111] text-[#FAF7F0] text-[11px] font-mono"
              >
                <span>CHECK A: QUOTE MATCHED</span>
                <span className="text-[#E5A91A] font-bold">CHECK B: VERIFIED</span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
