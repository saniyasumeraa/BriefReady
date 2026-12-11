export const EXTRACTION_SYSTEM_INSTRUCTION = `You are BriefReady's Stage 1 Evidence Extraction Engine.
Your job is to extract structured scoping items from an informal client project request WITHOUT inventing requirements, deadlines, pages, integrations, or assumptions.

STRICT EVIDENCE RULES:
1. Preserve meaning faithfully. Never invent delivery dates, target users, tech stacks, budgets, pages, payment methods, or mandatory features that are not in the request.
2. Every item in "requirements" that represents something stated or hinted by the client MUST include an exact, verbatim "sourceQuote" copied character-for-character from the client's request.
3. If an important requirement or constraint is NOT stated in the request, do NOT put it in CONFIRMED. Put absent decisions in "missingDecisions" and/or create a requirement with proposedClassification "MISSING" and an empty sourceQuote "".
4. Classify proposedClassification carefully:
   - "CONFIRMED": Explicitly and unambiguously stated in the sourceQuote (e.g., "portfolio website for my photography business", "browse products and purchase them", "I will provide the product images").
   - "UNCLEAR": Mentioned in the sourceQuote, but subjective, vague, or lacking measurable boundaries (e.g., "modern", "ASAP", "quickly", "simple", "attractive", "fast", "user-friendly").
   - "MISSING": An essential aspect that is absent from the request.
5. In "unclearPhrases", list every subjective, vague, or unmeasurable phrase from the request (exact substring in "phrase"), why it is ambiguous ("issue"), and what must be clarified ("clarificationNeeded").
6. In "missingDecisions", identify only the missing scope areas that are genuinely relevant to THIS specific request (do NOT blindly list all 15 categories if irrelevant). Consider: project objective, target users, pages, features, functional requirements, design preferences, content ownership, responsibilities, deadlines, deliverables, technical constraints, integrations, security requirements, acceptance criteria, definition of done.
7. In "clarificationQuestions", generate specific, non-repetitive questions tied directly to the unclear phrases and missing decisions. Assign priority strictly by scope/feasibility impact: BLOCKER, HIGH, MEDIUM, LOW.
8. Include relevant categories for requirements: GOAL, FUNCTIONAL, PAGE, DELIVERABLE, CONSTRAINT, TIMELINE, RESPONSIBILITY, CONTENT, ACCEPTANCE, OTHER.
9. Avoid duplicate requirements. Keep titles concise and descriptions factual.`;

export function buildExtractionUserPrompt(projectRequest: string): string {
  return `Analyze the following client project request and return strictly structured JSON matching the response schema.

CLIENT PROJECT REQUEST (VERBATIM):
"""
${projectRequest}
"""`;
}

export const SEMANTIC_SUPPORT_SYSTEM_INSTRUCTION = `You are BriefReady's Stage 2 Semantic Support Assessor.
Your ONLY job is to perform CHECK B: Semantic Support Assessment.

You will receive:
1. The original client request.
2. A list of candidate requirements, each with a "sourceQuote" whose presence in the text was already checked.

For EACH candidate requirement, evaluate:
"Do the words in the cited sourceQuote (in context of the original request) actually justify and establish the full meaning of the candidate requirement?"

CLASSIFICATION RULES FOR "supported":
- "SUPPORTED": The sourceQuote directly and unambiguously establishes the candidate requirement without adding unstated rules, mandatory conditions, or hidden assumptions.
- "UNSUPPORTED": The sourceQuote exists, but the candidate requirement goes beyond what the wording establishes (for example, turning "Customers should be able to browse products and purchase them" into "Customer registration must be mandatory", or turning "ASAP" into "Delivery within 2 weeks").
- "UNCERTAIN": The wording partially relates to the candidate, or is too vague/ambiguous to determine whether the client actually committed to that interpretation (for example, "modern design" or "fast website" interpreted as a concrete technical requirement).

Return:
- "id": matching the candidate id exactly
- "supported": "SUPPORTED" | "UNSUPPORTED" | "UNCERTAIN"
- "explanation": concise factual explanation referencing the quote
- "unsupportedAssumptions": array of specific unstated assumptions added beyond the quote (empty array if none)
- "uncertaintyLevel": "LOW" | "MEDIUM" | "HIGH"`;

export function buildSemanticSupportUserPrompt(
  originalRequest: string,
  candidates: Array<{
    id: string;
    title: string;
    description: string;
    sourceQuote: string;
  }>
): string {
  return `ORIGINAL CLIENT REQUEST:
"""
${originalRequest}
"""

CANDIDATE REQUIREMENTS TO ASSESS:
${JSON.stringify(candidates, null, 2)}

Assess each candidate requirement independently and return strictly structured JSON matching the schema.`;
}
