import { Maximize2, Moon, Search, Sun } from 'lucide-react';
import type { Language, Theme, Translation } from '../types';
import { PolashLogo } from './PolashLogo';

interface NavbarProps {
  t: Translation;
  lang: Language;
  theme: Theme;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onOpenCommand: () => void;
  onOpenFullscreen: () => void;
}

export function Navbar({
  t,
  lang,
  theme,
  onToggleLang,
  onToggleTheme,
  onOpenCommand,
  onOpenFullscreen,
}: NavbarProps) {
  const iconBtn =
    'inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all hover:-translate-y-px';

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-xl"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg) 82%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <a href="#home" className="group flex items-center gap-2.5" aria-label={t.brand}>
          <span className="transition-transform duration-300 group-hover:rotate-[20deg]">
            <PolashLogo size={30} />
          </span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-[17px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
              {t.brand}
            </span>
            <span
              className="rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-widest"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              AI&nbsp;OS
            </span>
          </span>
        </a>

        {/* Center links */}
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" style={{ color: 'var(--text-secondary)' }}>
          <a href="#workspace" className="transition hover:text-[var(--text)]">{t.nav.workspace}</a>
          <a href="#apps" className="transition hover:text-[var(--text)]">{t.nav.apps}</a>
          <a href="#how" className="transition hover:text-[var(--text)]">{t.nav.how}</a>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommand}
            className="hidden h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-all hover:-translate-y-px sm:inline-flex"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
              boxShadow: 'var(--shadow-sm)',
            }}
            aria-label={t.nav.search}
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{t.nav.search}</span>
            <span
              className="font-mono-code rounded-md border px-1.5 py-0.5 text-[10px] leading-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              ⌘K
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className={`${iconBtn} w-auto px-3 text-[13px] font-semibold`}
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--accent)',
              boxShadow: 'var(--shadow-sm)',
            }}
            aria-label={t.command.toggleLanguage}
            title={t.command.toggleLanguage}
          >
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className={iconBtn}
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
              boxShadow: 'var(--shadow-sm)',
            }}
            aria-label={t.command.toggleTheme}
            title={t.command.toggleTheme}
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenFullscreen}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-white transition-all hover:-translate-y-px hover:scale-[1.02] active:scale-[0.98] sm:px-4"
            style={{
              backgroundColor: 'var(--accent)',
              boxShadow: '0 6px 16px -4px rgba(217, 78, 40, 0.5)',
            }}
            aria-label={t.nav.openWorkspace}
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.nav.openWorkspace}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
