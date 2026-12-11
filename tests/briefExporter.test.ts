import { describe, expect, it } from 'vitest';
import type { EditableBrief, ReadinessResult } from '../src/types';
import { buildPdfDocument } from '../src/utils/pdfExporter';
import { buildDocxBlob } from '../src/utils/docxExporter';

const sampleBrief: EditableBrief = {
  projectTitle: 'Clothing E-Commerce Website',
  executiveSummary: 'Build an online storefront for a clothing business.',
  projectObjectives: '- Launch clothing e-commerce site.',
  projectScope: 'Readiness Verdict: NEEDS CLARIFICATION',
  confirmedRequirements: '- Product Browsing [Confirmed Client Evidence]',
  functionalRequirements: '- Customers can browse and purchase products.',
  nonFunctionalRequirements: '- Target launch date: To be confirmed.',
  deliverables: '- [ ] Clothing E-Commerce Website [Confirmed Evidence]',
  clientResponsibilities: '- Provide product images.',
  developerResponsibilities: '- Implement confirmed requirements.',
  exclusions: '- Mandatory registration excluded unless approved.',
  assumptions: '- No human-approved assumptions recorded yet.',
  openQuestions: '1. [BLOCKER] Which payment gateway should be used?',
  acceptanceCriteria: '- To be confirmed.',
  risksAndDependencies: '- Ambiguous terms: "modern", "ASAP".',
};

const sampleReadiness: ReadinessResult = {
  verdict: 'NEEDS_CLARIFICATION',
  reason: 'Starting scope exists, but payment and timeline gaps remain.',
  unresolvedBlockers: [],
  recommendedAction: 'Clarify open questions before fixed quote.',
  disclaimer: 'Ready for estimation does not mean Ready for development.',
};

describe('briefExporter (PDF and DOCX export)', () => {
  it('builds a valid PDF document with jsPDF and sanitized filename (TEST H)', () => {
    const { doc, filename } = buildPdfDocument(
      sampleBrief,
      sampleReadiness,
      'Build a modern e-commerce website.'
    );

    expect(filename).toBe('clothing-e-commerce-website.pdf');
    const pdfBytes = doc.output('arraybuffer');
    expect(pdfBytes.byteLength).toBeGreaterThan(1000);
    const header = new TextDecoder().decode(new Uint8Array(pdfBytes.slice(0, 5)));
    expect(header).toBe('%PDF-');
  });

  it('builds a valid DOCX binary blob with docx Packer and sanitized filename (TEST H)', async () => {
    const { blob, filename } = await buildDocxBlob(
      sampleBrief,
      sampleReadiness,
      'Build a modern e-commerce website.'
    );

    expect(filename).toBe('clothing-e-commerce-website.docx');
    expect(blob.size).toBeGreaterThan(1000);
    const buf = await blob.arrayBuffer();
    // DOCX is a ZIP container starting with PK\x03\x04
    const magic = new Uint8Array(buf.slice(0, 2));
    expect(magic[0]).toBe(0x50);
    expect(magic[1]).toBe(0x4b);
  });
});
