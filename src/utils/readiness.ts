import type { ProjectAnalysis, ReadinessResult } from '../types';
import { isRequirementInConfirmedScope } from './classification';

const ESTIMATION_DISCLAIMER =
  'Ready for estimation does not mean Ready for development.';

/**
 * Deterministic Project Readiness evaluator.
 * Evaluates BLOCKED / NEEDS_CLARIFICATION / READY_FOR_ESTIMATION strictly from
 * verified evidence, unsupported warnings, missing decisions, and review status.
 * Never delegates the verdict to an LLM.
 */
export function evaluateReadiness(analysis: ProjectAnalysis): ReadinessResult {
  const unresolvedBlockers: string[] = [];

  const activeUnsupported = analysis.requirements.filter(
    (req) =>
      req.unsupportedInterpretation &&
      req.reviewStatus !== 'REJECTED' &&
      req.reviewStatus !== 'DEFERRED' &&
      !req.humanApproved
  );

  for (const item of activeUnsupported) {
    unresolvedBlockers.push(
      `Unsupported or unverified interpretation: "${item.title}"`
    );
  }

  const blockingMissing = analysis.missingDecisions.filter(
    (decision) => !decision.resolved && decision.impact === 'BLOCKER'
  );
  for (const decision of blockingMissing) {
    unresolvedBlockers.push(`Blocker decision missing: ${decision.title}`);
  }

  const blockingQuestions = analysis.clarificationQuestions.filter(
    (q) => q.status === 'OPEN' && q.priority === 'BLOCKER'
  );
  for (const q of blockingQuestions) {
    unresolvedBlockers.push(`Blocker question open: ${q.question}`);
  }

  const confirmedScopeItems = analysis.requirements.filter(
    isRequirementInConfirmedScope
  );

  if (confirmedScopeItems.length === 0) {
    unresolvedBlockers.push(
      'No verified or human-approved requirements exist in confirmed scope.'
    );
  }

  if (unresolvedBlockers.length > 0) {
    return {
      verdict: 'BLOCKED',
      reason:
        confirmedScopeItems.length === 0
          ? 'Essential scope could not be confirmed from verified evidence or human approval.'
          : `${unresolvedBlockers.length} critical blocker${
              unresolvedBlockers.length === 1 ? '' : 's'
            } or unsupported interpretation${
              unresolvedBlockers.length === 1 ? '' : 's'
            } must be resolved before estimation.`,
      unresolvedBlockers,
      recommendedAction:
        activeUnsupported.length > 0
          ? 'Review, edit, approve, or reject all flagged unsupported interpretations first, then resolve blocker questions.'
          : 'Clarify blocker decisions with the client or record explicit scope assumptions.',
      disclaimer: ESTIMATION_DISCLAIMER,
    };
  }

  const openUnclearRequirements = analysis.requirements.filter(
    (req) =>
      req.classification === 'UNCLEAR' &&
      req.reviewStatus === 'OPEN' &&
      !req.humanApproved
  );

  const openHighOrMediumMissing = analysis.missingDecisions.filter(
    (d) => !d.resolved && (d.impact === 'HIGH' || d.impact === 'MEDIUM')
  );

  const openHighOrMediumQuestions = analysis.clarificationQuestions.filter(
    (q) =>
      q.status === 'OPEN' && (q.priority === 'HIGH' || q.priority === 'MEDIUM')
  );

  const openCount =
    openUnclearRequirements.length +
    openHighOrMediumMissing.length +
    openHighOrMediumQuestions.length;

  if (openCount > 0) {
    return {
      verdict: 'NEEDS_CLARIFICATION',
      reason: `A verified starting scope exists (${confirmedScopeItems.length} confirmed item${
        confirmedScopeItems.length === 1 ? '' : 's'
      }), but ${openUnclearRequirements.length} unclear requirement${
        openUnclearRequirements.length === 1 ? '' : 's'
      }, ${openHighOrMediumMissing.length} missing decision${
        openHighOrMediumMissing.length === 1 ? '' : 's'
      }, and ${openHighOrMediumQuestions.length} open client question${
        openHighOrMediumQuestions.length === 1 ? '' : 's'
      } remain.`,
      unresolvedBlockers: [],
      recommendedAction:
        'Send the prioritized clarification questions to the client or review unclear items before committing to a fixed quote.',
      disclaimer: ESTIMATION_DISCLAIMER,
    };
  }

  return {
    verdict: 'READY_FOR_ESTIMATION',
    reason: `All critical scope items are backed by verified evidence or explicit human approval (${confirmedScopeItems.length} confirmed item${
      confirmedScopeItems.length === 1 ? '' : 's'
    }) with no unresolved blocker or high-priority gaps.`,
    unresolvedBlockers: [],
    recommendedAction:
      'Proceed to rough-order estimation and share the editable brief with the client for final sign-off before development begins.',
    disclaimer: ESTIMATION_DISCLAIMER,
  };
}
