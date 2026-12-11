import React, { useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  Edit3,
  ListChecks,
  Plus,
  Save,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type { DeliverableItem, UnresolvedDeliverable } from '../types';
import { formatDeliverablesForCopy } from '../utils/briefBuilder';
import { CopyButton } from './CopyButton';

interface DeliverablesChecklistProps {
  deliverables: DeliverableItem[];
  unresolvedDeliverables: UnresolvedDeliverable[];
  onChangeDeliverables: (items: DeliverableItem[]) => void;
  onCopySuccess?: (label: string) => void;
  onCopyError?: (message: string) => void;
}

export const DeliverablesChecklist: React.FC<DeliverablesChecklistProps> = ({
  deliverables,
  unresolvedDeliverables,
  onChangeDeliverables,
  onCopySuccess,
  onCopyError,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const completedCount = deliverables.filter((d) => d.completed).length;
  const progressPct =
    deliverables.length > 0
      ? Math.round((completedCount / deliverables.length) * 100)
      : 0;

  const toggleComplete = (id: string) => {
    onChangeDeliverables(
      deliverables.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d
      )
    );
  };

  const handleAddDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: DeliverableItem = {
      id: `deliv-manual-${Date.now()}`,
      title: newTitle.trim(),
      description: newDesc.trim() || newTitle.trim(),
      sourceType: 'HUMAN_APPROVED',
      sourceQuote: '',
      completed: false,
    };
    onChangeDeliverables([...deliverables, item]);
    setNewTitle('');
    setNewDesc('');
  };

  const handleRemove = (id: string) => {
    onChangeDeliverables(deliverables.filter((d) => d.id !== id));
  };

  const startEdit = (item: DeliverableItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDesc(item.description);
  };

  const saveEdit = (id: string) => {
    if (!editTitle.trim()) return;
    onChangeDeliverables(
      deliverables.map((d) =>
        d.id === id
          ? {
              ...d,
              title: editTitle.trim(),
              description: editDesc.trim() || editTitle.trim(),
              sourceType: 'HUMAN_APPROVED',
            }
          : d
      )
    );
    setEditingId(null);
  };

  return (
    <section className="editorial-card bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCD4C4] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[4px] bg-[#E8F3EC] border border-[#111111] text-[#2D6A4F] flex items-center justify-center shrink-0">
            <ListChecks className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-lg sm:text-xl text-[#111111]">
              Confirmed Deliverables Checklist
            </h3>
            <p className="text-xs text-[#5C574E] mt-0.5">
              Generated strictly from verified client evidence or explicit human
              approval.
            </p>
          </div>
        </div>

        <CopyButton
          text={formatDeliverablesForCopy(deliverables, unresolvedDeliverables)}
          label="Copy Checklist"
          variant="primary"
          size="sm"
          onCopySuccess={onCopySuccess}
          onCopyError={onCopyError}
        />
      </div>

      {/* Completion Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[#5C574E]">CHECKLIST COMPLETION</span>
          <span className="font-bold text-[#111111] tabular-nums">
            {completedCount} of {deliverables.length} ({progressPct}%)
          </span>
        </div>
        <div className="w-full h-2.5 rounded-[2px] bg-[#F2EDE2] border border-[#111111]/20 overflow-hidden">
          <div
            className="h-full bg-[#2D6A4F] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Committed Deliverables List */}
      {deliverables.length === 0 ? (
        <div className="p-4 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4] text-xs text-[#5C574E] text-center">
          No confirmed or human-approved deliverables yet. Approve a requirement
          above or add a human-approved deliverable below.
        </div>
      ) : (
        <div className="space-y-2.5">
          {deliverables.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="p-3.5 rounded-[4px] border border-[#DCD4C4] bg-white hover:border-[#111111] transition-colors"
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-[4px] border border-[#111111]/40 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                    />
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Deliverable details..."
                      className="w-full px-3 py-1.5 rounded-[4px] border border-[#111111]/40 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                    />
                    <div className="flex justify-end gap-1.5">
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
                        onClick={() => saveEdit(item.id)}
                        className="editorial-btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleComplete(item.id)}
                      className="flex items-start gap-3 text-left cursor-pointer flex-1"
                    >
                      {item.completed ? (
                        <CheckSquare className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-[#5C574E] shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              item.completed
                                ? 'line-through text-[#7C766B]'
                                : 'text-[#111111]'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-[3px] font-mono text-[10px] font-bold ${
                              item.sourceType === 'CONFIRMED_EVIDENCE'
                                ? 'bg-[#E8F3EC] text-[#2D6A4F]'
                                : 'bg-[#FBF0CF] text-[#111111]'
                            }`}
                          >
                            {item.sourceType === 'CONFIRMED_EVIDENCE'
                              ? 'CLIENT EVIDENCE'
                              : 'HUMAN-APPROVED'}
                          </span>
                        </div>
                        {item.description && item.description !== item.title && (
                          <p className="text-xs text-[#5C574E]">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="p-1.5 rounded-[4px] text-[#5C574E] hover:text-[#111111] hover:bg-[#F2EDE2] cursor-pointer"
                        aria-label={`Edit ${item.title}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        className="p-1.5 rounded-[4px] text-[#5C574E] hover:text-[#B83A2D] hover:bg-[#FCECE9] cursor-pointer"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Deliverable Form */}
      <form
        onSubmit={handleAddDeliverable}
        className="p-3.5 rounded-[4px] bg-[#FAF7F0] border border-[#DCD4C4] flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add human-approved deliverable..."
          className="flex-1 px-3 py-2 rounded-[4px] border border-[#111111]/35 bg-white text-xs sm:text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
        />
        <input
          type="text"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Optional note..."
          className="sm:w-52 px-3 py-2 rounded-[4px] border border-[#111111]/35 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="px-4 py-2 rounded-[4px] bg-[#111111] hover:bg-[#2B2925] text-[#FAF7F0] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Item
        </button>
      </form>

      {/* Separate Unresolved Deliverables */}
      {unresolvedDeliverables.length > 0 && (
        <div className="p-4 rounded-[4px] bg-[#FBF0CF]/65 border border-[#B57308]/40 space-y-2">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#B57308]">
            <AlertCircle className="w-4 h-4" />
            Unresolved Deliverable Candidates (Not Committed)
          </div>
          <ul className="space-y-1.5 text-xs text-[#111111]">
            {unresolvedDeliverables.map((u) => (
              <li key={u.id} className="flex items-start gap-2">
                <span className="text-[#B57308] font-bold">•</span>
                <span>
                  <strong className="font-semibold">{u.title}</strong> —{' '}
                  <span className="text-[#5C574E]">{u.reason}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
