import { describe, expect, it } from 'vitest';
import {
  buildHighlightedSpans,
  normalizeForQuoteMatch,
  validateQuotePresence,
} from '../src/utils/quoteValidator';

describe('quoteValidator (Check A: Quote-Presence Validation)', () => {
  it('matches an exact substring quotation', () => {
    const request =
      'Build a modern e-commerce website for my clothing business. Customers should be able to browse products and purchase them.';
    const result = validateQuotePresence(
      request,
      'browse products and purchase them'
    );

    expect(result.present).toBe(true);
    expect(result.matchType).toBe('EXACT');
  });

  it('matches across normalized line breaks and curly quotes without altering meaning', () => {
    const request = 'Build a “modern”\nportfolio   website for my photography business.';
    const result = validateQuotePresence(
      request,
      'a "modern" portfolio website'
    );

    expect(result.present).toBe(true);
    expect(result.matchType).toBe('NORMALIZED');
  });

  it('fails validation when AI returns a hallucinated quote absent from the request (TEST 6)', () => {
    const request = 'Build a portfolio website for my photography business.';
    const result = validateQuotePresence(
      request,
      'must include an admin dashboard and Stripe subscriptions'
    );

    expect(result.present).toBe(false);
    expect(result.matchType).toBe('NOT_FOUND');
  });

  it('rejects empty or single-character quotes', () => {
    const request = 'Create a website for my business.';
    expect(validateQuotePresence(request, '').present).toBe(false);
    expect(validateQuotePresence(request, 'a').present).toBe(false);
  });

  it('normalizes whitespace and trailing edge punctuation cleanly', () => {
    expect(normalizeForQuoteMatch('  “Hello   world.”  ')).toBe('Hello world');
  });

  it('builds merged non-overlapping highlight spans for verified quotes', () => {
    const request = 'Build a portfolio website for my photography business.';
    const spans = buildHighlightedSpans(request, [
      'portfolio website',
      'photography business',
    ]);

    const matchedTexts = spans.filter((s) => s.matched).map((s) => s.text);
    expect(matchedTexts).toEqual(['portfolio website', 'photography business']);
    expect(spans.map((s) => s.text).join('')).toBe(request);
  });
});
