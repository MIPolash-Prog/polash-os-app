import { Keyboard, X } from 'lucide-react';
import type { Translation } from '../types';

interface ShortcutsModalProps {
  open: boolean;
  t: Translation;
  onClose: () => void;
}

export function ShortcutsModal({ open, t, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/45 px-4 pt-[10vh] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.shortcuts.title}
    >
      <div
        className="animate-scale-in w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Keyboard className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                {t.shortcuts.title}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t.shortcuts.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border transition hover:rotate-90"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="px-5 py-4">
          {t.shortcuts.items.map((item) => (
            <li
              key={item.keys}
              className="flex items-center justify-between gap-4 border-b py-3 last:border-b-0"
              style={{ borderColor: 'var(--border)' }}
            >
              <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{item.desc}</span>
              <kbd
                className="font-mono-code shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                  boxShadow: '0 2px 0 var(--border-strong)',
                }}
              >
                {item.keys}
              </kbd>
            </li>
          ))}
        </ul>

        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-full text-sm font-semibold text-white transition-all hover:scale-[1.01] active:scale-[0.99]"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {t.shortcuts.close}
          </button>
        </div>
      </div>
    </div>
  );
}
