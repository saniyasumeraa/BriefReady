import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  ShieldAlert,
} from 'lucide-react';

export type RequirementFilter =
  | 'ALL'
  | 'CONFIRMED'
  | 'UNCLEAR'
  | 'MISSING'
  | 'UNSUPPORTED';

interface ClassificationTabsProps {
  activeFilter: RequirementFilter;
  onSelectFilter: (filter: RequirementFilter) => void;
  counts: {
    all: number;
    confirmed: number;
    unclear: number;
    missing: number;
    unsupported: number;
  };
}

export const ClassificationTabs: React.FC<ClassificationTabsProps> = ({
  activeFilter,
  onSelectFilter,
  counts,
}) => {
  const tabs: Array<{
    id: RequirementFilter;
    label: string;
    count: number;
    icon: React.ReactNode;
    activeClass: string;
  }> = [
    {
      id: 'ALL',
      label: 'All Items',
      count: counts.all,
      icon: <Layers className="w-3.5 h-3.5" />,
      activeClass: 'bg-[#111111] text-[#FAF7F0] border-[#111111]',
    },
    {
      id: 'CONFIRMED',
      label: 'Confirmed',
      count: counts.confirmed,
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      activeClass: 'bg-[#2D6A4F] text-white border-[#111111]',
    },
    {
      id: 'UNCLEAR',
      label: 'Unclear',
      count: counts.unclear,
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
      activeClass: 'bg-[#E5A91A] text-[#111111] border-[#111111]',
    },
    {
      id: 'MISSING',
      label: 'Missing',
      count: counts.missing,
      icon: <HelpCircle className="w-3.5 h-3.5" />,
      activeClass: 'bg-[#5C574E] text-white border-[#111111]',
    },
    {
      id: 'UNSUPPORTED',
      label: 'Unsupported Warnings',
      count: counts.unsupported,
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
      activeClass: 'bg-[#B83A2D] text-white border-[#111111]',
    },
  ];

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="tablist"
      aria-label="Filter requirements by classification"
    >
      {tabs.map((tab) => {
        const isActive = activeFilter === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectFilter(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-semibold border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A91A] ${
              isActive
                ? `${tab.activeClass} shadow-[2px_2px_0px_#111111]`
                : 'bg-white text-[#111111] border-[#DCD4C4] hover:border-[#111111] hover:bg-[#FAF7F0]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span
              className={`ml-0.5 px-1.5 py-0.2 rounded-[3px] font-mono text-[11px] tabular-nums ${
                isActive
                  ? 'bg-black/15 text-current'
                  : 'bg-[#F2EDE2] text-[#5C574E]'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
