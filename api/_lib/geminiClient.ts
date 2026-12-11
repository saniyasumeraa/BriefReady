import { GoogleGenAI, Type, type Schema } from '@google/genai';
import {
  AiExtractionResponseSchema,
  AiSemanticSupportResponseSchema,
  type AiExtractionResponse,
  type AiSemanticSupportResponse,
} from '../../src/schemas/analysisSchema.js';
import {
  EXTRACTION_SYSTEM_INSTRUCTION,
  SEMANTIC_SUPPORT_SYSTEM_INSTRUCTION,
  buildExtractionUserPrompt,
  buildSemanticSupportUserPrompt,
} from './prompts.js';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite'] as const;
const ATTEMPT_TIMEOUT_MS = 18000;
const RETRYABLE_CODES = new Set([
  'SERVICE_UNAVAILABLE',
  'TIMEOUT',
  'RATE_LIMITED',
]);

export class ApiServiceError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const extractionResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    projectTitle: {
      type: Type.STRING,
      description:
        'Concise factual project title grounded only in what the client asked for (e.g., "Clothing E-Commerce Website").',
    },
    projectOverview: {
      type: Type.STRING,
      description:
        'Neutral 1-3 sentence summary grounded strictly in what the request explicitly states.',
    },
    requirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [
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
            ],
          },
          sourceQuote: {
            type: Type.STRING,
            description:
              'Exact verbatim substring from the original request, or empty string if missing.',
          },
          proposedClassification: {
            type: Type.STRING,
            enum: ['CONFIRMED', 'UNCLEAR', 'MISSING'],
          },
          notes: { type: Type.STRING },
        },
        required: [
          'id',
          'title',
          'description',
          'category',
          'sourceQuote',
          'proposedClassification',
          'notes',
        ],
      },
    },
    unclearPhrases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          phrase: { type: Type.STRING },
          issue: { type: Type.STRING },
          clarificationNeeded: { type: Type.STRING },
        },
        required: ['id', 'phrase', 'issue', 'clarificationNeeded'],
      },
    },
    missingDecisions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          area: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          impact: {
            type: Type.STRING,
            enum: ['BLOCKER', 'HIGH', 'MEDIUM', 'LOW'],
          },
        },
        required: ['id', 'area', 'title', 'description', 'impact'],
      },
    },
    clarificationQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          question: { type: Type.STRING },
          relatedGap: { type: Type.STRING },
          reason: { type: Type.STRING },
          decisionEnabled: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            enum: ['BLOCKER', 'HIGH', 'MEDIUM', 'LOW'],
          },
        },
        required: [
          'id',
          'question',
          'relatedGap',
          'reason',
          'decisionEnabled',
          'priority',
        ],
      },
    },
    constraints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    responsibilities: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'projectTitle',
    'projectOverview',
    'requirements',
    'unclearPhrases',
    'missingDecisions',
    'clarificationQuestions',
    'constraints',
    'responsibilities',
  ],
};

const semanticSupportResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    assessments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          supported: {
            type: Type.STRING,
            enum: ['SUPPORTED', 'UNSUPPORTED', 'UNCERTAIN'],
          },
          explanation: { type: Type.STRING },
          unsupportedAssumptions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          uncertaintyLevel: {
            type: Type.STRING,
            enum: ['LOW', 'MEDIUM', 'HIGH'],
          },
        },
        required: [
          'id',
          'supported',
          'explanation',
          'unsupportedAssumptions',
          'uncertaintyLevel',
        ],
      },
    },
  },
  required: ['assessments'],
};

function getGeminiClient(): {
  ai: GoogleGenAI;
  model: string;
  fallbackModels: string[];
} {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiServiceError(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your .env.local (local dev) or Vercel Environment Variables.',
      503,
      'MISSING_API_KEY'
    );
  }

  const configuredModel = process.env.GEMINI_MODEL?.trim();
  const model = configuredModel || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });
  const fallbackModels = configuredModel
    ? []
    : FALLBACK_MODELS.filter((m) => m !== model).slice(0, 1);

  return {
    ai,
    model,
    fallbackModels,
  };
}

async function runWithAbortTimeout<T>(
  timeoutMs: number,
  executor: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(
        new ApiServiceError(
          'The AI analysis request timed out. Please try again.',
          504,
          'TIMEOUT'
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([executor(controller.signal), timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function mapGeminiError(error: unknown): ApiServiceError {
  if (error instanceof ApiServiceError) {
    return error;
  }

  if (
    error instanceof Error &&
    (error.name === 'AbortError' ||
      error.message.toLowerCase().includes('aborted') ||
      error.message.toLowerCase().includes('timed out'))
  ) {
    return new ApiServiceError(
      'The AI analysis request timed out. Please try again.',
      504,
      'TIMEOUT'
    );
  }

  const message =
    error instanceof Error ? error.message : 'Unexpected Gemini API error.';
  const lower = message.toLowerCase();

  if (
    lower.includes('429') ||
    lower.includes('rate limit') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted')
  ) {
    return new ApiServiceError(
      'Gemini API rate limit or quota reached. Please wait a moment and retry.',
      429,
      'RATE_LIMITED'
    );
  }

  if (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('api key') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated')
  ) {
    return new ApiServiceError(
      'Gemini API authentication failed. Verify that GEMINI_API_KEY on the server is valid.',
      502,
      'AUTH_FAILED'
    );
  }

  if (
    lower.includes('404') ||
    lower.includes('not_found') ||
    lower.includes('model') && (lower.includes('not found') || lower.includes('not supported') || lower.includes('unknown'))
  ) {
    return new ApiServiceError(
      'The configured Gemini model is unavailable or unsupported. Check GEMINI_MODEL on the server.',
      502,
      'MODEL_UNAVAILABLE'
    );
  }

  if (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('network') ||
    lower.includes('fetch failed')
  ) {
    return new ApiServiceError(
      'The AI service is temporarily unavailable. Please retry in a few moments.',
      503,
      'SERVICE_UNAVAILABLE'
    );
  }

  return new ApiServiceError(
    `AI service failed to complete the request: ${message}`,
    502,
    'UPSTREAM_ERROR'
  );
}

function parseJsonSafe(rawText: string | undefined): unknown {
  if (!rawText || !rawText.trim()) {
    throw new ApiServiceError(
      'The AI service returned an empty response.',
      502,
      'EMPTY_AI_RESPONSE'
    );
  }

  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new ApiServiceError(
      'The AI service returned malformed JSON that could not be parsed.',
      502,
      'MALFORMED_JSON'
    );
  }
}

async function generateStructuredJson(options: {
  systemInstruction: string;
  contents: string;
  responseSchema: Schema;
}): Promise<unknown> {
  const { ai, model, fallbackModels } = getGeminiClient();

  const callModel = async (targetModel: string): Promise<string | undefined> => {
    const supportsZeroThinking =
      targetModel.includes('gemini-3.5-flash') &&
      !targetModel.includes('lite');

    return runWithAbortTimeout(ATTEMPT_TIMEOUT_MS, async (signal) => {
      const response = await ai.models.generateContent({
        model: targetModel,
        contents: options.contents,
        config: {
          systemInstruction: options.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: options.responseSchema,
          temperature: 0.1,
          abortSignal: signal,
          httpOptions: { timeout: ATTEMPT_TIMEOUT_MS },
          ...(supportsZeroThinking
            ? { thinkingConfig: { thinkingBudget: 0 } }
            : {}),
        },
      });
      return response.text;
    });
  };

  let rawText: string | undefined;
  try {
    rawText = await callModel(model);
  } catch (err) {
    const mapped = mapGeminiError(err);
    const nextFallback = fallbackModels[0];
    if (RETRYABLE_CODES.has(mapped.code) && nextFallback) {
      try {
        rawText = await callModel(nextFallback);
      } catch (fallbackErr) {
        throw mapGeminiError(fallbackErr);
      }
    } else {
      throw mapped;
    }
  }

  return parseJsonSafe(rawText);
}

export async function extractStructuredAnalysis(
  projectRequest: string
): Promise<AiExtractionResponse> {
  const parsed = await generateStructuredJson({
    systemInstruction: EXTRACTION_SYSTEM_INSTRUCTION,
    contents: buildExtractionUserPrompt(projectRequest),
    responseSchema: extractionResponseSchema,
  });

  const validated = AiExtractionResponseSchema.safeParse(parsed);

  if (!validated.success) {
    throw new ApiServiceError(
      'The AI extraction output failed strict schema validation.',
      502,
      'SCHEMA_VALIDATION_FAILED'
    );
  }

  if (
    validated.data.requirements.length === 0 &&
    validated.data.missingDecisions.length === 0 &&
    validated.data.unclearPhrases.length === 0
  ) {
    throw new ApiServiceError(
      'The AI returned an empty scoping analysis. Please provide more detail or retry.',
      502,
      'EMPTY_ANALYSIS'
    );
  }

  return validated.data;
}

export async function assessSemanticSupport(
  originalRequest: string,
  candidates: Array<{
    id: string;
    title: string;
    description: string;
    sourceQuote: string;
  }>
): Promise<AiSemanticSupportResponse> {
  const parsed = await generateStructuredJson({
    systemInstruction: SEMANTIC_SUPPORT_SYSTEM_INSTRUCTION,
    contents: buildSemanticSupportUserPrompt(originalRequest, candidates),
    responseSchema: semanticSupportResponseSchema,
  });

  const validated = AiSemanticSupportResponseSchema.safeParse(parsed);

  if (!validated.success) {
    throw new ApiServiceError(
      'The semantic-support output failed strict schema validation.',
      502,
      'SCHEMA_VALIDATION_FAILED'
    );
  }

  return validated.data;
}
