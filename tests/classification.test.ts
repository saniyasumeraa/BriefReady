import { describe, expect, it } from 'vitest';
import {
  buildVerifiedRequirement,
  isRequirementInConfirmedScope,
  resolveClassification,
} from '../src/utils/classification';
import { validateQuotePresence } from '../src/utils/quoteValidator';

describe('classification & semantic support rules (Check A + Check B)', () => {
  it('classifies confirmed requirements only when quote exists AND semantic support is SUPPORTED (TEST 2)', () => {
    const request =
      'Build a modern e-commerce website for my clothing business. Customers should be able to browse products and purchase them. I need it ASAP. I will provide the product images.';
    const quote = 'I will provide the product images.';
    const checkA = validateQuotePresence(request, quote);

    const req = buildVerifiedRequirement({
      id: 'req-img',
      title: 'Client provides product images',
      description: 'The client will supply the product imagery.',
      category: 'RESPONSIBILITY',
      sourceQuote: quote,
      quotePresent: checkA.present,
      quoteMatchType: checkA.matchType,
      proposedClassification: 'CONFIRMED',
      semanticSupport: 'SUPPORTED',
      supportExplanation: 'Directly stated by the client.',
      unsupportedAssumptions: [],
      uncertaintyLevel: 'LOW',
    });

    expect(req.classification).toBe('CONFIRMED');
    expect(req.unsupportedInterpretation).toBe(false);
    expect(isRequirementInConfirmedScope(req)).toBe(true);
  });

  it('flags unsupported interpretation when quote exists but does not establish mandatory registration (TEST 4)', () => {
    const request = 'Customers can purchase products.';
    const quote = 'Customers can purchase products.';
    const checkA = validateQuotePresence(request, quote);

    const req = buildVerifiedRequirement({
      id: 'req-reg',
      title: 'Customers must register before purchasing',
      description: 'Mandatory account registration prior to checkout.',
      category: 'FUNCTIONAL',
      sourceQuote: quote,
      quotePresent: checkA.present,
      quoteMatchType: checkA.matchType,
      proposedClassification: 'CONFIRMED',
      semanticSupport: 'UNSUPPORTED',
      supportExplanation:
        'The quote allows purchasing products, which does not establish mandatory registration (guest checkout is equally plausible).',
      unsupportedAssumptions: ['Mandatory customer registration'],
      uncertaintyLevel: 'LOW',
    });

    expect(req.quotePresent).toBe(true);
    expect(req.unsupportedInterpretation).toBe(true);
    expect(req.classification).not.toBe('CONFIRMED');
    expect(isRequirementInConfirmedScope(req)).toBe(false);
  });

  it('never confirms a requirement if Check A quote validation fails (TEST 6)', () => {
    const outcome = resolveClassification({
      sourceQuote: 'Must launch on May 1st',
      quotePresent: false,
      proposedClassification: 'CONFIRMED',
      semanticSupport: 'SUPPORTED',
      uncertaintyLevel: 'LOW',
    });

    expect(outcome.classification).toBe('UNCLEAR');
    expect(outcome.unsupportedInterpretation).toBe(true);
  });

  it('keeps uncertain semantic support out of CONFIRMED until human review', () => {
    const outcome = resolveClassification({
      sourceQuote: 'Build a simple, attractive and fast mobile application.',
      quotePresent: true,
      proposedClassification: 'CONFIRMED',
      semanticSupport: 'UNCERTAIN',
      uncertaintyLevel: 'HIGH',
    });

    expect(outcome.classification).toBe('UNCLEAR');
    expect(outcome.evidenceWarning).toContain('human confirmation');
  });

  it('records explicit human approval separately from original evidence (TEST 9)', () => {
    const req = buildVerifiedRequirement({
      id: 'req-human',
      title: 'Guest checkout supported',
      description: 'Allow checkout without mandatory registration.',
      category: 'FUNCTIONAL',
      sourceQuote: 'Customers can purchase products.',
      quotePresent: true,
      quoteMatchType: 'EXACT',
      proposedClassification: 'UNCLEAR',
      semanticSupport: 'UNCERTAIN',
      supportExplanation: 'Clarified with client.',
      unsupportedAssumptions: [],
      uncertaintyLevel: 'MEDIUM',
    });

    expect(isRequirementInConfirmedScope(req)).toBe(false);

    const approved = {
      ...req,
      reviewStatus: 'APPROVED' as const,
      humanApproved: true,
    };

    expect(isRequirementInConfirmedScope(approved)).toBe(true);
    expect(approved.humanApproved).toBe(true);
    expect(approved.classification).toBe('UNCLEAR');
  });
});
