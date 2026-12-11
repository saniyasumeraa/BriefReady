import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  AssessSupportInputSchema,
  type AiSemanticSupportResponse,
} from '../src/schemas/analysisSchema.js';
import { ApiServiceError, assessSemanticSupport } from './_lib/geminiClient.js';

export async function runAssessSupportStage2(
  rawBody: unknown
): Promise<{
  status: number;
  payload: AiSemanticSupportResponse | { error: string; code: string };
}> {
  const parsed = AssessSupportInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ??
      'Invalid semantic support assessment payload.';
    return {
      status: 400,
      payload: { error: firstIssue, code: 'VALIDATION_ERROR' },
    };
  }

  try {
    const result = await assessSemanticSupport(
      parsed.data.originalRequest,
      parsed.data.candidates
    );
    return { status: 200, payload: result };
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
        error: 'Unexpected server error during semantic support assessment.',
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

  const result = await runAssessSupportStage2(req.body);
  res.status(result.status).json(result.payload);
}
