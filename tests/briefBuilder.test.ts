import { describe, expect, it } from 'vitest';
import {
  AiExtractionResponseSchema,
  AnalyzeRequestInputSchema,
} from '../src/schemas/analysisSchema';
import type { ProjectAnalysis } from '../src/types';
import {
  BRIEF_SECTION_DEFINITIONS,
  buildEditableBrief,
  deriveDeliverablesFromRequirements,
  formatFullBriefForCopy,
} from '../src/utils/briefBuilder';
import { buildVerifiedRequirement } from '../src/utils/classification';
import { evaluateReadiness } from '../src/utils/readiness';

describe('briefBuilder & input/schema validation', () => {
  it('rejects empty project requests with validation error (TEST 7)', () => {
    const result = AnalyzeRequestInputSchema.safeParse({ projectRequest: '   ' });
    expect(result.success).toBe(false);
  });

  it('rejects malformed AI extraction responses via strict Zod schema', () => {
    const badOutput = { projectOverview: '', requirements: 'not-an-array' };
    const result = AiExtractionResponseSchema.safeParse(badOutput);
    expect(result.success).toBe(false);
  });

  it('includes only supported or human-approved items in deliverables and 15-section brief (TEST 5, 10 & G)', () => {
    const confirmedReq = buildVerifiedRequirement({
      id: 'req-1',
      title: 'Business Website',
      description: 'Create a website for the client business.',
      category: 'DELIVERABLE',
      sourceQuote: 'Create a website for my business.',
      quotePresent: true,
      quoteMatchType: 'EXACT',
      proposedClassification: 'CONFIRMED',
      semanticSupport: 'SUPPORTED',
      supportExplanation: 'Explicitly requested.',
      unsupportedAssumptions: [],
      uncertaintyLevel: 'LOW',
    });

    const unsupportedReq = buildVerifiedRequirement({
      id: 'req-2',
      title: 'Launch within 14 days',
      description: 'Hard 2-week deadline.',
      category: 'TIMELINE',
      sourceQuote: 'Create a website for my business.',
      quotePresent: true,
      quoteMatchType: 'EXACT',
      proposedClassification: 'CONFIRMED',
      semanticSupport: 'UNSUPPORTED',
      supportExplanation: 'No deadline mentioned in original request.',
      unsupportedAssumptions: ['Invented 14-day deadline'],
      uncertaintyLevel: 'LOW',
    });

    const humanApprovedReq = {
      ...buildVerifiedRequirement({
        id: 'req-4',
        title: 'Contact form on homepage',
        description: 'Human-approved assumption after client call.',
        category: 'FUNCTIONAL',
        sourceQuote: 'Create a website for my business.',
        quotePresent: true,
        quoteMatchType: 'EXACT',
        proposedClassification: 'UNCLEAR',
        semanticSupport: 'UNCERTAIN',
        supportExplanation: 'Clarified in follow-up.',
        unsupportedAssumptions: [],
        uncertaintyLevel: 'MEDIUM',
      }),
      reviewStatus: 'APPROVED' as const,
      humanApproved: true,
    };

    const missingReq = buildVerifiedRequirement({
      id: 'req-3',
      title: 'Payment Integration',
      description: 'Online payments not mentioned.',
      category: 'FUNCTIONAL',
      sourceQuote: '',
      quotePresent: false,
      quoteMatchType: 'NOT_FOUND',
      proposedClassification: 'MISSING',
      semanticSupport: 'NOT_APPLICABLE',
      supportExplanation: 'Missing.',
      unsupportedAssumptions: [],
      uncertaintyLevel: 'LOW',
    });

    const goalReq = buildVerifiedRequirement({
      id: 'req-goal',
      title: 'Clothing Store Purpose',
      description: 'The site is for a clothing store.',
      category: 'GOAL',
      sourceQuote: 'for my clothing store',
      quotePresent: true,
      quoteMatchType: 'EXACT',
      proposedClassification: 'CONFIRMED',
      semanticSupport: 'SUPPORTED',
      supportExplanation: 'The business purpose is explicit.',
      unsupportedAssumptions: [],
      uncertaintyLevel: 'LOW',
    });

    const { deliverables, unresolvedDeliverables } =
      deriveDeliverablesFromRequirements([
        confirmedReq,
        unsupportedReq,
        humanApprovedReq,
        missingReq,
        goalReq,
      ]);

    expect(deliverables).toHaveLength(2);
    expect(deliverables.map((d) => d.title)).toEqual([
      'Business Website',
      'Contact form on homepage',
    ]);
    expect(unresolvedDeliverables).toHaveLength(1);
    expect(unresolvedDeliverables[0].title).toBe('Payment Integration');

    const analysis: ProjectAnalysis = {
      originalRequest: 'Create a website for my business.',
      projectTitle: 'Business Website Build',
      projectOverview: 'Website for the client business.',
      requirements: [confirmedReq, unsupportedReq, humanApprovedReq, missingReq, goalReq],
      unclearPhrases: [],
      missingDecisions: [
        {
          id: 'm-deadline',
          area: 'Deadline',
          title: 'Target launch date',
          description: 'No delivery timeline specified.',
          impact: 'HIGH',
          resolved: false,
          resolutionNote: '',
        },
      ],
      clarificationQuestions: [],
      deliverables,
      unresolvedDeliverables,
      constraints: ['Build a modern website', 'Launch it quickly'],
      responsibilities: [],
      analyzedAt: '2026-12-10T16:00:00.000Z',
    };

    const readiness = evaluateReadiness(analysis);
    const brief = buildEditableBrief(analysis, readiness);
    const fullText = formatFullBriefForCopy(brief, analysis.originalRequest);

    expect(BRIEF_SECTION_DEFINITIONS).toHaveLength(15);
    expect(brief.projectTitle).toBe('Business Website Build');
    expect(brief.confirmedRequirements).toContain('Business Website');
    expect(brief.confirmedRequirements).toContain('[Confirmed Client Evidence]');
    expect(brief.confirmedRequirements).not.toContain('Launch within 14 days');
    expect(brief.exclusions).toContain('Launch within 14 days');
    expect(brief.assumptions).toContain('[Human-Approved Assumption]');
    expect(brief.nonFunctionalRequirements).toContain('To be confirmed');
    expect(brief.nonFunctionalRequirements).not.toContain('Build a modern website');
    expect(brief.nonFunctionalRequirements).not.toContain('Launch it quickly');
    expect(brief.risksAndDependencies).toContain('Unverified AI-Extracted Constraint');
    expect(brief.deliverables).not.toContain('Clothing Store Purpose');
    expect(brief.openQuestions).toContain('Target launch date');
    expect(brief.acceptanceCriteria).toContain('To be confirmed');
    expect(fullText).toContain('Original Client Request (Verbatim)');
  });
});
