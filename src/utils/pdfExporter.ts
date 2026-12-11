import { jsPDF } from 'jspdf';
import type { EditableBrief, ReadinessResult } from '../types';
import { BRIEF_SECTION_DEFINITIONS } from './briefBuilder';
import { sanitizeFilename } from './exportShared';

/**
 * Builds a jsPDF document instance for the 15-section brief without triggering download.
 */
export function buildPdfDocument(
  brief: EditableBrief,
  readiness: ReadinessResult,
  originalRequest: string
): { doc: jsPDF; filename: string } {
  const doc = new jsPDF({
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxLineWidth = pageWidth - margin * 2;
  let cursorY = 56;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY + neededHeight > pageHeight - margin) {
      doc.addPage();
      cursorY = margin;
    }
  };

  // Header Banner
  doc.setFillColor(250, 247, 240);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(1.2);
  doc.line(margin, 108, pageWidth - margin, 108);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(92, 87, 78);
  doc.text('BRIEFREADY // EVIDENCE-FIRST PROJECT BRIEF', margin, 40);

  doc.setFontSize(18);
  doc.setTextColor(17, 17, 17);
  const titleLines = doc.splitTextToSize(
    brief.projectTitle || 'Project Scoping Brief',
    maxLineWidth
  );
  doc.text(titleLines, margin, 64);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(75, 93, 62);
  doc.text(
    `Readiness Verdict: ${readiness.verdict.replace(/_/g, ' ')}  |  Generated ${new Date().toLocaleDateString()}`,
    margin,
    94
  );

  cursorY = 132;

  for (const section of BRIEF_SECTION_DEFINITIONS) {
    ensureSpace(48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(17, 17, 17);
    doc.text(`${section.number}. ${section.title.toUpperCase()}`, margin, cursorY);
    cursorY += 6;

    doc.setDrawColor(229, 169, 26);
    doc.setLineWidth(1.5);
    doc.line(margin, cursorY, margin + 42, cursorY);
    cursorY += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(43, 41, 37);

    const paragraphs = (brief[section.key] || 'To be confirmed.').split('\n');
    for (const para of paragraphs) {
      const wrapped = doc.splitTextToSize(para || ' ', maxLineWidth);
      for (const line of wrapped) {
        ensureSpace(15);
        doc.text(line, margin, cursorY);
        cursorY += 13.5;
      }
    }
    cursorY += 10;
  }

  if (originalRequest.trim()) {
    ensureSpace(56);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(17, 17, 17);
    doc.text('APPENDIX — ORIGINAL CLIENT REQUEST (VERBATIM)', margin, cursorY);
    cursorY += 16;

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(92, 87, 78);
    const quoteLines = doc.splitTextToSize(originalRequest.trim(), maxLineWidth);
    for (const line of quoteLines) {
      ensureSpace(14);
      doc.text(line, margin, cursorY);
      cursorY += 13;
    }
  }

  const filename = `${sanitizeFilename(brief.projectTitle)}.pdf`;
  return { doc, filename };
}

/**
 * Generates and downloads a formatted PDF project brief using jsPDF.
 */
export function exportBriefAsPdf(
  brief: EditableBrief,
  readiness: ReadinessResult,
  originalRequest: string
): string {
  const { doc, filename } = buildPdfDocument(brief, readiness, originalRequest);
  doc.save(filename);
  return filename;
}

