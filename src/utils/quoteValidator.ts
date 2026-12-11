import type { QuoteMatchType } from '../types';

export interface QuoteValidationResult {
  present: boolean;
  matchType: QuoteMatchType;
  normalizedOriginal: string;
  normalizedQuote: string;
}

export interface TextSpan {
  start: number;
  end: number;
  text: string;
  matched: boolean;
}

/**
 * Normalizes text for deterministic quote comparison without altering meaning:
 * - Converts curly quotes/apostrophes and typographic dashes to ASCII equivalents
 * - Collapses consecutive whitespace (spaces, tabs, newlines) into a single space
 * - Trims leading/trailing whitespace and outer quotation marks
 * - Strips trailing sentence punctuation only at the edges of the quote
 */
export function normalizeForQuoteMatch(input: string): string {
  return input
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/[.,;:!?]+$/g, '')
    .trim();
}

/**
 * CHECK A: Deterministic Quote-Presence Validation.
 * Answers: "Are these words actually present in the original request?"
 *
 * Policy:
 * 1. Rejects empty or single-character quotes.
 * 2. Checks exact substring match first (case-sensitive).
 * 3. Falls back to normalized whitespace/punctuation comparison (case-insensitive)
 *    to tolerate minor line-wrap or smart-quote differences without inventing matches.
 */
export function validateQuotePresence(
  originalRequest: string,
  sourceQuote: string
): QuoteValidationResult {
  const trimmedQuote = sourceQuote.trim();
  const normalizedOriginal = normalizeForQuoteMatch(originalRequest);
  const normalizedQuote = normalizeForQuoteMatch(trimmedQuote);

  if (!trimmedQuote || normalizedQuote.length < 2) {
    return {
      present: false,
      matchType: 'NOT_FOUND',
      normalizedOriginal,
      normalizedQuote,
    };
  }

  if (originalRequest.includes(trimmedQuote)) {
    return {
      present: true,
      matchType: 'EXACT',
      normalizedOriginal,
      normalizedQuote,
    };
  }

  if (
    normalizedOriginal.toLowerCase().includes(normalizedQuote.toLowerCase())
  ) {
    return {
      present: true,
      matchType: 'NORMALIZED',
      normalizedOriginal,
      normalizedQuote,
    };
  }

  return {
    present: false,
    matchType: 'NOT_FOUND',
    normalizedOriginal,
    normalizedQuote,
  };
}

/**
 * Computes non-overlapping highlight spans inside `originalRequest` for
 * verified source quotes so the Original Client Request panel can visually
 * anchor evidence back to the raw client text.
 */
export function buildHighlightedSpans(
  originalRequest: string,
  quotes: string[]
): TextSpan[] {
  if (!originalRequest) {
    return [];
  }

  const ranges: Array<{ start: number; end: number }> = [];
  const lowerOriginal = originalRequest.toLowerCase();

  for (const rawQuote of quotes) {
    const q = rawQuote.trim();
    if (q.length < 2) continue;

    let idx = originalRequest.indexOf(q);
    if (idx === -1) {
      idx = lowerOriginal.indexOf(q.toLowerCase());
    }
    if (idx !== -1) {
      ranges.push({ start: idx, end: idx + q.length });
    }
  }

  if (ranges.length === 0) {
    return [{ start: 0, end: originalRequest.length, text: originalRequest, matched: false }];
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const merged: Array<{ start: number; end: number }> = [];
  for (const range of ranges) {
    const prev = merged[merged.length - 1];
    if (!prev || range.start > prev.end) {
      merged.push({ ...range });
    } else if (range.end > prev.end) {
      prev.end = range.end;
    }
  }

  const spans: TextSpan[] = [];
  let cursor = 0;

  for (const range of merged) {
    if (range.start > cursor) {
      spans.push({
        start: cursor,
        end: range.start,
        text: originalRequest.slice(cursor, range.start),
        matched: false,
      });
    }
    spans.push({
      start: range.start,
      end: range.end,
      text: originalRequest.slice(range.start, range.end),
      matched: true,
    });
    cursor = range.end;
  }

  if (cursor < originalRequest.length) {
    spans.push({
      start: cursor,
      end: originalRequest.length,
      text: originalRequest.slice(cursor),
      matched: false,
    });
  }

  return spans;
}
