import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileSearch,
  HelpCircle,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface LandingSectionsProps {
  onStartAnalysis: () => void;
  onExploreExample: () => void;
}

const STAGES = [
  {
    num: '01',
    title: 'Extract Evidence',
    subtitle: 'Anchor every claim to raw client text',
    detail:
      'Gemini parses informal client messages into candidate goals, features, constraints, and responsibilities—attaching a verbatim quotation from the original request to every item.',
    outputPreview: 'Quote Cited: "Customers should be able to browse products and purchase them."',
  },
  {
    num: '02',
    title: 'Verify Requirements',
    subtitle: 'Two independent checks before confirmation',
    detail:
      'Check A deterministically verifies the quote exists in the original text. Check B separately assesses whether those exact words justify the interpretation without hidden assumptions.',
    outputPreview: 'Check A: EXACT MATCH  •  Check B: SUPPORTED (or UNSUPPORTED flagged)',
  },
  {
    num: '03',
    title: 'Resolve Ambiguity',
    subtitle: 'Surface gaps & prioritize client questions',
    detail:
      'Subjective terms ("modern", "ASAP") and unstated decisions (payments, pages, acceptance criteria) are separated into actionable blocker/high/medium questions for human sign-off.',
    outputPreview: 'Blocker Question: "Which payment gateways must be supported at launch?"',
  },
  {
    num: '04',
    title: 'Generate Project Brief',
    subtitle: 'Deterministic readiness & export-ready brief',
    detail:
      'TypeScript rules compute BLOCKED, NEEDS CLARIFICATION, or READY FOR ESTIMATION and compile a 15-section brief distinguishing client evidence from human-approved assumptions.',
    outputPreview: 'Export as PDF (.pdf), Word (.docx), or Copyable Markdown Brief',
  },
];

const CATEGORIES = [
  {
    key: 'CONFIRMED',
    title: 'CONFIRMED',
    icon: CheckCircle2,
    badgeBg: 'bg-[#E8F3EC]',
    badgeText: 'text-[#2D6A4F]',
    borderAccent: 'border-t-[#2D6A4F]',
    description:
      'Explicitly supported by a verbatim quote in the client request AND verified by semantic support assessment.',
    exampleQuote: '"I will provide the product images."',
    exampleResult: 'Client owns product photography delivery.',
  },
  {
    key: 'UNCLEAR',
    title: 'UNCLEAR',
    icon: AlertTriangle,
    badgeBg: 'bg-[#FBF0CF]',
    badgeText: 'text-[#B57308]',
    borderAccent: 'border-t-[#E5A91A]',
    description:
      'Mentioned by the client, but expressed with subjective or unmeasurable expectations that need boundaries.',
    exampleQuote: '"Build a modern website... I need it ASAP."',
    exampleResult: 'Visual direction and exact target date remain open.',
  },
  {
    key: 'MISSING',
    title: 'MISSING',
    icon: HelpCircle,
    badgeBg: 'bg-[#EFECE4]',
    badgeText: 'text-[#5C574E]',
    borderAccent: 'border-t-[#5C574E]',
    description:
      'Essential scoping decisions absent from the client request that would cause mid-project surprises if guessed.',
    exampleQuote: '(Omitted from e-commerce request)',
    exampleResult: 'Payment gateway, shipping rules, and acceptance criteria.',
  },
  {
    key: 'UNSUPPORTED',
    title: 'UNSUPPORTED',
    icon: ShieldAlert,
    badgeBg: 'bg-[#FCECE9]',
    badgeText: 'text-[#B83A2D]',
    borderAccent: 'border-t-[#B83A2D]',
    description:
      'Requirements or assumptions that go beyond what the cited client wording actually establishes.',
    exampleQuote: '"Customers can browse and purchase products."',
    exampleResult: 'Blocked assumption: "Customer registration must be mandatory."',
  },
];

export const LandingSections: React.FC<LandingSectionsProps> = ({
  onStartAnalysis,
  onExploreExample,
}) => {
  const [beforeAfterMode, setBeforeAfterMode] = useState<'before' | 'after'>('before');
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const revealProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '-60px' },
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
      };

  const activeStage = STAGES[activeStageIndex];

  return (
    <div className="bg-[#FAF7F0]">
      {/* SECTION 3: Problem & Solution (Interactive Before & After) */}
      <section className="py-16 sm:py-20 border-b border-[#DCD4C4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <motion.div
            {...revealProps}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
          >
            <div className="max-w-2xl space-y-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5C574E]">
                The Scoping Problem
              </span>
              <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] leading-[1.04]">
                One vague sentence hides ten expensive assumptions.
              </h2>
            </div>

            {/* Interactive Before / After Switcher */}
            <div
              className="inline-flex p-1 rounded-[4px] bg-[#F2EDE2] border border-[#111111] self-start"
              role="group"
              aria-label="Compare before and after scoping"
            >
              <button
                type="button"
                onClick={() => setBeforeAfterMode('before')}
                className={`px-4 py-2 rounded-[3px] text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  beforeAfterMode === 'before'
                    ? 'bg-[#111111] text-[#FAF7F0]'
                    : 'text-[#5C574E] hover:text-[#111111]'
                }`}
              >
                Before: Raw Request
              </button>
              <button
                type="button"
                onClick={() => setBeforeAfterMode('after')}
                className={`px-4 py-2 rounded-[3px] text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  beforeAfterMode === 'after'
                    ? 'bg-[#E5A91A] text-[#111111] border border-[#111111]'
                    : 'text-[#5C574E] hover:text-[#111111]'
                }`}
              >
                After: BriefReady Scope
              </button>
            </div>
          </motion.div>

          <motion.div {...revealProps} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Before Card */}
            <div
              className={`lg:col-span-5 p-6 sm:p-8 rounded-[6px] border-[1.5px] transition-all ${
                beforeAfterMode === 'before'
                  ? 'bg-white border-[#111111] shadow-[4px_4px_0px_#111111]'
                  : 'bg-[#F2EDE2]/70 border-[#DCD4C4] opacity-75'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-[3px] bg-[#FCECE9] text-[#B83A2D]">
                  Before — Unscoped Risk
                </span>
                <MessageSquareWarning className="w-5 h-5 text-[#B83A2D]" />
              </div>
              <blockquote className="font-heading text-2xl sm:text-3xl font-bold text-[#111111] leading-snug mb-5">
                &ldquo;Build a modern website quickly.&rdquo;
              </blockquote>
              <ul className="space-y-2 text-sm text-[#5C574E]">
                <li>• How many pages? Unspecified.</li>
                <li>• What features or forms? Unspecified.</li>
                <li>• Who writes copy &amp; images? Unspecified.</li>
                <li>• What does &ldquo;quickly&rdquo; mean? Unspecified.</li>
                <li>• What defines acceptance? Unspecified.</li>
              </ul>
            </div>

            {/* After Card */}
            <div
              className={`lg:col-span-7 p-6 sm:p-8 rounded-[6px] border-[1.5px] transition-all ${
                beforeAfterMode === 'after'
                  ? 'bg-white border-[#111111] shadow-[4px_4px_0px_#111111]'
                  : 'bg-white border-[#DCD4C4]'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-[3px] bg-[#E8F3EC] text-[#2D6A4F]">
                  After — Evidence-First Structure
                </span>
                <ShieldCheck className="w-5 h-5 text-[#2D6A4F]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
                <div className="p-3.5 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4]">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#2D6A4F] mb-1">
                    Confirmed Evidence
                  </div>
                  <p className="font-semibold text-[#111111]">
                    Website build requested by client
                  </p>
                  <p className="text-xs text-[#5C574E] mt-0.5">
                    Quote verified: &ldquo;Build a modern website quickly.&rdquo;
                  </p>
                </div>

                <div className="p-3.5 rounded-[4px] bg-[#FBF0CF]/65 border border-[#E5A91A]">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#B57308] mb-1">
                    Unclear Wording
                  </div>
                  <p className="font-semibold text-[#111111]">
                    &ldquo;Modern&rdquo; &amp; &ldquo;Quickly&rdquo;
                  </p>
                  <p className="text-xs text-[#5C574E] mt-0.5">
                    Requires reference sites &amp; calendar deadline.
                  </p>
                </div>

                <div className="p-3.5 rounded-[4px] bg-[#EFECE4] border border-[#DCD4C4]">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
                    Missing Decisions
                  </div>
                  <p className="font-semibold text-[#111111]">
                    Pages, features, content &amp; DoD
                  </p>
                  <p className="text-xs text-[#5C574E] mt-0.5">
                    Marked &ldquo;To be confirmed&rdquo; until client answers.
                  </p>
                </div>

                <div className="p-3.5 rounded-[4px] bg-[#111111] text-[#FAF7F0]">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#E5A91A] mb-1">
                    Readiness Verdict
                  </div>
                  <p className="font-semibold">
                    BLOCKED — Clarify gaps before quoting
                  </p>
                  <p className="text-xs text-[#DCD4C4] mt-0.5">
                    Generates prioritized client questions immediately.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 4: How It Works (4 Interactive Stages) */}
      <section
        id="how-it-works"
        className="py-16 sm:py-20 border-b border-[#DCD4C4] bg-[#F2EDE2]/65"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <motion.div {...revealProps} className="max-w-2xl space-y-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5C574E]">
              Four-Stage Pipeline
            </span>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] leading-[1.04]">
              How BriefReady turns chaos into clarity.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Stage Selectors */}
            <div className="lg:col-span-6 space-y-3">
              {STAGES.map((stage, idx) => {
                const isActive = idx === activeStageIndex;
                return (
                  <motion.button
                    key={stage.num}
                    type="button"
                    onClick={() => setActiveStageIndex(idx)}
                    whileHover={prefersReducedMotion ? undefined : { x: 4 }}
                    className={`w-full text-left p-5 rounded-[6px] border-[1.5px] transition-all cursor-pointer flex items-start gap-4 ${
                      isActive
                        ? 'bg-white border-[#111111] shadow-[4px_4px_0px_#111111]'
                        : 'bg-[#FAF7F0] border-[#DCD4C4] hover:border-[#111111]'
                    }`}
                  >
                    <span
                      className={`font-mono text-sm font-bold px-2.5 py-1 rounded-[4px] border ${
                        isActive
                          ? 'bg-[#E5A91A] text-[#111111] border-[#111111]'
                          : 'bg-[#F2EDE2] text-[#5C574E] border-[#DCD4C4]'
                      }`}
                    >
                      {stage.num}
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-heading font-bold text-lg text-[#111111]">
                        {stage.num} — {stage.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5C574E]">
                        {stage.subtitle}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Active Stage Interactive Detail Card */}
            <motion.div
              key={activeStage.num}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-6 editorial-card p-6 sm:p-8 bg-white space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#DCD4C4] pb-4">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B57308]">
                  STAGE {activeStage.num}
                </span>
                <FileSearch className="w-5 h-5 text-[#111111]" />
              </div>

              <div className="space-y-3">
                <h3 className="font-heading font-bold text-2xl sm:text-3xl text-[#111111]">
                  {activeStage.title}
                </h3>
                <p className="text-sm sm:text-base text-[#2B2925] leading-relaxed">
                  {activeStage.detail}
                </p>
              </div>

              <div className="p-4 rounded-[4px] bg-[#111111] text-[#FAF7F0] font-mono text-xs leading-relaxed space-y-1">
                <div className="text-[#E5A91A] text-[10px] uppercase tracking-wider">
                  Verification Output
                </div>
                <div>{activeStage.outputPreview}</div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={onStartAnalysis}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111111] hover:text-[#B57308] cursor-pointer"
                >
                  <span>Try this pipeline live</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="font-mono text-xs text-[#7C766B]">
                  {activeStageIndex + 1} / {STAGES.length}
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 5: Features (4 Classification Categories) */}
      <section
        id="features"
        className="py-16 sm:py-20 border-b border-[#DCD4C4]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <motion.div {...revealProps} className="max-w-2xl space-y-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5C574E]">
              Classification Taxonomy
            </span>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] leading-[1.04]">
              Four evidence states. Zero silent guesswork.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {CATEGORIES.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <motion.div
                  key={cat.key}
                  {...(prefersReducedMotion
                    ? {}
                    : {
                        initial: { opacity: 0, y: 20 },
                        whileInView: { opacity: 1, y: 0 },
                        viewport: { once: true, margin: '-40px' },
                        transition: { duration: 0.4, delay: idx * 0.08 },
                        whileHover: { y: -4 },
                      })}
                  className={`editorial-card-soft bg-white p-5 sm:p-6 border-t-4 ${cat.borderAccent} flex flex-col justify-between space-y-5 hover:border-[#111111] transition-colors`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-10 h-10 rounded-[4px] ${cat.badgeBg} ${cat.badgeText} flex items-center justify-center border border-current/20`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-[3px] ${cat.badgeBg} ${cat.badgeText}`}
                      >
                        {cat.title}
                      </span>
                    </div>
                    <p className="text-sm text-[#2B2925] leading-relaxed">
                      {cat.description}
                    </p>
                  </div>

                  <div className="p-3 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4] space-y-1 text-xs">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#7C766B]">
                      Example
                    </div>
                    <p className="font-mono text-[11px] text-[#111111] italic">
                      {cat.exampleQuote}
                    </p>
                    <p className="text-[#5C574E] font-medium">
                      → {cat.exampleResult}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 7: Final Editorial CTA */}
      <section className="py-16 sm:py-24 bg-[#111111] text-[#FAF7F0] border-b-2 border-[#111111]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-7">
          <motion.div {...revealProps} className="space-y-4">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-[#E5A91A]">
              <Sparkles className="w-3.5 h-3.5" />
              Evidence Before Estimates
            </span>
            <h2 className="font-heading font-bold text-3xl sm:text-5xl lg:text-6xl leading-[1.0] tracking-[-0.03em]">
              BETTER PROJECTS START WITH BETTER QUESTIONS.
            </h2>
            <p className="text-sm sm:text-base text-[#DCD4C4] max-w-xl mx-auto leading-relaxed">
              Paste your client&apos;s raw message, verify every requirement
              against verbatim quotes, and export a brief you can both sign off
              on.
            </p>
          </motion.div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onStartAnalysis}
              className="editorial-btn-primary inline-flex items-center gap-2 px-7 py-4 text-sm sm:text-base font-bold cursor-pointer"
            >
              <span>Start Your Project Scope</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExploreExample}
              className="px-7 py-4 rounded-[4px] border-[1.5px] border-[#FAF7F0] text-[#FAF7F0] hover:bg-[#FAF7F0] hover:text-[#111111] text-sm sm:text-base font-semibold transition-colors cursor-pointer"
            >
              Load E-Commerce Example
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 8: Editorial Footer */}
      <footer id="about" className="bg-[#FAF7F0] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#DCD4C4]">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[4px] bg-[#111111] text-[#E5A91A] flex items-center justify-center">
                  <FileCheck2 className="w-4 h-4" />
                </div>
                <span className="font-heading font-bold text-lg text-[#111111]">
                  BriefReady
                </span>
              </div>
              <p className="text-sm text-[#5C574E] leading-relaxed max-w-sm">
                An evidence-first project scoping workspace for freelancers and
                small product teams. Built to keep unverified AI guesses out of
                confirmed commitments.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                Navigation
              </div>
              <ul className="space-y-2 text-sm text-[#5C574E]">
                <li>
                  <a href="#home" className="hover:text-[#111111]">
                    Home
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-[#111111]">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-[#111111]">
                    Classification Model
                  </a>
                </li>
                <li>
                  <a href="#workbench-input" className="hover:text-[#111111]">
                    Analysis Workspace
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                About &amp; Contact
              </div>
              <p className="text-sm text-[#5C574E] leading-relaxed">
                Created by <strong className="text-[#111111]">Saniya Sumera</strong>{' '}
                for the We Code Coders — CodeEncoders Hackathon.
              </p>
              <p className="font-mono text-xs text-[#7C766B]">
                Architecture: React · TypeScript · Gemini AI · Deterministic Rules
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono text-[#7C766B]">
            <span>© {new Date().getFullYear()} BriefReady. All rights reserved.</span>
            <span>Evidence before assumptions.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
