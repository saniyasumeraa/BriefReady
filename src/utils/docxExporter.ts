import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import type { EditableBrief, ReadinessResult } from '../types';
import { BRIEF_SECTION_DEFINITIONS } from './briefBuilder';
import { sanitizeFilename, triggerBrowserDownload } from './exportShared';

/**
 * Builds a DOCX binary Blob for the 15-section brief without triggering download.
 */
export async function buildDocxBlob(
  brief: EditableBrief,
  readiness: ReadinessResult,
  originalRequest: string
): Promise<{ blob: Blob; filename: string }> {
  const children: Paragraph[] = [
    new Paragraph({
      children: [
        new TextRun({
          text: 'BRIEFREADY // EVIDENCE-FIRST SCOPING BRIEF',
          bold: true,
          size: 18,
          color: '5C574E',
        }),
      ],
      spacing: { after: 100 },
    }),
    new Paragraph({
      text: brief.projectTitle || 'Project Scoping Brief',
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Deterministic Readiness Verdict: ${readiness.verdict.replace(/_/g, ' ')}`,
          bold: true,
          size: 20,
        }),
        new TextRun({
          text: `  •  ${readiness.disclaimer}`,
          italics: true,
          size: 18,
          color: '5C574E',
        }),
      ],
      border: {
        bottom: {
          color: 'E5A91A',
          space: 6,
          style: BorderStyle.SINGLE,
          size: 12,
        },
      },
      spacing: { after: 280 },
    }),
  ];

  for (const section of BRIEF_SECTION_DEFINITIONS) {
    children.push(
      new Paragraph({
        text: `${section.number}. ${section.title}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 80 },
      })
    );

    const lines = (brief[section.key] || 'To be confirmed.').split('\n');
    for (const line of lines) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: line,
              size: 21,
            }),
          ],
          spacing: { after: 70 },
        })
      );
    }
  }

  if (originalRequest.trim()) {
    children.push(
      new Paragraph({
        text: 'Appendix — Original Client Request (Verbatim)',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 280, after: 100 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: originalRequest.trim(),
            italics: true,
            size: 20,
            color: '5C574E',
          }),
        ],
        alignment: AlignmentType.LEFT,
        spacing: { after: 160 },
      })
    );
  }

  const document = new Document({
    creator: 'BriefReady',
    title: brief.projectTitle || 'BriefReady Project Brief',
    description:
      'Evidence-First Project Brief distinguishing confirmed client evidence from human-approved assumptions.',
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(document);
  const filename = `${sanitizeFilename(brief.projectTitle)}.docx`;
  return { blob, filename };
}

/**
 * Generates and downloads a formatted DOCX project brief using the `docx` library.
 */
export async function exportBriefAsDocx(
  brief: EditableBrief,
  readiness: ReadinessResult,
  originalRequest: string
): Promise<string> {
  const { blob, filename } = await buildDocxBlob(
    brief,
    readiness,
    originalRequest
  );
  triggerBrowserDownload(blob, filename);
  return filename;
}
