import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Language } from '../types/platform';

export type MainView =
  | 'home'
  | 'programs'
  | 'courses'
  | 'knowledge'
  | 'about'
  | 'portal';

interface PublicHeaderProps {
  activeView: MainView;
  language: Language;
  onNavigate: (view: MainView, hash?: string) => void;
  onOpenInquiry: () => void;
}

export function PublicHeader({
  activeView,
  language,
  onNavigate,
  onOpenInquiry,
}: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: MainView; labelEn: string; labelNe: string }> = [
    { id: 'programs', labelEn: 'Programs', labelNe: 'कार्यक्रम' },
    { id: 'courses', labelEn: 'Courses', labelNe: 'कोर्सहरू' },
    { id: 'knowledge', labelEn: 'Knowledge', labelNe: 'लेखहरू' },
    { id: 'about', labelEn: 'About', labelNe: 'हाम्रोबारे' },
    { id: 'portal', labelEn: 'Control Center', labelNe: 'पोर्टल' },
  ];

  const handleLinkClick = (id: MainView) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Single clean text wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 transition-colors hover:text-blue-700 dark:text-white dark:hover:text-blue-400 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
        >
          MindSparQ
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                  isActive
                    ? 'text-slate-950 dark:text-white'
                    : 'hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {language === 'ne' ? item.labelNe : item.labelEn}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-1 h-0.5 bg-blue-700 dark:bg-blue-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenInquiry();
            }}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {language === 'ne' ? 'भर्ना सोधपुछ' : 'Admission Inquiry'}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <nav className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleLinkClick('home')}
              className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                activeView === 'home'
                  ? 'bg-slate-100 text-slate-950 dark:bg-slate-900 dark:text-white'
                  : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900'
              }`}
            >
              {language === 'ne' ? 'गृहपृष्ठ' : 'Home'}
            </button>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                  activeView === item.id
                    ? 'bg-slate-100 text-slate-950 dark:bg-slate-900 dark:text-white'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900'
                }`}
              >
                {language === 'ne' ? item.labelNe : item.labelEn}
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
