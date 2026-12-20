import React, { useEffect } from 'react';
import {
  Sprout,
  ShieldAlert,
  Droplets,
  IndianRupee,
  Map as MapIcon,
  Globe,
  WifiOff,
  UserCheck,
} from 'lucide-react';
import { tr } from '../../i18n/index.ts';
import type { AppScreen, Language, UserRole } from '../../types/fieldpulse.ts';

interface AppShellProps {
  language: Language;
  onToggleLanguage: () => void;
  role: UserRole;
  onRoleChange: (r: UserRole) => void;
  screen: AppScreen;
  onScreenChange: (s: AppScreen) => void;
  lastSavedLabel: string;
  alertCount: number;
  topBar?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  language,
  onToggleLanguage,
  role,
  onRoleChange,
  screen,
  onScreenChange,
  lastSavedLabel,
  alertCount,
  topBar,
  children,
}) => {
  // Keep <html lang> and document title in sync with active language
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = tr(language, 'app.title');
  }, [language]);

  const navItems: Array<{ id: AppScreen; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'home', label: tr(language, 'shell.navHome'), icon: <Sprout className="w-4 h-4" /> },
    { id: 'disease', label: tr(language, 'shell.navDisease'), icon: <ShieldAlert className="w-4 h-4" />, badge: alertCount > 0 ? alertCount : undefined },
    { id: 'resources', label: tr(language, 'shell.navResources'), icon: <Droplets className="w-4 h-4" /> },
    { id: 'economics', label: tr(language, 'shell.navEconomics'), icon: <IndianRupee className="w-4 h-4" /> },
    { id: 'officer', label: tr(language, 'shell.navOfficer'), icon: <MapIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col relative z-10">
      {topBar}

      {/* Sticky Almanac Top Header */}
      <header className="sticky top-0 z-20 bg-parchment-50/92 backdrop-blur-md border-b border-parchment-300">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            onClick={() => {
              onRoleChange('farmer');
              onScreenChange('home');
            }}
            className="flex items-center gap-2.5 text-left tap-spring"
          >
            <div className="w-10 h-10 rounded-2xl bg-leaf-600 flex items-center justify-center shadow-sm shrink-0">
              <svg className="w-6 h-6" viewBox="0 0 40 40" fill="none">
                <path d="M20 32 C20 22 13 15 7 13 C9 20 14 25 20 26 C26 25 31 20 33 13 C27 15 20 22 20 32 Z" fill="#deefd9" />
                <circle cx="20" cy="11" r="4.5" fill="#ecb946" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-xl text-loam-900 leading-none">
                  {tr(language, 'brand.name')}
                </span>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-leaf-100 text-leaf-800 border border-leaf-200">
                  {tr(language, 'brand.tag')}
                </span>
              </div>
              <p className="text-[11px] text-loam-500 hidden md:block mt-0.5">
                {tr(language, 'brand.tagline')}
              </p>
            </div>
          </button>

          {/* Right tools */}
          <div className="flex items-center gap-2">
            <span
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-parchment-200 text-loam-700 border border-parchment-300"
              title={tr(language, 'shell.offlineReady')}
            >
              <WifiOff className="w-3 h-3 text-leaf-700" />
              <span>{tr(language, 'shell.offlineReady')} • {tr(language, 'shell.lastSaved', { time: lastSavedLabel })}</span>
            </span>

            <button
              onClick={() => {
                const next: UserRole = role === 'farmer' ? 'officer' : 'farmer';
                onRoleChange(next);
                onScreenChange(next === 'officer' ? 'officer' : 'home');
              }}
              className="tap-spring touch-target px-3 py-1.5 rounded-xl bg-white border border-parchment-300 text-xs font-semibold text-loam-800 hover:bg-parchment-100 inline-flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-terra-600" />
              <span>{role === 'farmer' ? tr(language, 'shell.roleOfficer') : tr(language, 'shell.roleFarmer')}</span>
            </button>

            <button
              onClick={onToggleLanguage}
              className="tap-spring touch-target px-3 py-1.5 rounded-xl bg-loam-800 text-parchment-50 text-xs font-semibold hover:bg-loam-900 inline-flex items-center gap-1.5"
              aria-label={language === 'en' ? 'Switch to Tamil' : 'Switch to English'}
            >
              <Globe className="w-3.5 h-3.5 text-harvest-300" />
              <span>{language === 'en' ? tr(language, 'shell.switchToTamil') : tr(language, 'shell.switchToEnglish')}</span>
            </button>
          </div>
        </div>

        {/* Desktop Sub-Nav Tabs */}
        <div className="hidden md:block border-t border-parchment-200 bg-parchment-100/70">
          <div className="max-w-6xl mx-auto px-4 flex items-center gap-1 py-1.5">
            {navItems.map(item => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onScreenChange(item.id)}
                  className={`tap-spring px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                    active
                      ? 'bg-leaf-600 text-white shadow-sm'
                      : 'text-loam-700 hover:bg-parchment-200 hover:text-loam-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                      active ? 'bg-harvest-300 text-loam-900' : 'bg-terra-500 text-white'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <span className="ml-auto text-[11px] font-mono text-loam-500 px-2">
              {tr(language, 'shell.dataNote')}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-5 pb-28 md:pb-12">
        {children}
      </main>

      {/* Trust Footer (Desktop) */}
      <footer className="hidden md:block border-t border-parchment-300 bg-parchment-50/70 py-4 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 text-[11px] text-loam-500">
          <span>
            <strong className="text-loam-700">{tr(language, 'brand.name')}</strong> — {tr(language, 'shell.footerDisclaimer')}
          </span>
          <span className="font-mono shrink-0">{tr(language, 'shell.dataNote')}</span>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-parchment-50/95 backdrop-blur-md border-t border-parchment-300 px-1 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {navItems.map(item => {
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onScreenChange(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl text-[10px] font-semibold transition-colors ${
                  active ? 'bg-leaf-600 text-white' : 'text-loam-600 hover:bg-parchment-200'
                }`}
              >
                {item.icon}
                <span className="mt-1 truncate max-w-full">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="absolute top-1 right-2 w-4 h-4 rounded-full bg-terra-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
