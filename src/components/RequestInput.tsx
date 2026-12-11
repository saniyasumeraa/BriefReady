import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eraser,
  Lock,
  Sparkles,
} from 'lucide-react';
import { EXAMPLE_REQUESTS } from '../data/examples';
import {
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
} from '../schemas/analysisSchema';

interface RequestInputProps {
  value: string;
  onChange: (value: string) => void;
  onAnalyze: () => void;
  onSelectExample: (exampleText: string) => void;
  validationError: string | null;
  isLoading: boolean;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export const RequestInput: React.FC<RequestInputProps> = ({
  value,
  onChange,
  onAnalyze,
  onSelectExample,
  validationError,
  isLoading,
  textareaRef,
}) => {
  const charCount = value.length;
  const trimmedLen = value.trim().length;
  const isTooLong = charCount > MAX_REQUEST_LENGTH;
  const isReady = trimmedLen >= MIN_REQUEST_LENGTH && !isTooLong;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading) {
        onAnalyze();
      }
    }
  };

  return (
    <section
      id="workbench-input"
      className="editorial-card p-5 sm:p-8 space-y-5 bg-white"
      aria-labelledby="request-input-heading"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DCD4C4] pb-5">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#B57308] mb-1">
            Interactive Scoping Workspace
          </div>
          <h2
            id="request-input-heading"
            className="font-heading font-bold text-2xl sm:text-3xl text-[#111111]"
          >
            Paste Client Request
          </h2>
          <p className="text-sm text-[#5C574E] mt-1">
            Your original wording is preserved verbatim as the source of truth
            for every extracted requirement.
          </p>
        </div>

        {/* Example Request Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5C574E] inline-flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-[#B57308]" />
            Examples:
          </span>
          {EXAMPLE_REQUESTS.map((example) => (
            <button
              key={example.id}
              type="button"
              disabled={isLoading}
              onClick={() => onSelectExample(example.text)}
              className="px-3 py-1.5 rounded-[4px] bg-[#FAF7F0] hover:bg-[#FBF0CF] text-xs font-semibold text-[#111111] border border-[#111111]/40 hover:border-[#111111] transition-colors cursor-pointer disabled:opacity-50"
            >
              {example.label}
            </button>
          ))}
        </div>
      </div>

      {/* Textarea */}
      <div className="space-y-2">
        <label htmlFor="client-request-textarea" className="sr-only">
          Client project request
        </label>
        <textarea
          ref={textareaRef}
          id="client-request-textarea"
          rows={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          placeholder='Paste an email, Slack message, or project note — e.g. "Build a modern e-commerce website for my clothing business. Customers should be able to browse products and purchase them. I need it ASAP. I will provide the product images."'
          className={`w-full rounded-[4px] border-[1.5px] bg-[#FAF7F0]/60 px-4 py-3.5 text-sm sm:text-base text-[#111111] placeholder:text-[#7C766B] leading-relaxed resize-y focus:outline-none focus:bg-white transition-all disabled:opacity-60 ${
            validationError || isTooLong
              ? 'border-[#B83A2D] focus:ring-2 focus:ring-[#B83A2D]/20'
              : 'border-[#111111]/35 focus:border-[#111111] focus:ring-2 focus:ring-[#E5A91A]/35'
          }`}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-h-[20px]">
            {validationError ? (
              <span className="inline-flex items-center gap-1.5 text-[#B83A2D] font-semibold">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {validationError}
              </span>
            ) : (
              <span className="font-mono text-[11px] text-[#5C574E]">
                Shortcut:{' '}
                <kbd className="px-1.5 py-0.5 rounded-[3px] bg-[#F2EDE2] border border-[#DCD4C4] text-[10px]">
                  Ctrl+Enter
                </kbd>{' '}
                to run scoping pipeline
              </span>
            )}
          </div>

          <div
            className={`font-mono text-xs tabular-nums ${
              isTooLong ? 'text-[#B83A2D] font-bold' : 'text-[#5C574E]'
            }`}
          >
            {charCount.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}{' '}
            chars
          </div>
        </div>
      </div>

      {/* Actions & Privacy Notice */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-3 border-t border-[#DCD4C4]">
        <div className="flex items-start gap-2 text-xs text-[#5C574E] max-w-xl">
          <Lock className="w-3.5 h-3.5 text-[#4B5D3E] shrink-0 mt-0.5" />
          <span>
            Your project request is sent to the Google Gemini API via a
            server-side endpoint. Avoid submitting confidential or personally
            sensitive information.
          </span>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto">
          {value.length > 0 && (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => onChange('')}
              className="editorial-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Eraser className="w-3.5 h-3.5" />
              Clear
            </button>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={onAnalyze}
            className={`editorial-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              !isReady && !isLoading ? 'opacity-90' : ''
            }`}
          >
            <span>{isLoading ? 'Analysing Request...' : 'Analyse Request'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
