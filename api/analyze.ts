import type { VercelRequest, VercelResponse } from '@vercel/node';
import { AnalyzeRequestInputSchema } from '../src/schemas/analysisSchema.js';
import { validateQuotePresence } from '../src/utils/quoteValidator.js';
import { ApiServiceError, extractStructuredAnalysis } from './_lib/geminiClient.js';

export interface AnalyzeStage1Result {
  originalRequest: string;
  projectTitle?: string;
  projectOverview: string;
  requirements: Array<{
    id: string;
    title: string;
    description: string;
    category:
      | 'GOAL'
      | 'FUNCTIONAL'
      | 'PAGE'
      | 'DELIVERABLE'
      | 'CONSTRAINT'
      | 'TIMELINE'
      | 'RESPONSIBILITY'
      | 'CONTENT'
      | 'ACCEPTANCE'
      | 'OTHER';
    sourceQuote: string;
    quotePresent: boolean;
    quoteMatchType: 'EXACT' | 'NORMALIZED' | 'NOT_FOUND';
    proposedClassification: 'CONFIRMED' | 'UNCLEAR' | 'MISSING';
    notes: string;
  }>;
  unclearPhrases: Array<{
    id: string;
    phrase: string;
    quotePresent: boolean;
    issue: string;
    clarificationNeeded: string;
  }>;
  missingDecisions: Array<{
    id: string;
    area: string;
    title: string;
    description: string;
    impact: 'BLOCKER' | 'HIGH' | 'MEDIUM' | 'LOW';
  }>;
  clarificationQuestions: Array<{
    id: string;
    question: string;
    relatedGap: string;
    reason: string;
    decisionEnabled: string;
    priority: 'BLOCKER' | 'HIGH' | 'MEDIUM' | 'LOW';
  }>;
  constraints: string[];
  responsibilities: string[];
}

function deduplicateByTitle<T extends { title: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.title.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function runAnalyzeStage1(
  rawBody: unknown
): Promise<{ status: number; payload: AnalyzeStage1Result | { error: string; code: string } }> {
  const parsedInput = AnalyzeRequestInputSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    const firstIssue =
      parsedInput.error.issues[0]?.message ?? 'Invalid project request.';
    return {
      status: 400,
      payload: { error: firstIssue, code: 'VALIDATION_ERROR' },
    };
  }

  // Preserve the exact original request string (do not mutate internal formatting)
  const rawObject = rawBody as { projectRequest?: unknown };
  const originalRequest =
    typeof rawObject.projectRequest === 'string'
      ? rawObject.projectRequest
      : parsedInput.data.projectRequest;

  try {
    const extraction = await extractStructuredAnalysis(originalRequest);

    const uniqueReqs = deduplicateByTitle(extraction.requirements);
    const verifiedRequirements = uniqueReqs.map((req, index) => {
      const quoteCheck = validateQuotePresence(
        originalRequest,
        req.sourceQuote
      );
      return {
        id: `req-${index + 1}`,
        title: req.title,
        description: req.description,
        category: req.category,
        sourceQuote: req.sourceQuote,
        quotePresent: quoteCheck.present,
        quoteMatchType: quoteCheck.matchType,
        proposedClassification: req.proposedClassification,
        notes: req.notes,
      };
    });

    const verifiedUnclearPhrases = extraction.unclearPhrases.map(
      (phrase, index) => {
        const check = validateQuotePresence(originalRequest, phrase.phrase);
        return {
          id: `unclear-${index + 1}`,
          phrase: phrase.phrase,
          quotePresent: check.present,
          issue: phrase.issue,
          clarificationNeeded: phrase.clarificationNeeded,
        };
      }
    );

    const uniqueMissing = deduplicateByTitle(extraction.missingDecisions).map(
      (m, index) => ({
        ...m,
        id: `missing-${index + 1}`,
      })
    );

    const seenQuestions = new Set<string>();
    const uniqueQuestions = extraction.clarificationQuestions
      .filter((q) => {
        const key = q.question.trim().toLowerCase();
        if (seenQuestions.has(key)) return false;
        seenQuestions.add(key);
        return true;
      })
      .map((q, index) => ({
        ...q,
        id: `q-${index + 1}`,
      }));

    return {
      status: 200,
      payload: {
        originalRequest,
        projectTitle: extraction.projectTitle,
        projectOverview: extraction.projectOverview,
        requirements: verifiedRequirements,
        unclearPhrases: verifiedUnclearPhrases,
        missingDecisions: uniqueMissing,
        clarificationQuestions: uniqueQuestions,
        constraints: Array.from(new Set(extraction.constraints)),
        responsibilities: Array.from(new Set(extraction.responsibilities)),
      },
    };
  } catch (err) {
    if (err instanceof ApiServiceError) {
      return {
        status: err.statusCode,
        payload: { error: err.message, code: err.code },
      };
    }
    return {
      status: 500,
      payload: {
        error: 'Unexpected server error while analyzing the project request.',
        code: 'INTERNAL_ERROR',
      },
    };
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const result = await runAnalyzeStage1(req.body);
  res.status(result.status).json(result.payload);
}
