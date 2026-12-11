# BriefReady — Evidence-First Scoping Workbench

> *"Turn vague project requests into clear, reviewable briefs — without turning assumptions into commitments."*

**Core Principle:** Nothing should silently enter confirmed project scope without supporting evidence or explicit human approval.

**Participant:** Saniya Sumera · **Event:** We Code Coders — CodeEncoders Hackathon (Round 2: The Build)

---

## 1. Project Overview

BriefReady is an AI-assisted, evidence-first project scoping workbench built for freelancers, independent developers, student builders, and small software teams. Instead of behaving like a generic chatbot that invents pages, deadlines, and technical assumptions, BriefReady separates **what the client actually asked for** from **ambiguous wording**, **missing decisions**, and **unsupported interpretations**.

Product model: **`EVIDENCE → RISK → DECISION → READINESS`**

---

## 2. Problem Statement

Freelancers and small teams routinely receive informal project requests via chat or email—such as *"Build a modern e-commerce website for my clothing business. I need it ASAP."*—that omit pages, payment/shipping rules, content ownership, deadlines, and acceptance criteria. Guessing these details or letting an AI silently fill them in causes scope creep, misaligned expectations, and inaccurate estimates.

---

## 3. Solution

BriefReady turns a raw client request into a structured, human-reviewable brief through a two-stage verification pipeline:

1. **Preserve verbatim evidence:** Keeps the original client message visible and anchored.
2. **Verify quotes deterministically (Check A):** Confirms that every cited source quotation actually appears in the original request.
3. **Assess semantic support separately (Check B):** Evaluates whether the matched quotation genuinely justifies the proposed requirement without adding unstated rules.
4. **Classify & surface gaps:** Separates `CONFIRMED`, `UNCLEAR`, and `MISSING` items, flags `UNSUPPORTED INTERPRETATION` warnings separately, and generates prioritized client clarification questions.
5. **Compute readiness deterministically:** Uses TypeScript rules (never an LLM verdict) to evaluate `BLOCKED`, `NEEDS CLARIFICATION`, or `READY FOR ESTIMATION`.
6. **Produce an editable, copy-ready brief:** Outputs an editable 15-section brief and deliverables checklist strictly backed by verified evidence or explicit human approval.

---

## 4. Core Features

- **Request Input & Validation:** Large multiline input with character counter, empty/length validation, one-click example requests, and privacy notice.
- **Two-Stage AI + Deterministic Evidence Pipeline:**
  - Stage 1 (`/api/analyze`): Structured Gemini extraction + Zod validation + deterministic Check A quote-presence matching.
  - Stage 2 (`/api/assess-support`): Separate Gemini semantic-support check (Check B) with `SUPPORTED`, `UNSUPPORTED`, and `UNCERTAIN` outcomes.
- **Requirement Classification & Filtering:** `CONFIRMED` (green), `UNCLEAR` (amber), `MISSING` (neutral), plus a separate `UNSUPPORTED INTERPRETATION` red warning banner.
- **Human Review Workbench:** Inline editing, `Approve`, `Reject`, `Defer`, reviewer notes, and one-click semantic re-verification. Human approvals are labeled separately from client evidence.
- **Missing Decisions Tracker:** Tracks relevant unresolved project gaps with `BLOCKER` / `HIGH` / `MEDIUM` / `LOW` impact and resolution notes.
- **Prioritized Client Questions Panel:** Editable questions with related gap, rationale, decision enabled, and `OPEN` / `ANSWERED` / `DEFERRED` status controls.
- **Deliverables Checklist:** Derived strictly from confirmed or human-approved deliverables, with completion progress, add/edit/remove controls, and a separate list for unresolved candidates.
- **Deterministic Readiness Verdict:** Evaluates `BLOCKED`, `NEEDS CLARIFICATION`, or `READY FOR ESTIMATION` with explicit blockers and the reminder that *Ready for estimation does not mean Ready for development*.
- **15-Section Editable Final Brief & Export Controls:** Edit any section in-session; copy the full brief, individual sections, all client questions, deliverables checklist, or individual requirements; export the brief as PDF or DOCX.

---

## 5. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js, TypeScript, Vercel Serverless Functions (`api/analyze.ts`, `api/assess-support.ts`)
- **AI Integration:** Google Gemini API (`@google/genai`) with structured JSON `responseSchema`
- **Validation & Deterministic Rules:** Zod v4 + deterministic TypeScript modules (`quoteValidator`, `classification`, `readiness`, `briefBuilder`)
- **Testing:** Vitest

---

## 6. Architecture

```text
User Request (Browser)
  │
  ▼
POST /api/analyze (Serverless)
  ├─ Input validation (Zod)
  ├─ Stage 1: Gemini Structured Extraction (JSON Schema)
  ├─ Schema validation (AiExtractionResponseSchema)
  └─ Check A: Deterministic Quote-Presence Validation
  │
  ▼
POST /api/assess-support (Serverless)
  ├─ Candidate validation (AssessSupportInputSchema)
  ├─ Stage 2: Gemini Semantic Support Assessment (Check B)
  └─ Schema validation (AiSemanticSupportResponseSchema)
  │
  ▼
Browser Scoping Workbench (Deterministic TypeScript)
  ├─ classification.ts  -> Prevents unverified/unsupported items from entering CONFIRMED
  ├─ readiness.ts       -> Computes BLOCKED / NEEDS_CLARIFICATION / READY_FOR_ESTIMATION
  └─ briefBuilder.ts    -> Builds Deliverables & 15-Section Editable Brief
```

- **No database, no authentication, no persistent storage:** All scoping runs cleanly in the active browser session.
- **Security:** `GEMINI_API_KEY` is read strictly on the server (`process.env.GEMINI_API_KEY`) and is never prefixed with `VITE_` or exposed to frontend code.

---

## 7. Project Folder Structure

```text
briefready/
├── api/
│   ├── _lib/
│   │   ├── geminiClient.ts       # Gemini SDK wrapper, JSON schemas, timeout & error mapping
│   │   └── prompts.ts            # Separate Stage 1 extraction & Stage 2 semantic prompts
│   ├── analyze.ts                # Stage 1 serverless endpoint + Check A quote validation
│   └── assess-support.ts         # Stage 2 serverless endpoint (Check B semantic support)
├── src/
│   ├── components/
│   │   ├── AnalysisLoader.tsx
│   │   ├── ClassificationTabs.tsx
│   │   ├── CopyButton.tsx
│   │   ├── DeliverablesChecklist.tsx
│   │   ├── FinalBrief.tsx
│   │   ├── Header.tsx
│   │   ├── Hero.tsx
│   │   ├── LandingSections.tsx
│   │   ├── MissingDecisions.tsx
│   │   ├── QuestionsPanel.tsx
│   │   ├── ReadinessBadge.tsx
│   │   └── RequirementCard.tsx
│   ├── data/
│   │   └── examples.ts
│   ├── schemas/
│   │   └── analysisSchema.ts
│   ├── services/
│   │   └── analysisService.ts
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   ├── briefBuilder.ts
│   │   ├── classification.ts
│   │   ├── quoteValidator.ts
│   │   └── readiness.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── tests/
│   ├── apiValidation.test.ts
│   ├── briefBuilder.test.ts
│   ├── classification.test.ts
│   ├── quoteValidator.test.ts
│   └── readiness.test.ts
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

---

## 8. Installation & Local Development

### Prerequisites

- Node.js 20+ (verified on Node `v26.13.0`)
- npm (`11.x`)
- A Google Gemini API key from Google AI Studio

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` in the project root from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
3. Add your Gemini API key to `.env.local`:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   ```

### Local Development Commands

- Start the Vite development server (includes local `/api/analyze` and `/api/assess-support` middleware):
  ```bash
  npm run dev
  ```
- Typecheck TypeScript:
  ```bash
  npm run typecheck
  ```
- Build for production:
  ```bash
  npm run build
  ```

---


## Local environment setup

1. Install Node.js (LTS).
2. Run `npm ci`.
3. Copy `.env.example` to `.env.local` and replace the placeholder with your own Gemini API key.
4. Run `npm run dev`.
5. Run `npm test` and `npm run build` before deployment.

The `.env.local` file is ignored by Git. Add `GEMINI_API_KEY` as a server-side environment variable in Vercel for production. Never place the key in frontend code or commit it.

## 9. Testing Commands

Run the Vitest unit and API validation test suite:

```bash
npm test
```

What is tested:
- `tests/quoteValidator.test.ts` — Check A exact match, normalized whitespace/punctuation matching, missing quote failure, highlight spans
- `tests/classification.test.ts` — Check B semantic support handling, unsupported interpretation detection, quote-missing guards, human approval provenance
- `tests/readiness.test.ts` — Deterministic `BLOCKED`, `NEEDS_CLARIFICATION`, and `READY_FOR_ESTIMATION` rules
- `tests/briefBuilder.test.ts` — Deliverables inclusion rules (project goals excluded from implementation checklist), final brief provenance, unverified constraints kept out of confirmed non-functional requirements, empty input & malformed schema rejection
- `tests/briefExporter.test.ts` — PDF and DOCX binary generation and safe filenames
- `tests/apiValidation.test.ts` — Empty/oversized input handling and honest `503 MISSING_API_KEY` error behavior

---

## 10. Deployment Instructions (Vercel)

1. Push this repository to GitHub (ensure `.env.local` is not committed; `.gitignore` excludes all `.env*` files except `.env.example`).
2. Import the repository in **Vercel**.
3. Framework preset: **Vite** (`vercel.json` is preconfigured).
4. In Vercel **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Google Gemini API key
   - Optional: `GEMINI_MODEL` = `gemini-3.5-flash-lite`
5. Deploy. Vercel builds the React frontend to `dist/` and deploys `api/analyze.ts` and `api/assess-support.ts` as Node serverless functions.

---

## 11. AI Assistance & External Dependencies Disclosure

- **AI Development Assistance:** This application was planned, coded, styled, and test-assisted using AI coding tools under human direction and verification.
- **Runtime AI Provider:** Google Gemini API via the official `@google/genai` SDK (default model `gemini-3.5-flash-lite`).
- **Open-Source Libraries:** `react`, `react-dom`, `lucide-react`, `zod`, `tailwindcss`, `@tailwindcss/vite`, `vite`, `typescript`, `vitest`, `@vercel/node`.

---

## 12. Known Limitations

- Requires a valid server-side `GEMINI_API_KEY` to execute live request analysis; without it, the API returns an explicit `503` configuration error rather than mock data.
- Because the MVP intentionally avoids a database or login system, edits and review decisions live only in the active browser session and reset on full page reload.
- Semantic support assessment (Check B) relies on an LLM evaluation and is therefore treated as an assistive signal—high-impact or uncertain items remain open for human review.

---

## 13. Future Improvements (Round 3 Roadmap)

1. **Advanced Evidence Intelligence:** Deeper multi-span contradiction checks and confidence calibration.
2. **Interactive Client Decision Workflow:** Shareable client clarification links and structured decision audit logs.
3. **Professional Brief Generation:** PDF export and reusable domain-specific brief templates.
