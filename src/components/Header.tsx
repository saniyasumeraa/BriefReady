import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, FileCheck2, Menu, X } from 'lucide-react';

interface HeaderProps {
  onStartAnalysis: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onStartAnalysis }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="editorial-nav sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-[70px]">
          {/* Editorial Brand Mark */}
          <a
            href="#home"
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="w-9 h-9 rounded-[4px] bg-[#111111] text-[#E5A91A] border border-[#111111] flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5">
              <FileCheck2 className="w-5 h-5" strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-bold text-lg leading-none text-[#111111] tracking-tight">
                BriefReady
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C574E] mt-0.5">
                Evidence-First Scope
              </span>
            </div>
          </a>

          {/* Minimal Desktop Navigation */}
          <nav
            className="hidden md:flex items-center gap-8 text-sm font-medium text-[#5C574E]"
            aria-label="Primary navigation"
          >
            <a
              href="#how-it-works"
              className="hover:text-[#111111] transition-colors py-1"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hover:text-[#111111] transition-colors py-1"
            >
              Features
            </a>
            <a
              href="#workbench-input"
              className="hover:text-[#111111] transition-colors py-1"
            >
              Workspace
            </a>
            <a
              href="#about"
              className="hover:text-[#111111] transition-colors py-1"
            >
              About
            </a>
          </nav>

          {/* Desktop Primary CTA */}
          <div className="hidden md:flex items-center">
            <button
              type="button"
              onClick={onStartAnalysis}
              className="editorial-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <span>Start Scoping</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-[4px] border border-[#111111] bg-white text-[#111111] cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Animated Mobile Navigation */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden border-t border-[#DCD4C4]"
            >
              <div className="py-4 space-y-1.5">
                {[
                  { href: '#how-it-works', label: 'How It Works' },
                  { href: '#features', label: 'Features' },
                  { href: '#workbench-input', label: 'Workspace' },
                  { href: '#about', label: 'About' },
                ].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={handleNavClick}
                    className="block px-3 py-2 rounded-[4px] text-sm font-medium text-[#111111] hover:bg-[#F2EDE2]"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onStartAnalysis();
                    }}
                    className="editorial-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold cursor-pointer"
                  >
                    <span>Start Scoping</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
