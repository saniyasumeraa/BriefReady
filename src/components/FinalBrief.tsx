import React, { useState } from 'react';
import {
  Download,
  Edit3,
  FileDown,
  FileText,
  Printer,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import type { EditableBrief, ReadinessResult } from '../types';
import {
  BRIEF_SECTION_DEFINITIONS,
  formatFullBriefForCopy,
} from '../utils/briefBuilder';
import { CopyButton } from './CopyButton';

interface FinalBriefProps {
  brief: EditableBrief;
  readiness: ReadinessResult;
  originalRequest: string;
  hasManualEdits: boolean;
  onChangeBrief: (updated: EditableBrief) => void;
  onRegenerateFromReview: () => void;
  onCopySuccess?: (label: string) => void;
  onCopyError?: (message: string) => void;
}

export const FinalBrief: React.FC<FinalBriefProps> = ({
  brief,
  readiness,
  originalRequest,
  hasManualEdits,
  onChangeBrief,
  onRegenerateFromReview,
  onCopySuccess,
  onCopyError,
}) => {
  const [editingKey, setEditingKey] = useState<keyof EditableBrief | null>(
    null
  );
  const [draftText, setDraftText] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  const startEdit = (key: keyof EditableBrief) => {
    setEditingKey(key);
    setDraftText(brief[key]);
  };

  const saveEdit = (key: keyof EditableBrief) => {
    onChangeBrief({
      ...brief,
      [key]: draftText.trim() || 'To be confirmed.',
    });
    setEditingKey(null);
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      const { exportBriefAsPdf } = await import('../utils/pdfExporter');
      const filename = exportBriefAsPdf(brief, readiness, originalRequest);
      onCopySuccess?.(`PDF exported (${filename})`);
    } catch {
      onCopyError?.('Failed to generate PDF export.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    try {
      const { exportBriefAsDocx } = await import('../utils/docxExporter');
      const filename = await exportBriefAsDocx(
        brief,
        readiness,
        originalRequest
      );
      onCopySuccess?.(`DOCX exported (${filename})`);
    } catch {
      onCopyError?.('Failed to generate DOCX export.');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const fullBriefMarkdown = formatFullBriefForCopy(brief, originalRequest);

  return (
    <section className="editorial-card bg-white p-5 sm:p-8 space-y-6">
      {/* Document Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b-[1.5px] border-[#111111] pb-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-[4px] bg-[#111111] text-[#E5A91A] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading font-bold text-xl sm:text-2xl text-[#111111]">
                Project Brief Generator (15 Sections)
              </h3>
              {hasManualEdits && (
                <span className="px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-bold bg-[#FBF0CF] border border-[#111111] text-[#111111]">
                  SESSION EDITS SAVED
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#5C574E] mt-0.5">
              Clearly separates verified client evidence from human-approved
              assumptions. Unsupported assumptions are never committed as agreed
              scope.
            </p>
          </div>
        </div>

        {/* Action & Export Toolbar */}
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRegenerateFromReview}
            className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync from Review
          </button>

          <button
            type="button"
            disabled={isExportingPdf}
            onClick={handleExportPdf}
            className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5 text-[#B83A2D]" />
            {isExportingPdf ? 'Exporting...' : 'Export PDF'}
          </button>

          <button
            type="button"
            disabled={isExportingDocx}
            onClick={handleExportDocx}
            className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#2D6A4F]" />
            {isExportingDocx ? 'Exporting...' : 'Export DOCX'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>

          <CopyButton
            text={fullBriefMarkdown}
            label="Copy Brief"
            variant="primary"
            size="sm"
            onCopySuccess={onCopySuccess}
            onCopyError={onCopyError}
          />
        </div>
      </div>

      {/* Document Sections */}
      <div className="grid grid-cols-1 gap-4">
        {BRIEF_SECTION_DEFINITIONS.map((section) => {
          const isEditing = editingKey === section.key;
          const content = brief[section.key];

          return (
            <div
              key={section.key}
              className="rounded-[4px] border border-[#DCD4C4] bg-[#FAF7F0]/75 p-4 sm:p-5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#111111] bg-[#E5A91A] border border-[#111111] px-2 py-0.5 rounded-[3px]">
                    {section.number}
                  </span>
                  <div>
                    <h4 className="font-heading font-bold text-sm sm:text-base text-[#111111]">
                      {section.title}
                    </h4>
                    <p className="text-[11px] text-[#5C574E]">{section.hint}</p>
                  </div>
                </div>

                <div className="no-print flex items-center gap-1.5">
                  <CopyButton
                    text={`## ${section.number}. ${section.title}\n${content}`}
                    label="Copy"
                    variant="ghost"
                    size="sm"
                    onCopySuccess={onCopySuccess}
                    onCopyError={onCopyError}
                  />
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(section.key)}
                      className="editorial-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                  )}
                </div>
              </div>

              {isEditing ? (
                <div className="space-y-2.5 pt-1">
                  <textarea
                    rows={5}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[4px] border-[1.5px] border-[#111111] bg-white text-xs sm:text-sm text-[#111111] font-mono leading-relaxed focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      className="editorial-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(section.key)}
                      className="editorial-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Section
                    </button>
                  </div>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-[#111111] leading-relaxed bg-white border border-[#DCD4C4] rounded-[4px] p-3.5">
                  {content}
                </pre>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
