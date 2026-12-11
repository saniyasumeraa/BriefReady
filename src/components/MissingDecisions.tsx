import React, { useState } from 'react';
import { CheckCircle2, Circle, HelpCircle, MessageSquarePlus } from 'lucide-react';
import type { MissingDecision, Priority } from '../types';

interface MissingDecisionsProps {
  decisions: MissingDecision[];
  onUpdate: (updated: MissingDecision) => void;
}

const PRIORITY_STYLE: Record<Priority, string> = {
  BLOCKER: 'bg-[#FCECE9] text-[#B83A2D] border-[#B83A2D]/40',
  HIGH: 'bg-[#FBF0CF] text-[#B57308] border-[#B57308]/40',
  MEDIUM: 'bg-[#E8F3EC] text-[#2D6A4F] border-[#2D6A4F]/35',
  LOW: 'bg-[#EFECE4] text-[#5C574E] border-[#DCD4C4]',
};

export const MissingDecisions: React.FC<MissingDecisionsProps> = ({
  decisions,
  onUpdate,
}) => {
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  if (decisions.length === 0) {
    return (
      <div className="editorial-card-soft bg-white p-6 text-center space-y-2">
        <HelpCircle className="w-6 h-6 text-[#5C574E] mx-auto" />
        <p className="text-sm font-semibold text-[#111111]">
          No major missing decisions flagged
        </p>
        <p className="text-xs text-[#5C574E]">
          All essential decision categories appear covered or awaiting minor
          clarification.
        </p>
      </div>
    );
  }

  const resolvedCount = decisions.filter((d) => d.resolved).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[#5C574E]">
          Only categories genuinely relevant to this request are listed.
        </p>
        <span className="font-mono text-xs font-bold text-[#111111] tabular-nums">
          {resolvedCount} / {decisions.length} RESOLVED
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {decisions.map((item) => {
          const isEditingNote = editingNoteId === item.id;
          return (
            <div
              key={item.id}
              className={`editorial-card-soft p-4 space-y-2.5 transition-all ${
                item.resolved
                  ? 'bg-[#FAF7F0] opacity-80'
                  : 'bg-white hover:border-[#111111]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-[3px] bg-[#F2EDE2] font-mono text-[10px] font-bold uppercase text-[#111111]">
                  {item.area}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-bold border ${PRIORITY_STYLE[item.impact]}`}
                >
                  {item.impact}
                </span>
              </div>

              <div className="space-y-1">
                <h4
                  className={`font-heading font-bold text-sm sm:text-base text-[#111111] ${
                    item.resolved ? 'line-through text-[#5C574E]' : ''
                  }`}
                >
                  {item.title}
                </h4>
                <p className="text-xs text-[#5C574E] leading-relaxed">
                  {item.description}
                </p>
              </div>

              {item.resolutionNote && !isEditingNote && (
                <div className="p-2.5 rounded-[4px] bg-[#E8F3EC] border border-[#2D6A4F]/30 text-xs text-[#111111]">
                  <strong className="text-[#2D6A4F]">Decision Note:</strong>{' '}
                  {item.resolutionNote}
                </div>
              )}

              {isEditingNote && (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Record client decision or confirmed assumption..."
                    className="w-full px-3 py-1.5 rounded-[4px] border border-[#111111]/40 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingNoteId(null)}
                      className="editorial-btn-secondary px-2.5 py-1 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({
                          ...item,
                          resolved: true,
                          resolutionNote: noteDraft.trim(),
                        });
                        setEditingNoteId(null);
                      }}
                      className="editorial-btn-primary px-2.5 py-1 text-xs font-bold cursor-pointer"
                    >
                      Save &amp; Resolve
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#DCD4C4]">
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ ...item, resolved: !item.resolved })
                  }
                  className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                    item.resolved
                      ? 'text-[#2D6A4F]'
                      : 'text-[#5C574E] hover:text-[#111111]'
                  }`}
                >
                  {item.resolved ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Resolved
                    </>
                  ) : (
                    <>
                      <Circle className="w-4 h-4" />
                      Mark resolved
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingNoteId(item.id);
                    setNoteDraft(item.resolutionNote);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:text-[#B57308] cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  {item.resolutionNote ? 'Edit note' : 'Add decision note'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
