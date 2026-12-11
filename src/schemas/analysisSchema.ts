import { z } from 'zod';

export const MIN_REQUEST_LENGTH = 5;
export const MAX_REQUEST_LENGTH = 15000;

export const AnalyzeRequestInputSchema = z.object({
  projectRequest: z
    .string()
    .trim()
    .min(
      MIN_REQUEST_LENGTH,
      `Please enter at least ${MIN_REQUEST_LENGTH} characters describing the project request.`
    )
    .max(
      MAX_REQUEST_LENGTH,
      `Project request cannot exceed ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`
    ),
});

export const RequirementCategorySchema = z.enum([
  'GOAL',
  'FUNCTIONAL',
  'PAGE',
  'DELIVERABLE',
  'CONSTRAINT',
  'TIMELINE',
  'RESPONSIBILITY',
  'CONTENT',
  'ACCEPTANCE',
  'OTHER',
]);

export const ClassificationSchema = z.enum(['CONFIRMED', 'UNCLEAR', 'MISSING']);

export const PrioritySchema = z.enum(['BLOCKER', 'HIGH', 'MEDIUM', 'LOW']);

export const SemanticSupportStatusSchema = z.enum([
  'SUPPORTED',
  'UNSUPPORTED',
  'UNCERTAIN',
]);

export const UncertaintyLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

export const ExtractedRequirementSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  category: RequirementCategorySchema,
  sourceQuote: z.string(),
  proposedClassification: ClassificationSchema,
  notes: z.string().default(''),
});

export const ExtractedUnclearPhraseSchema = z.object({
  id: z.string().trim().min(1),
  phrase: z.string().trim().min(1),
  issue: z.string().trim().min(1),
  clarificationNeeded: z.string().trim().min(1),
});

export const ExtractedMissingDecisionSchema = z.object({
  id: z.string().trim().min(1),
  area: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  impact: PrioritySchema,
});

export const ExtractedQuestionSchema = z.object({
  id: z.string().trim().min(1),
  question: z.string().trim().min(1),
  relatedGap: z.string().trim().min(1),
  reason: z.string().trim().min(1),
  decisionEnabled: z.string().trim().min(1),
  priority: PrioritySchema,
});

export const AiExtractionResponseSchema = z.object({
  projectTitle: z.string().trim().optional().default(''),
  projectOverview: z.string().trim().min(1),
  requirements: z.array(ExtractedRequirementSchema),
  unclearPhrases: z.array(ExtractedUnclearPhraseSchema),
  missingDecisions: z.array(ExtractedMissingDecisionSchema),
  clarificationQuestions: z.array(ExtractedQuestionSchema),
  constraints: z.array(z.string().trim().min(1)),
  responsibilities: z.array(z.string().trim().min(1)),
});

export const SemanticSupportAssessmentCandidateSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  sourceQuote: z.string().trim().min(1),
});

export const AssessSupportInputSchema = z.object({
  originalRequest: z
    .string()
    .trim()
    .min(MIN_REQUEST_LENGTH)
    .max(MAX_REQUEST_LENGTH),
  candidates: z.array(SemanticSupportAssessmentCandidateSchema).min(1).max(60),
});

export const SemanticSupportAssessmentItemSchema = z.object({
  id: z.string().trim().min(1),
  supported: SemanticSupportStatusSchema,
  explanation: z.string().trim().min(1),
  unsupportedAssumptions: z.array(z.string().trim().min(1)),
  uncertaintyLevel: UncertaintyLevelSchema,
});

export const AiSemanticSupportResponseSchema = z.object({
  assessments: z.array(SemanticSupportAssessmentItemSchema),
});

export type AiExtractionResponse = z.infer<typeof AiExtractionResponseSchema>;
export type AiSemanticSupportResponse = z.infer<
  typeof AiSemanticSupportResponseSchema
>;
