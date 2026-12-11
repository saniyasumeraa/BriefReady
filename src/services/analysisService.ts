import type { AnalyzeStage1Result } from '../../api/analyze';
import {
  AiSemanticSupportResponseSchema,
  AnalyzeRequestInputSchema,
  type AiSemanticSupportResponse,
} from '../schemas/analysisSchema';
import type { ProjectAnalysis, Requirement } from '../types';
import { deriveDeliverablesFromRequirements } from '../utils/briefBuilder';
import { buildVerifiedRequirement } from '../utils/classification';
import { validateQuotePresence } from '../utils/quoteValidator';

export type AnalysisStage =
  | 'idle'
  | 'reading'
  | 'extracting'
  | 'verifying'
  | 'assessing'
  | 'readiness'
  | 'complete'
  | 'error';

const CLIENT_REQUEST_TIMEOUT_MS = 42000;
const TRANSIENT_STATUS_CODES = new Set([503, 504]);

export class AnalysisClientError extends Error {
  readonly code: string;
  readonly status?: number;

  constructor(message: string, code = 'CLIENT_ERROR', status?: number) {
    super(message);
    this.name = 'AnalysisClientError';
    this.code = code;
    this.status = status;
  }
}

function createMergedAbortSignal(
  externalSignal: AbortSignal | undefined,
  timeoutMs: number
): { signal: AbortSignal; didTimeout: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

async function postJsonOnce<T>(
  url: string,
  body: unknown,
  externalSignal?: AbortSignal
): Promise<T> {
  const merged = createMergedAbortSignal(
    externalSignal,
    CLIENT_REQUEST_TIMEOUT_MS
  );

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: merged.signal,
    });
  } catch (err) {
    if (merged.didTimeout()) {
      merged.cleanup();
      throw new AnalysisClientError(
        'The AI analysis request timed out before the server responded. Please retry.',
        'TIMEOUT',
        504
      );
    }
    merged.cleanup();
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AnalysisClientError('Analysis request was cancelled.', 'ABORTED');
    }
    throw new AnalysisClientError(
      'Network error while reaching the analysis service. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  merged.cleanup();

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new AnalysisClientError(
      `Server returned an unreadable response (HTTP ${response.status}).`,
      'INVALID_SERVER_RESPONSE',
      response.status
    );
  }

  if (!response.ok) {
    const errObj = data as { error?: string; code?: string } | null;
    throw new AnalysisClientError(
      errObj?.error || `Analysis failed with status ${response.status}.`,
      errObj?.code || 'API_ERROR',
      response.status
    );
  }

  return data as T;
}

async function postJson<T>(
  url: string,
  body: unknown,
  externalSignal?: AbortSignal
): Promise<T> {
  try {
    return await postJsonOnce<T>(url, body, externalSignal);
  } catch (err) {
    const shouldRetryOnce =
      err instanceof AnalysisClientError &&
      err.code !== 'ABORTED' &&
      !externalSignal?.aborted &&
      err.status !== undefined &&
      TRANSIENT_STATUS_CODES.has(err.status);

    if (!shouldRetryOnce) {
      throw err;
    }

    await new Promise((resolve) => setTimeout(resolve, 600));
    if (externalSignal?.aborted) {
      throw new AnalysisClientError('Analysis request was cancelled.', 'ABORTED');
    }
    return postJsonOnce<T>(url, body, externalSignal);
  }
}

/**
 * Executes the real two-stage BriefReady pipeline:
 * 1. Input validation
 * 2. /api/analyze -> Gemini structured extraction + server Check A
 * 3. Defense-in-depth client Check A quote-presence verification
 * 4. /api/assess-support -> Separate Gemini Check B (semantic support assessment)
 * 5. Deterministic classification & deliverables derivation
 */
export async function analyzeProjectRequest(
  projectRequest: string,
  onStageChange?: (stage: AnalysisStage) => void,
  signal?: AbortSignal
): Promise<ProjectAnalysis> {
  onStageChange?.('reading');
  const inputCheck = AnalyzeRequestInputSchema.safeParse({ projectRequest });
  if (!inputCheck.success) {
    throw new AnalysisClientError(
      inputCheck.error.issues[0]?.message ?? 'Invalid project request.',
      'VALIDATION_ERROR',
      400
    );
  }

  onStageChange?.('extracting');
  const stage1 = await postJson<AnalyzeStage1Result>(
    '/api/analyze',
    { projectRequest },
    signal
  );

  // Re-run deterministic Check A client-side as defense-in-depth
  onStageChange?.('verifying');
  const stage1Requirements = stage1.requirements.map((req) => {
    const quoteCheck = validateQuotePresence(
      stage1.originalRequest,
      req.sourceQuote
    );
    return {
      ...req,
      quotePresent: quoteCheck.present,
      quoteMatchType: quoteCheck.matchType,
    };
  });

  // Stage 2: Only assess semantic support for candidates that cite a quote present in the request
  const candidatesForSemanticCheck = stage1Requirements
    .filter((req) => req.quotePresent && req.sourceQuote.trim().length > 0)
    .map((req) => ({
      id: req.id,
      title: req.title,
      description: req.description,
      sourceQuote: req.sourceQuote,
    }));

  const supportMap = new Map<
    string,
    AiSemanticSupportResponse['assessments'][number]
  >();

  if (candidatesForSemanticCheck.length > 0) {
    onStageChange?.('assessing');
    const rawStage2 = await postJson<unknown>(
      '/api/assess-support',
      {
        originalRequest: stage1.originalRequest,
        candidates: candidatesForSemanticCheck,
      },
      signal
    );

    const validatedStage2 = AiSemanticSupportResponseSchema.safeParse(rawStage2);
    if (!validatedStage2.success) {
      throw new AnalysisClientError(
        'Semantic support response failed schema validation.',
        'SCHEMA_VALIDATION_FAILED'
      );
    }

    for (const assessment of validatedStage2.data.assessments) {
      supportMap.set(assessment.id, assessment);
    }
  }

  onStageChange?.('readiness');
  const verifiedRequirements: Requirement[] = stage1Requirements.map((req) => {
    const assessment = supportMap.get(req.id);
    if (!req.quotePresent || !req.sourceQuote.trim()) {
      return buildVerifiedRequirement({
        id: req.id,
        title: req.title,
        description: req.description,
        category: req.category,
        sourceQuote: req.sourceQuote,
        quotePresent: false,
        quoteMatchType: req.quoteMatchType,
        proposedClassification: req.proposedClassification,
        semanticSupport: req.sourceQuote.trim() ? 'UNSUPPORTED' : 'NOT_APPLICABLE',
        supportExplanation: req.sourceQuote.trim()
          ? 'Cited quote could not be verified in the original client request.'
          : 'No source quotation exists in the request.',
        unsupportedAssumptions: req.sourceQuote.trim()
          ? ['Cited wording does not match the original request verbatim.']
          : [],
        uncertaintyLevel: 'HIGH',
        notes: req.notes,
      });
    }

    return buildVerifiedRequirement({
      id: req.id,
      title: req.title,
      description: req.description,
      category: req.category,
      sourceQuote: req.sourceQuote,
      quotePresent: req.quotePresent,
      quoteMatchType: req.quoteMatchType,
      proposedClassification: req.proposedClassification,
      semanticSupport: assessment?.supported ?? 'UNCERTAIN',
      supportExplanation:
        assessment?.explanation ??
        'Semantic support could not be verified for this quotation.',
      unsupportedAssumptions: assessment?.unsupportedAssumptions ?? [],
      uncertaintyLevel: assessment?.uncertaintyLevel ?? 'MEDIUM',
      notes: req.notes,
    });
  });

  const { deliverables, unresolvedDeliverables } =
    deriveDeliverablesFromRequirements(verifiedRequirements);

  const verifiedUnclearPhrases = stage1.unclearPhrases.map((item) => ({
    ...item,
    quotePresent: validateQuotePresence(stage1.originalRequest, item.phrase)
      .present,
  }));

  const missingDecisions = stage1.missingDecisions.map((item) => ({
    ...item,
    resolved: false,
    resolutionNote: '',
  }));

  const clarificationQuestions = stage1.clarificationQuestions.map((item) => ({
    ...item,
    status: 'OPEN' as const,
    answer: '',
  }));

  onStageChange?.('complete');

  return {
    originalRequest: stage1.originalRequest,
    projectTitle: stage1.projectTitle,
    projectOverview: stage1.projectOverview,
    requirements: verifiedRequirements,
    unclearPhrases: verifiedUnclearPhrases,
    missingDecisions,
    clarificationQuestions,
    deliverables,
    unresolvedDeliverables,
    constraints: stage1.constraints,
    responsibilities: stage1.responsibilities,
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Re-runs Check B (semantic support) for a single edited requirement that has a source quote.
 */
export async function reassessSingleRequirement(
  originalRequest: string,
  req: Requirement
): Promise<Requirement> {
  const quoteCheck = validateQuotePresence(originalRequest, req.sourceQuote);
  if (!quoteCheck.present || !req.sourceQuote.trim()) {
    return {
      ...buildVerifiedRequirement({
        id: req.id,
        title: req.title,
        description: req.description,
        category: req.category,
        sourceQuote: req.sourceQuote,
        quotePresent: false,
        quoteMatchType: quoteCheck.matchType,
        proposedClassification: req.aiProposedClassification,
        semanticSupport: req.sourceQuote.trim()
          ? 'UNSUPPORTED'
          : 'NOT_APPLICABLE',
        supportExplanation: req.sourceQuote.trim()
          ? 'Edited quote was not found in the original client request.'
          : 'No source quote provided.',
        unsupportedAssumptions: [],
        uncertaintyLevel: 'HIGH',
        notes: req.notes,
      }),
      humanApproved: req.humanApproved,
      humanEdited: true,
      reviewStatus: req.reviewStatus,
    };
  }

  const raw = await postJson<unknown>('/api/assess-support', {
    originalRequest,
    candidates: [
      {
        id: req.id,
        title: req.title,
        description: req.description,
        sourceQuote: req.sourceQuote,
      },
    ],
  });

  const validated = AiSemanticSupportResponseSchema.safeParse(raw);
  const assessment = validated.success ? validated.data.assessments[0] : undefined;

  const updated = buildVerifiedRequirement({
    id: req.id,
    title: req.title,
    description: req.description,
    category: req.category,
    sourceQuote: req.sourceQuote,
    quotePresent: true,
    quoteMatchType: quoteCheck.matchType,
    proposedClassification: req.aiProposedClassification,
    semanticSupport: assessment?.supported ?? 'UNCERTAIN',
    supportExplanation:
      assessment?.explanation ?? 'Could not re-verify semantic support.',
    unsupportedAssumptions: assessment?.unsupportedAssumptions ?? [],
    uncertaintyLevel: assessment?.uncertaintyLevel ?? 'MEDIUM',
    notes: req.notes,
  });

  return {
    ...updated,
    humanApproved: req.humanApproved,
    humanEdited: true,
    reviewStatus: req.reviewStatus,
  };
}
