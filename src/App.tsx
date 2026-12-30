import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckSquare,
  Code2,
  FileText,
  Languages,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AppId,
  ChatMessage,
  Language,
  NoteItem,
  TaskItem,
  TaskPriority,
  Theme,
  ToastItem,
} from './types';
import { INITIAL_NOTES, INITIAL_TASKS, TRANSLATIONS } from './data/translations';
import { generateAssistantReply } from './utils/aiEngine';
import { Navbar } from './components/Navbar';
import { PolashEmblem, PolashLogo } from './components/PolashLogo';
import { WorkspaceWindow } from './components/WorkspaceWindow';
import { CommandPalette } from './components/CommandPalette';
import { ShortcutsModal } from './components/ShortcutsModal';

const STORAGE_KEYS = {
  theme: 'polash_os_theme_v1',
  lang: 'polash_os_lang_v1',
  notes: 'polash_os_notes_v1',
  tasks: 'polash_os_tasks_v1',
  chat: 'polash_os_chat_v1',
};

const APP_ORDER: AppId[] = ['assistant', 'notes', 'tasks', 'translate', 'code'];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => readStorage<Theme>(STORAGE_KEYS.theme, 'light'));
  const [lang, setLang] = useState<Language>(() => readStorage<Language>(STORAGE_KEYS.lang, 'en'));
  const [activeApp, setActiveApp] = useState<AppId>('assistant');
  const [fullscreen, setFullscreen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [heroPrompt, setHeroPrompt] = useState('');

  // Persisted workspace data
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readStorage<ChatMessage[]>(STORAGE_KEYS.chat, [])
  );
  const [notes, setNotes] = useState<NoteItem[]>(() =>
    readStorage<NoteItem[]>(STORAGE_KEYS.notes, INITIAL_NOTES)
  );
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(() => {
    const saved = readStorage<NoteItem[]>(STORAGE_KEYS.notes, INITIAL_NOTES);
    return saved[0]?.id ?? null;
  });
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    readStorage<TaskItem[]>(STORAGE_KEYS.tasks, INITIAL_TASKS)
  );

  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const streamTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);

  const t = TRANSLATIONS[lang];

  // Sync theme & language classes
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writeStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    document.body.classList.toggle('lang-bn', lang === 'bn');
    writeStorage(STORAGE_KEYS.lang, lang);
  }, [lang]);

  // Sync persisted workspace data
  useEffect(() => {
    if (!streamingId) {
      writeStorage(STORAGE_KEYS.chat, messages);
    }
  }, [messages, streamingId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.notes, notes);
  }, [notes]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.tasks, tasks);
  }, [tasks]);

  // Lock body scroll in fullscreen mode
  useEffect(() => {
    document.body.style.overflow = fullscreen || commandOpen || shortcutsOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [fullscreen, commandOpen, shortcutsOpen]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: makeId('toast'), message, actionLabel, onAction });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  const scrollToWorkspace = useCallback(() => {
    if (fullscreen) return;
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [fullscreen]);

  const openAppAndFocus = useCallback(
    (app: AppId) => {
      setActiveApp(app);
      scrollToWorkspace();
    },
    [scrollToWorkspace]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setCommandOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        if (commandOpen) setCommandOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else if (fullscreen) setFullscreen(false);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const num = Number(e.key);
        if (num >= 1 && num <= 5) {
          e.preventDefault();
          openAppAndFocus(APP_ORDER[num - 1]);
          return;
        }
        if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          toggleTheme();
        } else if (e.key.toLowerCase() === 'l') {
          e.preventDefault();
          toggleLang();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [commandOpen, shortcutsOpen, fullscreen, openAppAndFocus, toggleTheme, toggleLang]);

  // Send AI message with smooth streaming feel
  const handleSendMessage = useCallback(
    (prompt: string, shouldScroll = false) => {
      const trimmed = prompt.trim();
      if (!trimmed) return;

      if (streamTimerRef.current) {
        window.clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
      }

      setActiveApp('assistant');
      if (shouldScroll) {
        window.setTimeout(() => {
          workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      }

      const userMsg: ChatMessage = {
        id: makeId('u'),
        role: 'user',
        content: trimmed,
        timestamp: formatTime(),
      };

      const reply = generateAssistantReply(trimmed, lang);
      const aiId = makeId('a');
      const aiMsg: ChatMessage = {
        id: aiId,
        role: 'assistant',
        content: '',
        timestamp: formatTime(),
        followUps: reply.followUps,
        suggestedTasks: reply.suggestedTasks,
        noteTitle: reply.noteTitle,
      };

      setMessages((prev) => [...prev, userMsg, aiMsg]);
      setStreamingId(aiId);

      const full = reply.content;
      let cursor = 0;
      const step = Math.max(4, Math.ceil(full.length / 42));

      streamTimerRef.current = window.setInterval(() => {
        cursor = Math.min(full.length, cursor + step);
        const chunk = full.slice(0, cursor);
        setMessages((prev) =>
          prev.map((m) => (m.id === aiId ? { ...m, content: chunk } : m))
        );
        if (cursor >= full.length) {
          if (streamTimerRef.current) {
            window.clearInterval(streamTimerRef.current);
            streamTimerRef.current = null;
          }
          setStreamingId(null);
        }
      }, 18);
    },
    [lang]
  );

  const handleClearMessages = useCallback(() => {
    if (streamTimerRef.current) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreamingId(null);
    setMessages([]);
    showToast(t.toasts.clearedChat);
  }, [showToast, t.toasts.clearedChat]);

  // Notes handlers
  const handleCreateNote = useCallback(() => {
    const newNote: NoteItem = {
      id: makeId('note'),
      title: '',
      content: '',
      updatedAt: formatTime(),
      pinned: false,
    };
    setNotes((prev) => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);
    setActiveApp('notes');
    scrollToWorkspace();
  }, [scrollToWorkspace]);

  const handleSaveToNote = useCallback(
    (title: string, content: string) => {
      const newNote: NoteItem = {
        id: makeId('note'),
        title: title.trim() || t.notes.untitled,
        content: content.trim(),
        updatedAt: formatTime(),
        pinned: false,
      };
      setNotes((prev) => [newNote, ...prev]);
      setSelectedNoteId(newNote.id);
      showToast(t.toasts.savedNote, t.toasts.open, () => {
        setActiveApp('notes');
        setSelectedNoteId(newNote.id);
        scrollToWorkspace();
      });
    },
    [scrollToWorkspace, showToast, t.notes.untitled, t.toasts.open, t.toasts.savedNote]
  );

  const handleUpdateNote = useCallback((id: string, patch: Partial<NoteItem>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: formatTime() } : n))
    );
  }, []);

  const handleDeleteNote = useCallback((id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      setSelectedNoteId((curr) => (curr === id ? next[0]?.id ?? null : curr));
      return next;
    });
  }, []);

  // Tasks handlers
  const handleAddTask = useCallback((title: string, priority: TaskPriority) => {
    const item: TaskItem = {
      id: makeId('task'),
      title,
      completed: false,
      priority,
      createdAt: formatTime(),
    };
    setTasks((prev) => [item, ...prev]);
  }, []);

  const handleAddTasks = useCallback(
    (items: { title: string; priority: TaskPriority }[]) => {
      if (items.length === 0) return;
      const created: TaskItem[] = items.map((item) => ({
        id: makeId('task'),
        title: item.title,
        completed: false,
        priority: item.priority,
        createdAt: formatTime(),
      }));
      setTasks((prev) => [...created, ...prev]);
      showToast(t.toasts.addedTasks(created.length), t.toasts.open, () => {
        setActiveApp('tasks');
        scrollToWorkspace();
      });
    },
    [scrollToWorkspace, showToast, t.toasts]
  );

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleSmartSortTasks = useCallback(() => {
    const rank: Record<TaskPriority, number> = { focus: 0, quick: 1, later: 2 };
    setTasks((prev) =>
      [...prev].sort((a, b) => {
        if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
        return rank[a.priority] - rank[b.priority];
      })
    );
    showToast(t.toasts.sortedTasks);
  }, [showToast, t.toasts.sortedTasks]);

  const handleClearDoneTasks = useCallback(() => {
    setTasks((prev) => prev.filter((item) => !item.completed));
  }, []);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroPrompt.trim()) return;
    const text = heroPrompt.trim();
    setHeroPrompt('');
    handleSendMessage(text, true);
  };

  const getBentoIcon = (id: AppId | 'privacy') => {
    switch (id) {
      case 'assistant':
        return MessageSquare;
      case 'notes':
        return FileText;
      case 'tasks':
        return CheckSquare;
      case 'translate':
        return Languages;
      case 'code':
        return Code2;
      case 'privacy':
        return ShieldCheck;
    }
  };

  const renderCardMicroPreview = (id: AppId | 'privacy') => {
    switch (id) {
      case 'assistant':
        return (
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded-full px-2.5 py-1 font-medium" style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--text-secondary)' }}>
              English
            </span>
            <span className="rounded-full px-2.5 py-1 font-medium" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>
              বাংলা
            </span>
            <span className="rounded-full px-2.5 py-1 font-medium" style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--text-secondary)' }}>
              Banglish
            </span>
          </div>
        );
      case 'notes':
        return (
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span className="rounded-md border px-2 py-0.5" style={{ borderColor: 'var(--border)' }}>{t.notes.polish}</span>
            <span className="rounded-md border px-2 py-0.5" style={{ borderColor: 'var(--border)' }}>{t.notes.summarize}</span>
          </div>
        );
      case 'tasks':
        return (
          <div className="flex items-center gap-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-hover)' }}>
              <div className="h-full w-2/3 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
            </div>
            <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>25:00</span>
          </div>
        );
      case 'translate':
        return (
          <div className="flex items-center gap-2 text-[11.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            <span>Simple</span>
            <ArrowRight className="h-3 w-3" style={{ color: 'var(--accent)' }} />
            <span style={{ color: 'var(--text)' }}>সহজ ও সুন্দর</span>
          </div>
        );
      case 'code':
        return (
          <div
            className="font-mono-code truncate rounded-lg px-2.5 py-1 text-[11px]"
            style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--text-secondary)' }}
          >
            const data = await fetchJson(url);
          </div>
        );
      case 'privacy':
        return (
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: 'var(--sage)' }}>
            <Check className="h-3.5 w-3.5" />
            <span>{t.workspace.localBadge}</span>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      {/* Top Navigation */}
      <Navbar
        t={t}
        lang={lang}
        theme={theme}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
        onOpenCommand={() => setCommandOpen(true)}
        onOpenFullscreen={() => setFullscreen(true)}
      />

      <main>
        {/* Hero + Live Workspace Stage */}
        <section id="home" className="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-28">
          {/* Subtle atmospheric glow & architectural dot pattern */}
          <div className="hero-ambient pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            {/* Centered Hero Text */}
            <div className="mx-auto max-w-3xl text-center">
              <div
                className="animate-fade-up inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                <span>{t.hero.badge}</span>
              </div>

              <h1
                className="animate-fade-up-delay-1 mt-6 text-4xl font-bold tracking-[-0.03em] sm:text-5xl lg:text-[58px] lg:leading-[1.08]"
                style={{ color: 'var(--text)' }}
              >
                {t.hero.titleStart}{' '}
                {lang === 'en' ? (
                  <span
                    className="font-serif-accent text-[1.14em] font-normal tracking-normal italic"
                    style={{ color: 'var(--accent)' }}
                  >
                    {t.hero.titleAccent}
                  </span>
                ) : (
                  <span style={{ color: 'var(--accent)' }}>{t.hero.titleAccent}</span>
                )}{' '}
                {t.hero.titleEnd}
              </h1>

              <p
                className="animate-fade-up-delay-2 mx-auto mt-5 max-w-xl text-base leading-relaxed sm:text-[17px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t.hero.subtitle}
              </p>

              {/* Signature Instant Smart Command Bar */}
              <form
                onSubmit={handleHeroSubmit}
                className="animate-fade-up-delay-2 mx-auto mt-8 max-w-2xl"
              >
                <div
                  className="flex items-center gap-2.5 rounded-full border p-2 pl-5 transition-all focus-within:border-[var(--accent-border)] focus-within:ring-4 focus-within:ring-[var(--accent-glow)]"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border-strong)',
                    boxShadow: 'var(--shadow-md)',
                  }}
                >
                  <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  <input
                    type="text"
                    value={heroPrompt}
                    onChange={(e) => setHeroPrompt(e.target.value)}
                    placeholder={t.hero.placeholder}
                    aria-label={t.hero.placeholder}
                    className="min-w-0 flex-1 bg-transparent py-1.5 text-sm focus:outline-none sm:text-[15px]"
                    style={{ color: 'var(--text)' }}
                  />
                  <button
                    type="submit"
                    aria-label={t.hero.send}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-all hover:scale-[1.03] active:scale-[0.97]"
                    style={{
                      backgroundColor: 'var(--accent)',
                      boxShadow: '0 6px 16px -4px rgba(217, 78, 40, 0.5)',
                    }}
                  >
                    <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
                  </button>
                </div>

                {/* Calm One-Click Suggestion Chips */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    {t.hero.tryLabel}
                  </span>
                  {t.hero.suggestions.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleSendMessage(item.prompt, true)}
                      className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </form>
            </div>

            {/* Live Interactive Polash AI OS Window */}
            <section
              id="workspace"
              ref={workspaceRef}
              className={`${fullscreen ? '' : 'animate-fade-up-delay-3'} mt-12 scroll-mt-24 sm:mt-16`}
              aria-label={t.workspace.eyebrow}
            >
              {fullscreen && <div className="h-[590px] sm:h-[600px]" aria-hidden="true" />}
              <WorkspaceWindow
                t={t}
                lang={lang}
                theme={theme}
                activeApp={activeApp}
                fullscreen={fullscreen}
                onSelectApp={setActiveApp}
                onToggleFullscreen={() => setFullscreen((v) => !v)}
                onOpenCommand={() => setCommandOpen(true)}
                onToggleTheme={toggleTheme}
                onToggleLang={toggleLang}
                messages={messages}
                streamingId={streamingId}
                onSendMessage={(p) => handleSendMessage(p, false)}
                onClearMessages={handleClearMessages}
                notes={notes}
                selectedNoteId={selectedNoteId}
                onSelectNote={setSelectedNoteId}
                onCreateNote={handleCreateNote}
                onUpdateNote={handleUpdateNote}
                onDeleteNote={handleDeleteNote}
                onSaveToNote={handleSaveToNote}
                tasks={tasks}
                onAddTask={handleAddTask}
                onAddTasks={handleAddTasks}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onSmartSortTasks={handleSmartSortTasks}
                onClearDoneTasks={handleClearDoneTasks}
                onCopyToast={() => showToast(t.toasts.copied)}
                onNotify={(msg) => showToast(msg)}
                onFocusComplete={() => showToast(t.toasts.focusComplete)}
              />

              <p
                className="mt-4 text-center text-xs sm:text-[13px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.workspace.subtitle}
              </p>
            </section>
          </div>
        </section>

        {/* Core Apps Section (Clean, Airy 3x2 Grid) */}
        <section
          id="apps"
          className="scroll-mt-20 border-t py-20 sm:py-28"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: 'var(--accent)' }}
              >
                {t.bento.eyebrow}
              </p>
              <h2
                className="mt-2.5 text-3xl font-bold tracking-tight sm:text-4xl"
                style={{ color: 'var(--text)' }}
              >
                {t.bento.title}
              </h2>
              <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
                {t.bento.subtitle}
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {t.bento.cards.map((card) => {
                const Icon = getBentoIcon(card.id);
                const isApp = card.id !== 'privacy';

                return (
                  <div
                    key={card.id}
                    onClick={isApp ? () => openAppAndFocus(card.id as AppId) : undefined}
                    role={isApp ? 'button' : undefined}
                    tabIndex={isApp ? 0 : undefined}
                    onKeyDown={
                      isApp
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openAppAndFocus(card.id as AppId);
                            }
                          }
                        : undefined
                    }
                    className={`group flex flex-col justify-between rounded-3xl border p-6 transition-all duration-200 ${
                      isApp
                        ? 'cursor-pointer hover:-translate-y-1 hover:border-[var(--accent-border)]'
                        : ''
                    }`}
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div
                          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
                          style={{
                            backgroundColor:
                              card.id === 'privacy' ? 'var(--sage-soft)' : 'var(--accent-soft)',
                            color: card.id === 'privacy' ? 'var(--sage)' : 'var(--accent)',
                          }}
                        >
                          <Icon className="h-5 w-5" />
                        </div>

                        {isApp ? (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-medium opacity-70 transition-all group-hover:translate-x-0.5 group-hover:text-[var(--accent)] group-hover:opacity-100"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {t.bento.open}
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                            style={{
                              backgroundColor: 'var(--sage-soft)',
                              color: 'var(--sage)',
                            }}
                          >
                            {card.tag}
                          </span>
                        )}
                      </div>

                      <h3
                        className="mt-5 text-[17px] font-semibold tracking-tight"
                        style={{ color: 'var(--text)' }}
                      >
                        {card.title}
                      </h3>
                      <p
                        className="mt-1.5 text-sm leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {card.desc}
                      </p>
                    </div>

                    <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                      {renderCardMicroPreview(card.id)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works (Open, Minimal 3-Step Flow) */}
        <section
          id="how"
          className="scroll-mt-20 border-t py-20 sm:py-28"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-xl">
              <p
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: 'var(--accent)' }}
              >
                {t.how.eyebrow}
              </p>
              <h2
                className="mt-2.5 text-3xl font-bold tracking-tight sm:text-4xl"
                style={{ color: 'var(--text)' }}
              >
                {t.how.title}
              </h2>
              <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
                {t.how.subtitle}
              </p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3 md:gap-10">
              {t.how.steps.map((step) => (
                <div
                  key={step.num}
                  className="border-t pt-6"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  <span
                    className="font-mono-code text-sm font-semibold"
                    style={{ color: 'var(--accent)' }}
                  >
                    {step.num}
                  </span>
                  <h3
                    className="mt-3 text-lg font-semibold tracking-tight"
                    style={{ color: 'var(--text)' }}
                  >
                    {step.title}
                  </h3>
                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Quiet Highlights Strip */}
            <div
              className="mt-16 grid grid-cols-2 gap-4 rounded-3xl border p-6 sm:grid-cols-4 sm:gap-6"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
              }}
            >
              {t.how.highlights.map((item) => (
                <div key={item.label} className="text-center sm:text-left">
                  <p className="text-base font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Callout Card */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div
              className="relative overflow-hidden rounded-[32px] border px-6 py-14 text-center sm:px-12 sm:py-20"
              style={{
                backgroundColor: 'var(--cta-bg)',
                borderColor: 'var(--border)',
                color: 'var(--cta-text)',
              }}
            >
              {/* Soft warm Polash light wash */}
              <div
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
                style={{
                  background:
                    'radial-gradient(520px 260px at 50% 0%, rgba(240, 101, 62, 0.28), transparent 70%), radial-gradient(360px 220px at 80% 100%, rgba(232, 146, 58, 0.14), transparent 70%)',
                }}
              />

              <div className="relative mx-auto flex max-w-xl flex-col items-center">
                <PolashEmblem size={60} className="animate-float-slow mb-6" />
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {t.cta.title}
                </h2>
                <p className="mt-3 text-base leading-relaxed" style={{ color: 'var(--cta-muted)' }}>
                  {t.cta.subtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFullscreen(true)}
                    className="inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-all hover:scale-[1.02] active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--accent)',
                      boxShadow: '0 10px 28px -6px rgba(240, 101, 62, 0.55)',
                    }}
                  >
                    <span>{t.cta.primary}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommandOpen(true)}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/8 px-5 text-sm font-medium text-white transition hover:bg-white/14"
                  >
                    <Search className="h-4 w-4" />
                    <span>{t.cta.secondary}</span>
                    <span className="font-mono-code text-[11px] opacity-70">⌘K</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer
        className="border-t py-8"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <PolashLogo size={26} />
            <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
              {t.brand}
            </span>
            <span className="hidden text-xs sm:inline" style={{ color: 'var(--text-muted)' }}>
              · {t.footer.tagline}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            <a href="#workspace" className="transition hover:text-[var(--text)]">
              {t.nav.workspace}
            </a>
            <a href="#apps" className="transition hover:text-[var(--text)]">
              {t.nav.apps}
            </a>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="transition hover:text-[var(--text)]"
            >
              {t.footer.shortcuts}
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="transition hover:text-[var(--accent)]"
            >
              {lang === 'en' ? 'বাংলা' : 'English'}
            </button>
            <span style={{ color: 'var(--text-muted)' }}>{t.footer.rights}</span>
          </div>
        </div>
      </footer>

      {/* Command Palette (⌘K / Ctrl+K) */}
      <CommandPalette
        open={commandOpen}
        t={t}
        theme={theme}
        notes={notes}
        tasks={tasks}
        onClose={() => setCommandOpen(false)}
        onOpenApp={openAppAndFocus}
        onAsk={(prompt) => handleSendMessage(prompt, true)}
        onSelectNote={(id) => {
          setSelectedNoteId(id);
          openAppAndFocus('notes');
        }}
        onToggleFullscreen={() => setFullscreen((v) => !v)}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
        onCreateNote={handleCreateNote}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {/* Keyboard Shortcuts Modal */}
      <ShortcutsModal
        open={shortcutsOpen}
        t={t}
        onClose={() => setShortcutsOpen(false)}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          className="animate-scale-in fixed right-4 bottom-4 z-[70] flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-medium shadow-xl sm:right-6 sm:bottom-6"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text)',
          }}
          role="status"
          aria-live="polite"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: 'var(--accent)' }}
          />
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                setToast(null);
              }}
              className="rounded-lg px-2 py-1 font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
