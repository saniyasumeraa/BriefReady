import { afterEach, describe, expect, it, vi } from 'vitest';
import { runAnalyzeStage1 } from '../api/analyze';
import { runAssessSupportStage2 } from '../api/assess-support';
import {
  AnalysisClientError,
  analyzeProjectRequest,
} from '../src/services/analysisService';

describe('API handlers input validation & missing key error handling', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it('returns 400 VALIDATION_ERROR on empty project request (TEST 7)', async () => {
    const res = await runAnalyzeStage1({ projectRequest: '' });
    expect(res.status).toBe(400);
    expect('error' in res.payload && res.payload.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 VALIDATION_ERROR when request exceeds maximum length', async () => {
    const res = await runAnalyzeStage1({ projectRequest: 'a'.repeat(16000) });
    expect(res.status).toBe(400);
    expect('error' in res.payload && res.payload.code).toBe('VALIDATION_ERROR');
  });

  it('returns 503 MISSING_API_KEY instead of mock data when GEMINI_API_KEY is unset (TEST 8)', async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await runAnalyzeStage1({
      projectRequest: 'Build a portfolio website for my photography business.',
    });
    expect(res.status).toBe(503);
    expect('error' in res.payload && res.payload.code).toBe('MISSING_API_KEY');
  });

  it('validates Stage 2 assess-support payload and returns 400 when candidates are empty', async () => {
    const res = await runAssessSupportStage2({
      originalRequest: 'Build a website.',
      candidates: [],
    });
    expect(res.status).toBe(400);
    expect('error' in res.payload && res.payload.code).toBe('VALIDATION_ERROR');
  });

  it('retries once on transient 503 and surfaces SERVICE_UNAVAILABLE without fabricating data (TEST I)', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            error: 'The AI service is temporarily unavailable.',
            code: 'SERVICE_UNAVAILABLE',
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );
    globalThis.fetch = fetchMock;

    await expect(
      analyzeProjectRequest('Build a portfolio website for my photography business.')
    ).rejects.toMatchObject({
      name: 'AnalysisClientError',
      code: 'SERVICE_UNAVAILABLE',
      status: 503,
    } satisfies Partial<AnalysisClientError>);

    // 1 initial attempt + 1 bounded retry = 2 calls total (never infinite)
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
