import type {
  Classification,
  QuoteMatchType,
  Requirement,
  RequirementCategory,
  SemanticSupportStatus,
  UncertaintyLevel,
} from '../types';

export interface ClassificationInput {
  id: string;
  title: string;
  description: string;
  category: RequirementCategory;
  sourceQuote: string;
  quotePresent: boolean;
  quoteMatchType: QuoteMatchType;
  proposedClassification: Classification;
  semanticSupport: SemanticSupportStatus;
  supportExplanation: string;
  unsupportedAssumptions: string[];
  uncertaintyLevel: UncertaintyLevel;
  notes?: string;
}

export interface ClassificationOutcome {
  classification: Classification;
  unsupportedInterpretation: boolean;
  evidenceWarning: string | null;
}

/**
 * Deterministic classification engine combining Check A (quote presence)
 * and Check B (semantic support) while guaranteeing that unverified or
 * unsupported interpretations are never silently marked CONFIRMED.
 */
export function resolveClassification(
  input: Pick<
    ClassificationInput,
    | 'sourceQuote'
    | 'quotePresent'
    | 'proposedClassification'
    | 'semanticSupport'
    | 'uncertaintyLevel'
  >
): ClassificationOutcome {
  const hasQuoteText = input.sourceQuote.trim().length > 0;

  if (input.proposedClassification === 'MISSING' && !hasQuoteText) {
    return {
      classification: 'MISSING',
      unsupportedInterpretation: false,
      evidenceWarning: null,
    };
  }

  if (!hasQuoteText) {
    return {
      classification:
        input.proposedClassification === 'MISSING' ? 'MISSING' : 'UNCLEAR',
      unsupportedInterpretation: input.proposedClassification === 'CONFIRMED',
      evidenceWarning:
        input.proposedClassification === 'CONFIRMED'
          ? 'No source quotation was provided to verify this requirement.'
          : null,
    };
  }

  if (!input.quotePresent) {
    return {
      classification: 'UNCLEAR',
      unsupportedInterpretation: true,
      evidenceWarning:
        'Cited source quotation does not appear in the original client request.',
    };
  }

  if (input.semanticSupport === 'UNSUPPORTED') {
    return {
      classification: 'UNCLEAR',
      unsupportedInterpretation: true,
      evidenceWarning:
        'Source quotation exists in the request, but does not establish this requirement.',
    };
  }

  if (input.semanticSupport === 'UNCERTAIN') {
    return {
      classification: 'UNCLEAR',
      unsupportedInterpretation: false,
      evidenceWarning:
        input.uncertaintyLevel === 'HIGH'
          ? 'High semantic uncertainty: human confirmation required before entering scope.'
          : 'Semantic support is uncertain and requires human verification.',
    };
  }

  if (input.proposedClassification === 'UNCLEAR') {
    return {
      classification: 'UNCLEAR',
      unsupportedInterpretation: false,
      evidenceWarning: null,
    };
  }

  if (input.proposedClassification === 'MISSING') {
    return {
      classification: 'MISSING',
      unsupportedInterpretation: false,
      evidenceWarning: null,
    };
  }

  return {
    classification: 'CONFIRMED',
    unsupportedInterpretation: false,
    evidenceWarning: null,
  };
}

/**
 * Builds a complete Requirement record with deterministic evidence rules applied.
 */
export function buildVerifiedRequirement(
  input: ClassificationInput
): Requirement {
  const outcome = resolveClassification(input);

  return {
    id: input.id,
    title: input.title,
    description: input.description,
    category: input.category,
    sourceQuote: input.sourceQuote,
    quotePresent: input.quotePresent,
    quoteMatchType: input.quoteMatchType,
    semanticSupport: input.semanticSupport,
    supportExplanation: input.supportExplanation,
    unsupportedAssumptions: input.unsupportedAssumptions,
    uncertaintyLevel: input.uncertaintyLevel,
    unsupportedInterpretation: outcome.unsupportedInterpretation,
    evidenceWarning: outcome.evidenceWarning,
    aiProposedClassification: input.proposedClassification,
    classification: outcome.classification,
    reviewStatus: 'OPEN',
    humanApproved: false,
    humanEdited: false,
    notes: input.notes ?? '',
  };
}

/**
 * Determines whether a requirement is eligible to enter confirmed project scope
 * and the final brief.
 *
 * Core Principle: Nothing enters confirmed scope without verified supporting
 * evidence OR explicit human approval (excluding rejected/deferred items).
 */
export function isRequirementInConfirmedScope(req: Requirement): boolean {
  if (req.reviewStatus === 'REJECTED' || req.reviewStatus === 'DEFERRED') {
    return false;
  }

  if (req.humanApproved || req.reviewStatus === 'APPROVED') {
    return true;
  }

  return (
    req.classification === 'CONFIRMED' &&
    req.quotePresent &&
    req.semanticSupport === 'SUPPORTED' &&
    !req.unsupportedInterpretation
  );
}
