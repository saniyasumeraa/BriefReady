import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  MessageCircleQuestion,
  Save,
  X,
} from 'lucide-react';
import type {
  ClarificationQuestion,
  Priority,
  QuestionStatus,
} from '../types';
import { formatQuestionsForCopy } from '../utils/briefBuilder';
import { CopyButton } from './CopyButton';

interface QuestionsPanelProps {
  questions: ClarificationQuestion[];
  onUpdate: (updated: ClarificationQuestion) => void;
  onCopySuccess?: (label: string) => void;
  onCopyError?: (message: string) => void;
}

const PRIORITY_BADGE: Record<Priority, string> = {
  BLOCKER: 'bg-[#FCECE9] text-[#B83A2D] border-[#B83A2D]/40',
  HIGH: 'bg-[#FBF0CF] text-[#B57308] border-[#B57308]/40',
  MEDIUM: 'bg-[#E8F3EC] text-[#2D6A4F] border-[#2D6A4F]/35',
  LOW: 'bg-[#EFECE4] text-[#5C574E] border-[#DCD4C4]',
};

const PRIORITY_ORDER: Record<Priority, number> = {
  BLOCKER: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export const QuestionsPanel: React.FC<QuestionsPanelProps> = ({
  questions,
  onUpdate,
  onCopySuccess,
  onCopyError,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftQuestion, setDraftQuestion] = useState('');
  const [draftAnswer, setDraftAnswer] = useState('');

  const sortedQuestions = [...questions].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );

  const openCount = questions.filter((q) => q.status === 'OPEN').length;

  const handleStartEdit = (q: ClarificationQuestion) => {
    setEditingId(q.id);
    setDraftQuestion(q.question);
    setDraftAnswer(q.answer);
  };

  const handleSaveEdit = (q: ClarificationQuestion) => {
    if (!draftQuestion.trim()) return;
    onUpdate({
      ...q,
      question: draftQuestion.trim(),
      answer: draftAnswer.trim(),
      status:
        draftAnswer.trim() && q.status === 'OPEN' ? 'ANSWERED' : q.status,
    });
    setEditingId(null);
  };

  const handleStatusChange = (
    q: ClarificationQuestion,
    status: QuestionStatus
  ) => {
    onUpdate({ ...q, status });
  };

  return (
    <section className="editorial-card bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCD4C4] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[4px] bg-[#E5A91A] border border-[#111111] text-[#111111] flex items-center justify-center shrink-0">
            <MessageCircleQuestion className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-lg sm:text-xl text-[#111111]">
              Client Clarification Questions
            </h3>
            <p className="text-xs text-[#5C574E] mt-0.5">
              Prioritized by scope &amp; feasibility impact ({openCount} open of{' '}
              {questions.length}).
            </p>
          </div>
        </div>

        <CopyButton
          text={formatQuestionsForCopy(sortedQuestions)}
          label="Copy All Questions"
          variant="primary"
          size="sm"
          onCopySuccess={onCopySuccess}
          onCopyError={onCopyError}
        />
      </div>

      {sortedQuestions.length === 0 ? (
        <p className="text-sm text-[#5C574E] py-4 text-center">
          No clarification questions generated.
        </p>
      ) : (
        <div className="space-y-3">
          {sortedQuestions.map((q) => {
            const isEditing = editingId === q.id;
            return (
              <div
                key={q.id}
                className={`p-4 rounded-[4px] border transition-all space-y-3 ${
                  q.status === 'ANSWERED'
                    ? 'bg-[#E8F3EC]/50 border-[#2D6A4F]/40'
                    : q.status === 'DEFERRED'
                      ? 'bg-[#FAF7F0] border-[#DCD4C4] opacity-75'
                      : 'bg-white border-[#DCD4C4] hover:border-[#111111]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-[3px] font-mono text-[10px] font-bold border ${PRIORITY_BADGE[q.priority]}`}
                    >
                      {q.priority}
                    </span>
                    <span className="px-2 py-0.5 rounded-[3px] bg-[#F2EDE2] font-mono text-[10px] font-medium text-[#5C574E]">
                      Gap: {q.relatedGap}
                    </span>
                  </div>

                  {/* Status selector pills */}
                  <div className="flex items-center gap-1 bg-[#F2EDE2] p-1 rounded-[4px] border border-[#DCD4C4]">
                    {(['OPEN', 'ANSWERED', 'DEFERRED'] as QuestionStatus[]).map(
                      (statusOption) => (
                        <button
                          key={statusOption}
                          type="button"
                          onClick={() => handleStatusChange(q, statusOption)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                            q.status === statusOption
                              ? statusOption === 'ANSWERED'
                                ? 'bg-[#2D6A4F] text-white'
                                : statusOption === 'DEFERRED'
                                  ? 'bg-[#5C574E] text-white'
                                  : 'bg-[#111111] text-[#E5A91A]'
                              : 'text-[#5C574E] hover:text-[#111111]'
                          }`}
                        >
                          {statusOption === 'ANSWERED' && (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {statusOption === 'DEFERRED' && (
                            <Clock className="w-3 h-3" />
                          )}
                          {statusOption}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2.5 bg-[#FAF7F0] p-3.5 rounded-[4px] border border-[#111111]">
                    <div>
                      <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
                        Question Text
                      </label>
                      <textarea
                        rows={2}
                        value={draftQuestion}
                        onChange={(e) => setDraftQuestion(e.target.value)}
                        className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] font-bold uppercase text-[#5C574E] mb-1">
                        Client Answer (optional)
                      </label>
                      <input
                        type="text"
                        value={draftAnswer}
                        onChange={(e) => setDraftAnswer(e.target.value)}
                        placeholder="Record the client's response..."
                        className="w-full px-3 py-2 rounded-[4px] border border-[#111111]/40 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="editorial-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(q)}
                        className="editorial-btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm font-bold text-[#111111] leading-snug">
                      {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#5C574E]">
                      <div>
                        <strong className="text-[#111111]">Why it matters:</strong>{' '}
                        {q.reason}
                      </div>
                      <div>
                        <strong className="text-[#111111]">
                          Decision enabled:
                        </strong>{' '}
                        {q.decisionEnabled}
                      </div>
                    </div>
                    {q.answer && (
                      <div className="p-2.5 rounded-[4px] bg-[#E8F3EC] border border-[#2D6A4F]/30 text-xs text-[#111111]">
                        <strong className="text-[#2D6A4F]">
                          Recorded Answer:
                        </strong>{' '}
                        {q.answer}
                      </div>
                    )}
                  </div>
                )}

                {!isEditing && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(q)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:text-[#B57308] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit / Record Answer
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
