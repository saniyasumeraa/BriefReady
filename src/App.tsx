import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  HelpCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AnalysisLoader } from './components/AnalysisLoader';
import {
  ClassificationTabs,
  type RequirementFilter,
} from './components/ClassificationTabs';
import { DeliverablesChecklist } from './components/DeliverablesChecklist';
import { FinalBrief } from './components/FinalBrief';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LandingSections } from './components/LandingSections';
import { MissingDecisions } from './components/MissingDecisions';
import { QuestionsPanel } from './components/QuestionsPanel';
import { ReadinessBadge } from './components/ReadinessBadge';
import { RequestInput } from './components/RequestInput';
import { RequirementCard } from './components/RequirementCard';
import { EXAMPLE_REQUESTS } from './data/examples';
import { AnalyzeRequestInputSchema } from './schemas/analysisSchema';
import {
  AnalysisClientError,
  analyzeProjectRequest,
  reassessSingleRequirement,
  type AnalysisStage,
} from './services/analysisService';
import type {
  ClarificationQuestion,
  DeliverableItem,
  EditableBrief,
  MissingDecision,
  ProjectAnalysis,
  Requirement,
} from './types';
import {
  buildEditableBrief,
  deriveDeliverablesFromRequirements,
} from './utils/briefBuilder';
import { buildHighlightedSpans } from './utils/quoteValidator';
import { evaluateReadiness } from './utils/readiness';

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

const ACTIVE_LOADING_STAGES = new Set<AnalysisStage>([
  'reading',
  'extracting',
  'verifying',
  'assessing',
  'readiness',
]);

export function App() {
  const [requestText, setRequestText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [stage, setStage] = useState<AnalysisStage>('idle');
  const [apiError, setApiError] = useState<{
    message: string;
    code?: string;
  } | null>(null);

  const [analysis, setAnalysis] = useState<ProjectAnalysis | null>(null);
  const [activeFilter, setActiveFilter] = useState<RequirementFilter>('ALL');
  const [manualBrief, setManualBrief] = useState<EditableBrief | null>(null);
  const [hasManualBriefEdits, setHasManualBriefEdits] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isLoading = ACTIVE_LOADING_STAGES.has(stage);

  const showToast = (type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  };

  const scrollToInput = () => {
    const el = document.getElementById('workbench-input');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => textareaRef.current?.focus(), 350);
  };

  const handleAnalyze = async (overrideText?: string) => {
    if (isLoading) return;

    const textToAnalyze = overrideText ?? requestText;
    const parsed = AnalyzeRequestInputSchema.safeParse({
      projectRequest: textToAnalyze,
    });

    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? 'Please enter a valid project request.'
      );
      return;
    }

    setValidationError(null);
    setApiError(null);
    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await analyzeProjectRequest(
        textToAnalyze,
        setStage,
        controller.signal
      );
      setAnalysis(result);
      setActiveFilter('ALL');
      setManualBrief(null);
      setHasManualBriefEdits(false);
    } catch (err) {
      if (err instanceof AnalysisClientError && err.code === 'ABORTED') {
        setStage('idle');
        return;
      }
      setStage('error');
      if (err instanceof AnalysisClientError) {
        setApiError({ message: err.message, code: err.code });
      } else {
        setApiError({
          message:
            err instanceof Error
              ? err.message
              : 'Unable to complete the analysis. Please try again.',
        });
      }
    }
  };

  const handleCancelAnalysis = () => {
    abortControllerRef.current?.abort();
    setStage('idle');
  };

  const handleTryExampleFromHero = () => {
    const example = EXAMPLE_REQUESTS[0].text;
    setRequestText(example);
    setValidationError(null);
    setApiError(null);
    scrollToInput();
  };

  const handleSelectExampleInInput = (exampleText: string) => {
    setRequestText(exampleText);
    setValidationError(null);
    setApiError(null);
  };

  const readiness = useMemo(
    () => (analysis ? evaluateReadiness(analysis) : null),
    [analysis]
  );

  const activeBrief = useMemo(() => {
    if (!analysis || !readiness) return null;
    if (hasManualBriefEdits && manualBrief) return manualBrief;
    return buildEditableBrief(analysis, readiness);
  }, [analysis, readiness, hasManualBriefEdits, manualBrief]);

  const handleUpdateRequirement = (updated: Requirement) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const nextReqs = prev.requirements.map((r) =>
        r.id === updated.id ? updated : r
      );
      const { deliverables, unresolvedDeliverables } =
        deriveDeliverablesFromRequirements(nextReqs, prev.deliverables);
      return {
        ...prev,
        requirements: nextReqs,
        deliverables,
        unresolvedDeliverables,
      };
    });
  };

  const handleReassessSupport = async (req: Requirement) => {
    if (!analysis) return;
    try {
      const updated = await reassessSingleRequirement(
        analysis.originalRequest,
        req
      );
      handleUpdateRequirement(updated);
      showToast('success', 'Requirement semantic support reassessed.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to reassess requirement.'
      );
    }
  };

  const handleUpdateMissingDecision = (updated: MissingDecision) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        missingDecisions: prev.missingDecisions.map((d) =>
          d.id === updated.id ? updated : d
        ),
      };
    });
  };

  const handleUpdateQuestion = (updated: ClarificationQuestion) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clarificationQuestions: prev.clarificationQuestions.map((q) =>
          q.id === updated.id ? updated : q
        ),
      };
    });
  };

  const handleChangeDeliverables = (items: DeliverableItem[]) => {
    setAnalysis((prev) => (prev ? { ...prev, deliverables: items } : prev));
  };

  const handleChangeBrief = (updatedBrief: EditableBrief) => {
    setManualBrief(updatedBrief);
    setHasManualBriefEdits(true);
    showToast('success', 'Brief changes saved for this session.');
  };

  const handleRegenerateBrief = () => {
    setManualBrief(null);
    setHasManualBriefEdits(false);
    showToast('success', 'Project brief synced with latest review decisions.');
  };

  const counts = useMemo(() => {
    if (!analysis) {
      return { all: 0, confirmed: 0, unclear: 0, missing: 0, unsupported: 0 };
    }
    return {
      all: analysis.requirements.length,
      confirmed: analysis.requirements.filter(
        (r) => r.classification === 'CONFIRMED'
      ).length,
      unclear: analysis.requirements.filter(
        (r) => r.classification === 'UNCLEAR'
      ).length,
      missing: analysis.requirements.filter(
        (r) => r.classification === 'MISSING'
      ).length,
      unsupported: analysis.requirements.filter(
        (r) => r.unsupportedInterpretation
      ).length,
    };
  }, [analysis]);

  const filteredRequirements = useMemo(() => {
    if (!analysis) return [];
    switch (activeFilter) {
      case 'CONFIRMED':
        return analysis.requirements.filter(
          (r) => r.classification === 'CONFIRMED'
        );
      case 'UNCLEAR':
        return analysis.requirements.filter(
          (r) => r.classification === 'UNCLEAR'
        );
      case 'MISSING':
        return analysis.requirements.filter(
          (r) => r.classification === 'MISSING'
        );
      case 'UNSUPPORTED':
        return analysis.requirements.filter(
          (r) => r.unsupportedInterpretation
        );
      default:
        return analysis.requirements;
    }
  }, [analysis, activeFilter]);

  const highlightedSpans = useMemo(() => {
    if (!analysis) return [];
    const verifiedQuotes = analysis.requirements
      .filter((r) => r.quotePresent && r.sourceQuote.trim())
      .map((r) => r.sourceQuote);
    return buildHighlightedSpans(analysis.originalRequest, verifiedQuotes);
  }, [analysis]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#111111]">
      <Header onStartAnalysis={scrollToInput} />

      <main className="flex-1">
        <Hero
          onStartAnalysis={scrollToInput}
          onTryExample={handleTryExampleFromHero}
        />

        {/* Interactive Analysis Workspace */}
        <section className="py-12 sm:py-16 border-b border-[#DCD4C4] bg-[#F2EDE2]/45">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <RequestInput
              value={requestText}
              onChange={(val) => {
                setRequestText(val);
                if (validationError) setValidationError(null);
              }}
              onAnalyze={() => handleAnalyze()}
              onSelectExample={handleSelectExampleInInput}
              validationError={validationError}
              isLoading={isLoading}
              textareaRef={textareaRef}
            />

            {/* API Failure State with Honest Error Category & Retry */}
            {apiError && !isLoading && (
              <div
                role="alert"
                className="editorial-card bg-[#FCECE9] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#B83A2D] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading font-bold text-sm sm:text-base text-[#111111]">
                        Unable to Complete Scoping Analysis
                      </h3>
                      {apiError.code && (
                        <span className="px-2 py-0.5 rounded-[3px] bg-[#111111] text-[#E5A91A] font-mono text-[10px] font-bold">
                          {apiError.code}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#2B2925] leading-relaxed">
                      {apiError.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAnalyze()}
                  className="editorial-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Analysis
                </button>
              </div>
            )}

            {/* Real-time Animated Analysis Loader */}
            {isLoading && (
              <AnalysisLoader stage={stage} onCancel={handleCancelAnalysis} />
            )}

            {/* Active Analysis Results */}
            {analysis && readiness && activeBrief && !isLoading && (
              <div className="space-y-8 pt-2">
                {/* Workspace Jump Navigation */}
                <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-[6px] bg-white border-[1.5px] border-[#111111]">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                    <Sparkles className="w-4 h-4 text-[#B57308]" />
                    <span>Active Scoping Session</span>
                  </div>
                  <nav
                    aria-label="Workspace sections"
                    className="flex flex-wrap items-center gap-2 text-xs font-semibold"
                  >
                    <a
                      href="#section-readiness"
                      className="px-2.5 py-1 rounded-[3px] bg-[#FAF7F0] border border-[#DCD4C4] hover:border-[#111111] text-[#111111]"
                    >
                      Readiness
                    </a>
                    <a
                      href="#section-requirements"
                      className="px-2.5 py-1 rounded-[3px] bg-[#FAF7F0] border border-[#DCD4C4] hover:border-[#111111] text-[#111111]"
                    >
                      Requirements ({analysis.requirements.length})
                    </a>
                    <a
                      href="#section-missing"
                      className="px-2.5 py-1 rounded-[3px] bg-[#FAF7F0] border border-[#DCD4C4] hover:border-[#111111] text-[#111111]"
                    >
                      Missing ({analysis.missingDecisions.length})
                    </a>
                    <a
                      href="#section-questions"
                      className="px-2.5 py-1 rounded-[3px] bg-[#FAF7F0] border border-[#DCD4C4] hover:border-[#111111] text-[#111111]"
                    >
                      Questions ({analysis.clarificationQuestions.length})
                    </a>
                    <a
                      href="#section-deliverables"
                      className="px-2.5 py-1 rounded-[3px] bg-[#FAF7F0] border border-[#DCD4C4] hover:border-[#111111] text-[#111111]"
                    >
                      Deliverables ({analysis.deliverables.length})
                    </a>
                    <a
                      href="#section-brief"
                      className="px-3 py-1 rounded-[3px] bg-[#E5A91A] border border-[#111111] text-[#111111] font-bold"
                    >
                      Project Brief
                    </a>
                  </nav>
                </div>

                {/* Readiness Dashboard */}
                <div id="section-readiness">
                  <ReadinessBadge readiness={readiness} analysis={analysis} />
                </div>

                {/* Left + Right Evidence & Review Split */}
                <div
                  id="section-requirements"
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  {/* LEFT PANEL: Original Client Request & Unclear Wording */}
                  <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
                    <div className="editorial-card bg-white p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-[#DCD4C4] pb-3">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#111111]" />
                          <h3 className="font-heading font-bold text-base text-[#111111]">
                            Original Client Request
                          </h3>
                        </div>
                        <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-[3px] bg-[#FBF0CF] border border-[#111111] text-[#111111]">
                          Verbatim Evidence
                        </span>
                      </div>

                      <div className="p-4 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4] text-sm text-[#111111] leading-relaxed whitespace-pre-wrap break-words">
                        {highlightedSpans.map((span, idx) =>
                          span.matched ? (
                            <mark
                              key={idx}
                              className="bg-[#E8F3EC] text-[#111111] px-0.5 rounded-[2px] border-b-2 border-[#2D6A4F]"
                              title="Verified source evidence"
                            >
                              {span.text}
                            </mark>
                          ) : (
                            <React.Fragment key={idx}>
                              {span.text}
                            </React.Fragment>
                          )
                        )}
                      </div>

                      <p className="font-mono text-[11px] text-[#5C574E]">
                        Highlighted spans match Check A verified quotations in
                        the client&apos;s raw message.
                      </p>

                      <div className="pt-2 border-t border-[#DCD4C4] space-y-1">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C574E]">
                          Factual Overview
                        </div>
                        <p className="text-xs sm:text-sm text-[#111111] leading-relaxed">
                          {analysis.projectOverview}
                        </p>
                      </div>
                    </div>

                    {/* Unclear Wording Callout */}
                    {analysis.unclearPhrases.length > 0 && (
                      <div className="editorial-card-soft bg-white p-5 space-y-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#B57308]" />
                          <h3 className="font-heading font-bold text-sm text-[#111111]">
                            Unclear Wording Detected (
                            {analysis.unclearPhrases.length})
                          </h3>
                        </div>
                        <div className="space-y-2.5">
                          {analysis.unclearPhrases.map((item) => (
                            <div
                              key={item.id}
                              className="p-3 rounded-[4px] bg-[#FBF0CF]/65 border border-[#B57308]/40 space-y-1 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-bold text-[#111111]">
                                  &ldquo;{item.phrase}&rdquo;
                                </span>
                                <span className="font-mono text-[10px] font-bold text-[#B57308]">
                                  {item.quotePresent
                                    ? 'VERIFIED IN TEXT'
                                    : 'QUOTE CHECK FAILED'}
                                </span>
                              </div>
                              <p className="text-[#5C574E]">{item.issue}</p>
                              <p className="text-[#111111]">
                                <strong>Clarify:</strong>{' '}
                                {item.clarificationNeeded}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </aside>

                  {/* RIGHT PANEL: Classification Summary & Requirement Cards */}
                  <div className="lg:col-span-7 space-y-5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="editorial-card-soft bg-white p-3.5 border-t-[3px] border-t-[#2D6A4F]">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#2D6A4F]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirmed
                        </div>
                        <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
                          {counts.confirmed}
                        </div>
                      </div>
                      <div className="editorial-card-soft bg-white p-3.5 border-t-[3px] border-t-[#E5A91A]">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#B57308]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Unclear
                        </div>
                        <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
                          {counts.unclear}
                        </div>
                      </div>
                      <div className="editorial-card-soft bg-white p-3.5 border-t-[3px] border-t-[#5C574E]">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#5C574E]">
                          <HelpCircle className="w-3.5 h-3.5" />
                          Missing Gaps
                        </div>
                        <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
                          {analysis.missingDecisions.length}
                        </div>
                      </div>
                      <div className="editorial-card-soft bg-white p-3.5 border-t-[3px] border-t-[#B83A2D]">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#B83A2D]">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Unsupported
                        </div>
                        <div className="font-heading font-bold text-2xl text-[#111111] mt-1 tabular-nums">
                          {counts.unsupported}
                        </div>
                      </div>
                    </div>

                    <ClassificationTabs
                      activeFilter={activeFilter}
                      onSelectFilter={setActiveFilter}
                      counts={counts}
                    />

                    {filteredRequirements.length === 0 ? (
                      <div className="editorial-card-soft bg-white p-6 text-center text-sm text-[#5C574E]">
                        No requirements match the selected filter.
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {filteredRequirements.map((req) => (
                          <RequirementCard
                            key={req.id}
                            requirement={req}
                            onUpdate={handleUpdateRequirement}
                            onReassessSupport={handleReassessSupport}
                            onCopySuccess={(label) =>
                              showToast(
                                'success',
                                `${label} copied to clipboard.`
                              )
                            }
                            onCopyError={(msg) => showToast('error', msg)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Missing Decisions Section */}
                <section id="section-missing" className="space-y-3 pt-2">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-[#111111]" />
                    <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#111111]">
                      Missing Project Decisions
                    </h2>
                  </div>
                  <MissingDecisions
                    decisions={analysis.missingDecisions}
                    onUpdate={handleUpdateMissingDecision}
                  />
                </section>

                {/* Client Clarification Questions */}
                <div id="section-questions">
                  <QuestionsPanel
                    questions={analysis.clarificationQuestions}
                    onUpdate={handleUpdateQuestion}
                    onCopySuccess={(label) =>
                      showToast('success', `${label} copied to clipboard.`)
                    }
                    onCopyError={(msg) => showToast('error', msg)}
                  />
                </div>

                {/* Deliverables Checklist */}
                <div id="section-deliverables">
                  <DeliverablesChecklist
                    deliverables={analysis.deliverables}
                    unresolvedDeliverables={analysis.unresolvedDeliverables}
                    onChangeDeliverables={handleChangeDeliverables}
                    onCopySuccess={(label) =>
                      showToast('success', `${label} copied to clipboard.`)
                    }
                    onCopyError={(msg) => showToast('error', msg)}
                  />
                </div>

                {/* 15-Section Project Brief Generator */}
                <div id="section-brief">
                  <FinalBrief
                    brief={activeBrief}
                    readiness={readiness}
                    originalRequest={analysis.originalRequest}
                    hasManualEdits={hasManualBriefEdits}
                    onChangeBrief={handleChangeBrief}
                    onRegenerateFromReview={handleRegenerateBrief}
                    onCopySuccess={(msg) => showToast('success', msg)}
                    onCopyError={(msg) => showToast('error', msg)}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <LandingSections
          onStartAnalysis={scrollToInput}
          onExploreExample={handleTryExampleFromHero}
        />
      </main>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-[4px] border-[1.5px] border-[#111111] shadow-[4px_4px_0px_#111111] text-xs sm:text-sm font-semibold ${
              toast.type === 'success'
                ? 'bg-[#111111] text-[#FAF7F0]'
                : 'bg-[#B83A2D] text-white'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#E5A91A]" />
            ) : (
              <AlertCircle className="w-4 h-4 text-white" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
