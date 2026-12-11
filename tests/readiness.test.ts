import { describe, expect, it } from 'vitest';
import type { ProjectAnalysis } from '../src/types';
import { buildVerifiedRequirement } from '../src/utils/classification';
import { evaluateReadiness } from '../src/utils/readiness';

function createBaseAnalysis(): ProjectAnalysis {
  const confirmedReq = buildVerifiedRequirement({
    id: 'req-1',
    title: 'Photography portfolio website',
    description: 'Build a portfolio website for the photography business.',
    category: 'GOAL',
    sourceQuote: 'Build a portfolio website for my photography business.',
    quotePresent: true,
    quoteMatchType: 'EXACT',
    proposedClassification: 'CONFIRMED',
    semanticSupport: 'SUPPORTED',
    supportExplanation: 'Explicitly stated.',
    unsupportedAssumptions: [],
    uncertaintyLevel: 'LOW',
  });

  return {
    originalRequest: 'Build a portfolio website for my photography business.',
    projectOverview: 'Portfolio website for a photography business.',
    requirements: [confirmedReq],
    unclearPhrases: [],
    missingDecisions: [],
    clarificationQuestions: [],
    deliverables: [],
    unresolvedDeliverables: [],
    constraints: [],
    responsibilities: [],
    analyzedAt: '2026-12-10T16:00:00.000Z',
  };
}

describe('readiness (Deterministic Project Readiness Rules)', () => {
  it('returns BLOCKED when an unresolved unsupported interpretation exists', () => {
    const analysis = createBaseAnalysis();
    analysis.requirements.push(
      buildVerifiedRequirement({
        id: 'req-bad',
        title: 'Mandatory user login',
        description: 'Require accounts.',
        category: 'FUNCTIONAL',
        sourceQuote: 'portfolio website',
        quotePresent: true,
        quoteMatchType: 'EXACT',
        proposedClassification: 'CONFIRMED',
        semanticSupport: 'UNSUPPORTED',
        supportExplanation: 'Unsupported.',
        unsupportedAssumptions: ['Mandatory login'],
        uncertaintyLevel: 'LOW',
      })
    );

    const readiness = evaluateReadiness(analysis);
    expect(readiness.verdict).toBe('BLOCKED');
    expect(readiness.unresolvedBlockers.length).toBeGreaterThan(0);
  });

  it('returns BLOCKED when a BLOCKER missing decision or BLOCKER question is open', () => {
    const analysis = createBaseAnalysis();
    analysis.missingDecisions.push({
      id: 'm-1',
      area: 'Pages',
      title: 'Required site pages',
      description: 'Number and type of pages not specified.',
      impact: 'BLOCKER',
      resolved: false,
      resolutionNote: '',
    });

    const readiness = evaluateReadiness(analysis);
    expect(readiness.verdict).toBe('BLOCKED');
  });

  it('returns NEEDS_CLARIFICATION when a starting scope exists but HIGH/MEDIUM gaps remain', () => {
    const analysis = createBaseAnalysis();
    analysis.missingDecisions.push({
      id: 'm-1',
      area: 'Pages',
      title: 'Required pages',
      description: 'Pages not specified.',
      impact: 'HIGH',
      resolved: false,
      resolutionNote: '',
    });

    const readiness = evaluateReadiness(analysis);
    expect(readiness.verdict).toBe('NEEDS_CLARIFICATION');
  });

  it('returns READY_FOR_ESTIMATION once blockers and high/medium gaps are resolved, with disclaimer', () => {
    const analysis = createBaseAnalysis();
    analysis.missingDecisions.push({
      id: 'm-1',
      area: 'Pages',
      title: 'Required pages',
      description: 'Home, Gallery, Contact.',
      impact: 'HIGH',
      resolved: true,
      resolutionNote: 'Client confirmed 3 pages.',
    });

    const readiness = evaluateReadiness(analysis);
    expect(readiness.verdict).toBe('READY_FOR_ESTIMATION');
    expect(readiness.disclaimer).toBe(
      'Ready for estimation does not mean Ready for development.'
    );
  });
});
