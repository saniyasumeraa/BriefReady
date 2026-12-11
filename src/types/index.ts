export type Classification = 'CONFIRMED' | 'UNCLEAR' | 'MISSING';

export type ReviewStatus = 'OPEN' | 'APPROVED' | 'REJECTED' | 'DEFERRED';

export type SemanticSupportStatus =
  | 'SUPPORTED'
  | 'UNSUPPORTED'
  | 'UNCERTAIN'
  | 'NOT_APPLICABLE';

export type UncertaintyLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type Priority = 'BLOCKER' | 'HIGH' | 'MEDIUM' | 'LOW';

export type QuestionStatus = 'OPEN' | 'ANSWERED' | 'DEFERRED';

export type ReadinessVerdict =
  | 'BLOCKED'
  | 'NEEDS_CLARIFICATION'
  | 'READY_FOR_ESTIMATION';

export type RequirementCategory =
  | 'GOAL'
  | 'FUNCTIONAL'
  | 'PAGE'
  | 'DELIVERABLE'
  | 'CONSTRAINT'
  | 'TIMELINE'
  | 'RESPONSIBILITY'
  | 'CONTENT'
  | 'ACCEPTANCE'
  | 'OTHER';

export type QuoteMatchType = 'EXACT' | 'NORMALIZED' | 'NOT_FOUND';

export interface Requirement {
  id: string;
  title: string;
  description: string;
  category: RequirementCategory;
  sourceQuote: string;
  quotePresent: boolean;
  quoteMatchType: QuoteMatchType;
  semanticSupport: SemanticSupportStatus;
  supportExplanation: string;
  unsupportedAssumptions: string[];
  uncertaintyLevel: UncertaintyLevel;
  unsupportedInterpretation: boolean;
  evidenceWarning: string | null;
  aiProposedClassification: Classification;
  classification: Classification;
  reviewStatus: ReviewStatus;
  humanApproved: boolean;
  humanEdited: boolean;
  notes: string;
}

export interface UnclearPhrase {
  id: string;
  phrase: string;
  quotePresent: boolean;
  issue: string;
  clarificationNeeded: string;
}

export interface MissingDecision {
  id: string;
  area: string;
  title: string;
  description: string;
  impact: Priority;
  resolved: boolean;
  resolutionNote: string;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  relatedGap: string;
  reason: string;
  decisionEnabled: string;
  priority: Priority;
  status: QuestionStatus;
  answer: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  description: string;
  sourceType: 'CONFIRMED_EVIDENCE' | 'HUMAN_APPROVED';
  sourceQuote: string;
  completed: boolean;
  requirementId?: string;
}

export interface UnresolvedDeliverable {
  id: string;
  title: string;
  reason: string;
  requirementId?: string;
}

export interface EditableBrief {
  projectTitle: string;
  executiveSummary: string;
  projectObjectives: string;
  projectScope: string;
  confirmedRequirements: string;
  functionalRequirements: string;
  nonFunctionalRequirements: string;
  deliverables: string;
  clientResponsibilities: string;
  developerResponsibilities: string;
  exclusions: string;
  assumptions: string;
  openQuestions: string;
  acceptanceCriteria: string;
  risksAndDependencies: string;
}

export interface ReadinessResult {
  verdict: ReadinessVerdict;
  reason: string;
  unresolvedBlockers: string[];
  recommendedAction: string;
  disclaimer: string;
}

export interface ProjectAnalysis {
  originalRequest: string;
  projectTitle?: string;
  projectOverview: string;
  requirements: Requirement[];
  unclearPhrases: UnclearPhrase[];
  missingDecisions: MissingDecision[];
  clarificationQuestions: ClarificationQuestion[];
  deliverables: DeliverableItem[];
  unresolvedDeliverables: UnresolvedDeliverable[];
  constraints: string[];
  responsibilities: string[];
  analyzedAt: string;
}
