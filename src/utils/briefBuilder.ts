import type {
  ClarificationQuestion,
  DeliverableItem,
  EditableBrief,
  ProjectAnalysis,
  ReadinessResult,
  Requirement,
  UnresolvedDeliverable,
} from '../types';
import { isRequirementInConfirmedScope } from './classification';

const DELIVERABLE_CATEGORIES = new Set(['DELIVERABLE', 'PAGE', 'FUNCTIONAL']);

/**
 * Derives deliverables checklist items strictly from confirmed or human-approved
 * requirements, separating unresolved deliverable candidates so missing
 * decisions never enter committed deliverables.
 */
export function deriveDeliverablesFromRequirements(
  requirements: Requirement[],
  existingDeliverables: DeliverableItem[] = []
): {
  deliverables: DeliverableItem[];
  unresolvedDeliverables: UnresolvedDeliverable[];
} {
  const completionByReqId = new Map<string, boolean>();
  for (const d of existingDeliverables) {
    if (d.requirementId) {
      completionByReqId.set(d.requirementId, d.completed);
    }
  }

  const manualDeliverables = existingDeliverables.filter(
    (d) => !d.requirementId
  );

  const deliverables: DeliverableItem[] = [];
  const unresolvedDeliverables: UnresolvedDeliverable[] = [];

  for (const req of requirements) {
    if (req.reviewStatus === 'REJECTED' || req.reviewStatus === 'DEFERRED') {
      continue;
    }

    const isDeliverableLike = DELIVERABLE_CATEGORIES.has(req.category);

    if (!isDeliverableLike) {
      continue;
    }

    if (isRequirementInConfirmedScope(req)) {
      const sourceType = req.humanApproved
        ? 'HUMAN_APPROVED'
        : 'CONFIRMED_EVIDENCE';
      deliverables.push({
        id: `deliv-${req.id}`,
        title: req.title,
        description: req.description,
        sourceType,
        sourceQuote: req.sourceQuote,
        completed: completionByReqId.get(req.id) ?? false,
        requirementId: req.id,
      });
    } else {
      unresolvedDeliverables.push({
        id: `unres-${req.id}`,
        title: req.title,
        reason:
          req.evidenceWarning ??
          (req.classification === 'MISSING'
            ? 'Missing decision — cannot enter deliverables until clarified or approved.'
            : 'Unclear scope — requires clarification or human approval.'),
        requirementId: req.id,
      });
    }
  }

  return {
    deliverables: [...deliverables, ...manualDeliverables],
    unresolvedDeliverables,
  };
}

/**
 * Formats an individual requirement for clipboard sharing with explicit
 * distinction between verified client evidence and human approval.
 */
export function formatRequirementForCopy(req: Requirement): string {
  const provenance = req.humanApproved
    ? '[Human-Approved]'
    : req.quotePresent && req.semanticSupport === 'SUPPORTED'
      ? '[Confirmed from Client Evidence]'
      : `[${req.classification} — Unverified]`;

  const lines = [
    `${req.title} ${provenance}`,
    `Category: ${req.category}`,
    `Description: ${req.description}`,
    req.sourceQuote
      ? `Original Evidence Quote: "${req.sourceQuote}" (${
          req.quotePresent ? 'Quote verified in request' : 'Quote NOT found'
        })`
      : 'Original Evidence Quote: None',
  ];

  if (req.unsupportedInterpretation) {
    lines.push(
      `Warning: Unsupported interpretation — ${req.supportExplanation || req.evidenceWarning || 'Requires review.'}`
    );
  }

  if (req.notes.trim()) {
    lines.push(`Reviewer Notes: ${req.notes.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Formats client clarification questions for copying into email or chat.
 */
export function formatQuestionsForCopy(
  questions: ClarificationQuestion[]
): string {
  if (questions.length === 0) {
    return 'No clarification questions generated.';
  }

  return questions
    .map((q, index) => {
      const lines = [
        `${index + 1}. [${q.priority}] (${q.status}) ${q.question}`,
        `   Related gap: ${q.relatedGap}`,
        `   Why it matters: ${q.reason}`,
      ];
      if (q.answer.trim()) {
        lines.push(`   Recorded answer: ${q.answer.trim()}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');
}

/**
 * Formats confirmed/approved deliverables checklist for copying.
 */
export function formatDeliverablesForCopy(
  deliverables: DeliverableItem[],
  unresolvedDeliverables: UnresolvedDeliverable[] = []
): string {
  const lines: string[] = ['DELIVERABLES CHECKLIST'];

  if (deliverables.length === 0) {
    lines.push('- No confirmed or human-approved deliverables yet.');
  } else {
    for (const item of deliverables) {
      const box = item.completed ? '[x]' : '[ ]';
      const tag =
        item.sourceType === 'HUMAN_APPROVED'
          ? '[Human-Approved]'
          : '[Confirmed Evidence]';
      lines.push(`${box} ${item.title} ${tag}`);
      if (item.description && item.description !== item.title) {
        lines.push(`    ${item.description}`);
      }
    }
  }

  if (unresolvedDeliverables.length > 0) {
    lines.push('', 'UNRESOLVED DELIVERABLES (To be confirmed)');
    for (const u of unresolvedDeliverables) {
      lines.push(`- [?] ${u.title} — ${u.reason}`);
    }
  }

  return lines.join('\n');
}

function deriveProjectTitle(analysis: ProjectAnalysis): string {
  if (analysis.projectTitle && analysis.projectTitle.trim()) {
    return analysis.projectTitle.trim();
  }
  const goal = analysis.requirements.find(
    (r) => r.category === 'GOAL' && isRequirementInConfirmedScope(r)
  );
  if (goal) {
    return goal.title;
  }
  const firstSentence = analysis.projectOverview.split(/[.!?]/)[0]?.trim();
  if (firstSentence && firstSentence.length <= 72) {
    return firstSentence;
  }
  return 'Scoped Project Brief';
}

function formatRequirementProvenance(req: Requirement): string {
  if (req.humanApproved) {
    return req.humanEdited
      ? '[Human-Edited & Approved]'
      : '[Human-Approved Assumption]';
  }
  return '[Confirmed Client Evidence]';
}

/**
 * Generates a complete 15-section EditableBrief deterministically from
 * verified client evidence and human review decisions.
 * Never promotes unsupported assumptions into agreed requirements.
 */
export function buildEditableBrief(
  analysis: ProjectAnalysis,
  readiness: ReadinessResult
): EditableBrief {
  const confirmedScope = analysis.requirements.filter(
    isRequirementInConfirmedScope
  );

  const projectTitle = deriveProjectTitle(analysis);

  const objectiveItems = confirmedScope.filter((r) => r.category === 'GOAL');
  const projectObjectives =
    objectiveItems.length > 0
      ? objectiveItems
          .map(
            (r) =>
              `- ${r.title} ${formatRequirementProvenance(r)}: ${r.description}${
                r.sourceQuote ? ` [Quote: "${r.sourceQuote}"]` : ''
              }`
          )
          .join('\n')
      : `- ${analysis.projectOverview}`;

  const scopeSummaryLines: string[] = [
    `Readiness Verdict: ${readiness.verdict.replace(/_/g, ' ')}`,
    `Confirmed Scope Items: ${confirmedScope.length}`,
    `Unresolved / Open Items Excluded From Firm Scope: ${
      analysis.requirements.filter(
        (r) => !isRequirementInConfirmedScope(r) && r.reviewStatus !== 'REJECTED'
      ).length + analysis.missingDecisions.filter((d) => !d.resolved).length
    }`,
  ];
  if (confirmedScope.length > 0) {
    scopeSummaryLines.push(
      'In-Scope Summary:',
      ...confirmedScope.map((r) => `- ${r.title} ${formatRequirementProvenance(r)}`)
    );
  } else {
    scopeSummaryLines.push('- Firm scope: To be confirmed.');
  }

  const confirmedLines =
    confirmedScope.length > 0
      ? confirmedScope.map((req) => {
          const quotePart = req.sourceQuote
            ? ` — Quote: "${req.sourceQuote}"`
            : '';
          return `- ${req.title} ${formatRequirementProvenance(req)}: ${req.description}${quotePart}`;
        })
      : ['- To be confirmed (no verified or human-approved requirements yet).'];

  const functionalItems = confirmedScope.filter(
    (r) => r.category === 'FUNCTIONAL' || r.category === 'PAGE'
  );
  const functionalRequirements =
    functionalItems.length > 0
      ? functionalItems
          .map(
            (r) =>
              `- ${r.title} ${formatRequirementProvenance(r)}: ${r.description}${
                r.sourceQuote ? ` [Quote: "${r.sourceQuote}"]` : ''
              }`
          )
          .join('\n')
      : '- To be confirmed.';

  const nonFunctionalItems = confirmedScope.filter(
    (r) => r.category === 'CONSTRAINT' || r.category === 'TIMELINE'
  );
  const nonFunctionalLines: string[] = nonFunctionalItems.map(
    (c) =>
      `- ${c.title} ${formatRequirementProvenance(c)}: ${c.description}${
        c.sourceQuote ? ` [Quote: "${c.sourceQuote}"]` : ''
      }`
  );
  if (nonFunctionalLines.length === 0) {
    nonFunctionalLines.push(
      '- No verified non-functional requirements have been established. Performance, security, accessibility, and timeline targets: To be confirmed.'
    );
  }

  const deliverablesLines =
    analysis.deliverables.length > 0
      ? analysis.deliverables.map((d) => {
          const tag =
            d.sourceType === 'HUMAN_APPROVED'
              ? '[Human-Approved]'
              : '[Confirmed Evidence]';
          const quotePart = d.sourceQuote ? ` — Quote: "${d.sourceQuote}"` : '';
          return `- [${d.completed ? 'x' : ' '}] ${d.title} ${tag}${quotePart}`;
        })
      : ['- To be confirmed.'];

  const confirmedResp = confirmedScope.filter(
    (r) => r.category === 'RESPONSIBILITY' || r.category === 'CONTENT'
  );
  const clientRespLines: string[] = [];
  for (const r of confirmedResp) {
    clientRespLines.push(
      `- ${r.title} ${formatRequirementProvenance(r)}: ${r.description}${
        r.sourceQuote ? ` [Quote: "${r.sourceQuote}"]` : ''
      }`
    );
  }
  for (const rawResp of analysis.responsibilities) {
    if (
      !clientRespLines.some((line) =>
        line.toLowerCase().includes(rawResp.toLowerCase())
      )
    ) {
      clientRespLines.push(`- ${rawResp}`);
    }
  }
  if (clientRespLines.length === 0) {
    clientRespLines.push(
      '- Content, copy, branding assets, and timely feedback sign-off: To be confirmed.'
    );
  }

  const developerRespLines: string[] = [];
  if (confirmedScope.length > 0) {
    developerRespLines.push(
      '- Implement and verify all confirmed in-scope requirements listed in Section 5.',
      '- Flag any discovered scope ambiguities before making architectural or visual assumptions.'
    );
  } else {
    developerRespLines.push(
      '- Delivery responsibilities: To be confirmed once baseline scope is approved.'
    );
  }

  const excludedReqs = analysis.requirements.filter(
    (r) => r.reviewStatus === 'REJECTED' || r.reviewStatus === 'DEFERRED'
  );
  const exclusionLines: string[] = excludedReqs.map(
    (r) =>
      `- [${r.reviewStatus}] ${r.title}: Excluded from current scope (${
        r.notes || r.evidenceWarning || r.description
      })`
  );
  const unapprovedUnsupported = analysis.requirements.filter(
    (r) =>
      r.unsupportedInterpretation &&
      !r.humanApproved &&
      r.reviewStatus !== 'REJECTED' &&
      r.reviewStatus !== 'DEFERRED'
  );
  for (const u of unapprovedUnsupported) {
    exclusionLines.push(
      `- [Unverified / Excluded Until Approved] ${u.title}: Unsupported interpretation not established by client quote.`
    );
  }
  if (exclusionLines.length === 0) {
    exclusionLines.push(
      '- Anything not explicitly verified in Confirmed Requirements is excluded unless approved via change request.'
    );
  }

  const humanApprovedAssumptions = confirmedScope.filter((r) => r.humanApproved);
  const resolvedDecisions = analysis.missingDecisions.filter(
    (d) => d.resolved && d.resolutionNote.trim().length > 0
  );
  const assumptionLines: string[] = [
    ...humanApprovedAssumptions.map(
      (r) =>
        `- [Human-Approved Assumption] ${r.title}: ${r.description}${
          r.notes ? ` (Note: ${r.notes})` : ''
        }`
    ),
    ...resolvedDecisions.map(
      (d) => `- [Resolved Decision — ${d.area}] ${d.title}: ${d.resolutionNote}`
    ),
  ];
  if (assumptionLines.length === 0) {
    assumptionLines.push(
      '- No human-approved assumptions recorded yet. All unverified assumptions remain excluded.'
    );
  }

  const openDecisionsList = analysis.missingDecisions.filter((d) => !d.resolved);
  const openQuestionLines: string[] = [];
  for (const d of openDecisionsList) {
    openQuestionLines.push(
      `- [Missing Decision — ${d.impact}] ${d.area}: ${d.title} — To be confirmed (${d.description})`
    );
  }
  for (const [idx, q] of analysis.clarificationQuestions.entries()) {
    openQuestionLines.push(
      `${idx + 1}. [${q.priority}] (${q.status}) ${q.question}${
        q.answer.trim() ? `\n   Answer: ${q.answer.trim()}` : ''
      }`
    );
  }
  if (openQuestionLines.length === 0) {
    openQuestionLines.push('- No open clarification questions or missing decisions.');
  }

  const acceptanceItems = confirmedScope.filter(
    (r) => r.category === 'ACCEPTANCE'
  );
  const acceptanceCriteria =
    acceptanceItems.length > 0
      ? acceptanceItems
          .map(
            (a) =>
              `- ${a.title} ${formatRequirementProvenance(a)}: ${a.description}`
          )
          .join('\n')
      : '- Explicit acceptance criteria & definition of done: To be confirmed with client before development begins.';

  const riskLines: string[] = [
    `Readiness Status: ${readiness.verdict.replace(/_/g, ' ')} — ${readiness.reason}`,
    `Notice: ${readiness.disclaimer}`,
  ];
  for (const u of analysis.unclearPhrases) {
    riskLines.push(
      `- [Ambiguous Phrase] "${u.phrase}": ${u.issue} (Clarify: ${u.clarificationNeeded})`
    );
  }
  for (const candidate of analysis.constraints) {
    const alreadyCovered = analysis.unclearPhrases.some(
      (u) => u.phrase.toLowerCase() === candidate.toLowerCase()
    );
    if (!alreadyCovered) {
      riskLines.push(
        `- [Unverified AI-Extracted Constraint — Not Agreed Scope] "${candidate}": Confirm with the client before treating this as a requirement.`
      );
    }
  }
  for (const blocker of readiness.unresolvedBlockers) {
    riskLines.push(`- [Blocker] ${blocker}`);
  }

  return {
    projectTitle,
    executiveSummary: analysis.projectOverview,
    projectObjectives,
    projectScope: scopeSummaryLines.join('\n'),
    confirmedRequirements: confirmedLines.join('\n'),
    functionalRequirements,
    nonFunctionalRequirements: nonFunctionalLines.join('\n'),
    deliverables: deliverablesLines.join('\n'),
    clientResponsibilities: clientRespLines.join('\n'),
    developerResponsibilities: developerRespLines.join('\n'),
    exclusions: exclusionLines.join('\n'),
    assumptions: assumptionLines.join('\n'),
    openQuestions: openQuestionLines.join('\n'),
    acceptanceCriteria,
    risksAndDependencies: riskLines.join('\n'),
  };
}

export const BRIEF_SECTION_DEFINITIONS: Array<{
  key: keyof EditableBrief;
  number: string;
  title: string;
  hint: string;
}> = [
  {
    key: 'projectTitle',
    number: '01',
    title: 'Project Title',
    hint: 'Concise factual title grounded in the request.',
  },
  {
    key: 'executiveSummary',
    number: '02',
    title: 'Executive Summary',
    hint: 'Neutral summary reflecting strictly what the client wrote.',
  },
  {
    key: 'projectObjectives',
    number: '03',
    title: 'Project Objectives',
    hint: 'Verified business or product goals.',
  },
  {
    key: 'projectScope',
    number: '04',
    title: 'Project Scope',
    hint: 'Boundary summary separating confirmed scope from open gaps.',
  },
  {
    key: 'confirmedRequirements',
    number: '05',
    title: 'Confirmed Requirements',
    hint: 'Only verified client evidence or explicit human approvals.',
  },
  {
    key: 'functionalRequirements',
    number: '06',
    title: 'Functional Requirements',
    hint: 'Verified features, user actions, and pages.',
  },
  {
    key: 'nonFunctionalRequirements',
    number: '07',
    title: 'Non-Functional Requirements',
    hint: 'Constraints, performance, security, and timeline boundaries.',
  },
  {
    key: 'deliverables',
    number: '08',
    title: 'Deliverables',
    hint: 'Committed checklist items from confirmed or approved scope.',
  },
  {
    key: 'clientResponsibilities',
    number: '09',
    title: 'Client Responsibilities',
    hint: 'Assets, content, and decisions owned by the client.',
  },
  {
    key: 'developerResponsibilities',
    number: '10',
    title: 'Developer Responsibilities',
    hint: 'Builder execution and scope verification obligations.',
  },
  {
    key: 'exclusions',
    number: '11',
    title: 'Exclusions',
    hint: 'Rejected, deferred, or unverified items explicitly kept out of scope.',
  },
  {
    key: 'assumptions',
    number: '12',
    title: 'Assumptions (Human-Approved)',
    hint: 'Explicit human decisions distinguished from client evidence.',
  },
  {
    key: 'openQuestions',
    number: '13',
    title: 'Open Questions & Missing Decisions',
    hint: 'Unresolved gaps awaiting client clarification.',
  },
  {
    key: 'acceptanceCriteria',
    number: '14',
    title: 'Acceptance Criteria',
    hint: 'Measurable definition of done before build sign-off.',
  },
  {
    key: 'risksAndDependencies',
    number: '15',
    title: 'Risks & Dependencies',
    hint: 'Ambiguities, blockers, and readiness verdict notice.',
  },
];

/**
 * Formats the full 15-section EditableBrief into a clean, copy-ready markdown document.
 */
export function formatFullBriefForCopy(
  brief: EditableBrief,
  originalRequest?: string
): string {
  const sections: string[] = [
    `# ${brief.projectTitle || 'PROJECT SCOPING BRIEF (BriefReady)'}`,
    '',
  ];

  for (const def of BRIEF_SECTION_DEFINITIONS) {
    sections.push(`## ${def.number}. ${def.title}`);
    sections.push(brief[def.key]);
    sections.push('');
  }

  if (originalRequest && originalRequest.trim()) {
    sections.push(
      '---',
      '## Original Client Request (Verbatim)',
      `> ${originalRequest.trim().replace(/\n/g, '\n> ')}`
    );
  }

  return sections.join('\n');
}
