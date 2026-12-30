import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Code2,
  FileText,
  Keyboard,
  Languages,
  Maximize2,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AppId, NoteItem, TaskItem, Theme, Translation } from '../types';

interface CommandPaletteProps {
  open: boolean;
  t: Translation;
  theme: Theme;
  notes: NoteItem[];
  tasks: TaskItem[];
  onClose: () => void;
  onOpenApp: (app: AppId) => void;
  onAsk: (prompt: string) => void;
  onSelectNote: (id: string) => void;
  onToggleFullscreen: () => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onCreateNote: () => void;
  onOpenShortcuts: () => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

const APP_ICONS: Record<AppId, React.ReactNode> = {
  assistant: <MessageSquare className="h-4 w-4" />,
  notes: <FileText className="h-4 w-4" />,
  tasks: <CheckSquare className="h-4 w-4" />,
  translate: <Languages className="h-4 w-4" />,
  code: <Code2 className="h-4 w-4" />,
};

const APP_ORDER: AppId[] = ['assistant', 'notes', 'tasks', 'translate', 'code'];

export function CommandPalette({
  open,
  t,
  theme,
  notes,
  tasks,
  onClose,
  onOpenApp,
  onAsk,
  onSelectNote,
  onToggleFullscreen,
  onToggleTheme,
  onToggleLang,
  onCreateNote,
  onOpenShortcuts,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    if (!open) return [];
    const close = (fn: () => void) => () => {
      fn();
      onClose();
    };

    const list: PaletteItem[] = [
      ...APP_ORDER.map((app) => ({
        id: `app-${app}`,
        group: t.command.openApp,
        label: t.workspace.appNames[app],
        hint: `Alt + ${APP_ORDER.indexOf(app) + 1}`,
        icon: APP_ICONS[app],
        run: close(() => onOpenApp(app)),
      })),
      {
        id: 'ask-plan',
        group: t.command.askPolash,
        label: t.hero.suggestions[0]?.label ?? 'Plan my day',
        icon: <Sparkles className="h-4 w-4" />,
        run: close(() => onAsk(t.hero.suggestions[0]?.prompt ?? 'Plan my day')),
      },
      {
        id: 'ask-write',
        group: t.command.askPolash,
        label: t.hero.suggestions[1]?.label ?? 'Write a kind message',
        icon: <Sparkles className="h-4 w-4" />,
        run: close(() => onAsk(t.hero.suggestions[1]?.prompt ?? 'Write a kind message')),
      },
      {
        id: 'action-theme',
        group: t.command.actions,
        label: theme === 'light' ? t.command.darkMode : t.command.lightMode,
        hint: 'Alt + D',
        icon: theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />,
        run: close(onToggleTheme),
      },
      {
        id: 'action-lang',
        group: t.command.actions,
        label: t.command.toggleLanguage,
        hint: 'Alt + L',
        icon: <Languages className="h-4 w-4" />,
        run: close(onToggleLang),
      },
      {
        id: 'action-fullscreen',
        group: t.command.actions,
        label: t.command.toggleFullscreen,
        icon: <Maximize2 className="h-4 w-4" />,
        run: close(onToggleFullscreen),
      },
      {
        id: 'action-note',
        group: t.command.actions,
        label: t.command.createNote,
        icon: <Plus className="h-4 w-4" />,
        run: close(onCreateNote),
      },
      {
        id: 'action-shortcuts',
        group: t.command.actions,
        label: t.command.shortcuts,
        icon: <Keyboard className="h-4 w-4" />,
        run: close(onOpenShortcuts),
      },
      ...notes.slice(0, 5).map((note) => ({
        id: `note-${note.id}`,
        group: t.command.notes,
        label: note.title.trim() || t.notes.untitled,
        hint: note.updatedAt,
        icon: <FileText className="h-4 w-4" />,
        run: close(() => onSelectNote(note.id)),
      })),
      ...tasks
        .filter((task) => !task.completed)
        .slice(0, 4)
        .map((task) => ({
          id: `task-${task.id}`,
          group: t.command.tasks,
          label: task.title,
          hint: task.createdAt,
          icon: <CheckSquare className="h-4 w-4" />,
          run: close(() => onOpenApp('tasks')),
        })),
    ];

    const q = query.trim().toLowerCase();
    const filtered = q
      ? list.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q))
      : list;
    return filtered;
  }, [open, query, notes, tasks, theme, t, onClose, onAsk, onOpenApp, onSelectNote, onToggleFullscreen, onToggleTheme, onToggleLang, onCreateNote, onOpenShortcuts]);

  useEffect(() => {
    setIndex(0);
  }, [query]);

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    active?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[index]?.run();
    }
  };

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/45 px-4 pt-[9vh] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.command.placeholder}
    >
      <div
        className="animate-scale-in w-full max-w-xl overflow-hidden rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b px-5" style={{ borderColor: 'var(--border)' }}>
          <Search className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.command.placeholder}
            className="h-14 w-full bg-transparent text-[15px] focus:outline-none"
            style={{ color: 'var(--text)' }}
            aria-label={t.command.placeholder}
          />
          <kbd
            className="font-mono-code shrink-0 rounded-md border px-1.5 py-0.5 text-[10px]"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            ESC
          </kbd>
        </div>

        <div ref={listRef} className="nice-scroll max-h-[46vh] overflow-y-auto px-2 py-2">
          {items.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              {t.command.noResults}
            </p>
          ) : (
            items.map((item, i) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const active = i === index;
              return (
                <div key={item.id}>
                  {showGroup && (
                    <p
                      className="px-3 pt-3 pb-1.5 text-[11px] font-semibold tracking-wider uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.group}
                    </p>
                  )}
                  <button
                    type="button"
                    data-index={i}
                    onMouseEnter={() => setIndex(i)}
                    onClick={item.run}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--text)',
                    }}
                  >
                    <span
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: active ? 'var(--surface)' : 'var(--surface-soft)',
                        color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>
                    {item.hint && (
                      <span className="font-mono-code shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {item.hint}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div
          className="flex items-center gap-4 border-t px-5 py-3 text-[11px]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          <span><kbd className="font-mono-code">↑↓</kbd> {t.command.hintNavigate}</span>
          <span><kbd className="font-mono-code">↵</kbd> {t.command.hintSelect}</span>
          <span><kbd className="font-mono-code">esc</kbd> {t.command.hintClose}</span>
        </div>
      </div>
    </div>
  );
}
