import { useEffect, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  CheckSquare,
  Code2,
  Copy,
  FileText,
  Languages,
  Maximize2,
  MessageSquare,
  Minimize2,
  Moon,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
  Trash2,
} from 'lucide-react';
import type {
  AppId,
  ChatMessage,
  Language,
  NoteItem,
  TaskItem,
  TaskPriority,
  Theme,
  Translation,
} from '../types';
import { polishText, summarizeText, translateSimple } from '../utils/aiEngine';
import { PolashEmblem, PolashLogo } from './PolashLogo';

interface WorkspaceWindowProps {
  t: Translation;
  lang: Language;
  theme: Theme;
  activeApp: AppId;
  fullscreen: boolean;
  onSelectApp: (app: AppId) => void;
  onToggleFullscreen: () => void;
  onOpenCommand: () => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  messages: ChatMessage[];
  streamingId: string | null;
  onSendMessage: (prompt: string) => void;
  onClearMessages: () => void;
  notes: NoteItem[];
  selectedNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onUpdateNote: (id: string, patch: Partial<NoteItem>) => void;
  onDeleteNote: (id: string) => void;
  onSaveToNote: (title: string, content: string) => void;
  tasks: TaskItem[];
  onAddTask: (title: string, priority: TaskPriority) => void;
  onAddTasks: (items: { title: string; priority: TaskPriority }[]) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onSmartSortTasks: () => void;
  onClearDoneTasks: () => void;
  onCopyToast: () => void;
  onNotify: (msg: string) => void;
  onFocusComplete: () => void;
}

const APP_ORDER: AppId[] = ['assistant', 'notes', 'tasks', 'translate', 'code'];
const FOCUS_SECONDS = 25 * 60;

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function WorkspaceWindow(props: WorkspaceWindowProps) {
  const {
    t, lang, theme, activeApp, fullscreen,
    onSelectApp, onToggleFullscreen, onOpenCommand, onToggleTheme, onToggleLang,
    messages, streamingId, onSendMessage, onClearMessages,
    notes, selectedNoteId, onSelectNote, onCreateNote, onUpdateNote, onDeleteNote, onSaveToNote,
    tasks, onAddTask, onAddTasks, onToggleTask, onDeleteTask, onSmartSortTasks, onClearDoneTasks,
    onCopyToast, onNotify, onFocusComplete,
  } = props;

  /* ---- shared ---- */
  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onCopyToast();
    } catch {
      onNotify(t.common.copied);
    }
  };

  const appIcons: Record<AppId, React.ReactNode> = {
    assistant: <MessageSquare className="h-4 w-4" />,
    notes: <FileText className="h-4 w-4" />,
    tasks: <CheckSquare className="h-4 w-4" />,
    translate: <Languages className="h-4 w-4" />,
    code: <Code2 className="h-4 w-4" />,
  };

  /* ---- assistant ---- */
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, streamingId, activeApp]);

  /* ---- notes ---- */
  const [noteQuery, setNoteQuery] = useState('');
  const visibleNotes = notes.filter((n) => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return true;
    return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
  });
  const selectedNote = notes.find((n) => n.id === selectedNoteId) ?? null;

  /* ---- tasks + focus timer ---- */
  const [taskDraft, setTaskDraft] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('focus');
  const [focusLeft, setFocusLeft] = useState(FOCUS_SECONDS);
  const [focusRunning, setFocusRunning] = useState(false);

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  useEffect(() => {
    if (focusRunning && focusLeft === 0) {
      setFocusRunning(false);
      onFocusComplete();
    }
  }, [focusLeft, focusRunning, onFocusComplete]);

  const doneCount = tasks.filter((task) => task.completed).length;
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  /* ---- translate ---- */
  const [trText, setTrText] = useState('');
  const [trDir, setTrDir] = useState<'en-bn' | 'bn-en'>(lang === 'bn' ? 'bn-en' : 'en-bn');
  const [trOut, setTrOut] = useState('');
  const trExamples =
    trDir === 'en-bn'
      ? ['Good morning, how are you?', 'Thank you for your help', 'I am at home today']
      : ['আপনি কেমন আছেন?', 'আমি বাড়িতে আছি', 'ধন্যবাদ আপনার সাহায্যের জন্য'];

  /* ---- code ---- */
  const [codeIn, setCodeIn] = useState('');
  const [codeOut, setCodeOut] = useState('');
  const codeStats = {
    words: codeIn.trim() ? codeIn.trim().split(/\s+/).length : 0,
    lines: codeIn ? codeIn.split('\n').length : 0,
    chars: codeIn.length,
  };

  const titlebarBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all hover:-translate-y-px';

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-[60] flex flex-col'
          : 'flex h-[590px] flex-col overflow-hidden rounded-[28px] border sm:h-[600px]'
      }
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      {/* Window title bar */}
      <div
        className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)' }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <i className="block h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <i className="block h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <i className="block h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <PolashLogo size={20} />
          <span className="truncate text-sm font-semibold" style={{ color: 'var(--text)' }}>
            {t.brand} — {t.workspace.appNames[activeApp]}
          </span>
          <span className="hidden text-xs lg:inline" style={{ color: 'var(--text-muted)' }}>
            {t.workspace.eyebrow}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLang}
            className={`${titlebarBtn} w-auto px-2.5 text-[12px] font-bold`}
            style={{ borderColor: 'var(--border)', color: 'var(--accent)', backgroundColor: 'var(--surface)' }}
            aria-label={t.command.toggleLanguage}
            title={t.command.toggleLanguage}
          >
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className={titlebarBtn}
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
            aria-label={t.command.toggleTheme}
            title={t.command.toggleTheme}
          >
            {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onOpenCommand}
            className={titlebarBtn}
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
            aria-label={t.nav.search}
            title={`${t.nav.search} (⌘K)`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className={titlebarBtn}
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
            aria-label={fullscreen ? t.nav.exitFullscreen : t.nav.openWorkspace}
            title={fullscreen ? t.nav.exitFullscreen : t.nav.openWorkspace}
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        {/* Sidebar / mobile tab bar */}
        <aside
          className="flex gap-1 overflow-x-auto border-b p-2 sm:w-52 sm:shrink-0 sm:flex-col sm:overflow-y-auto sm:border-r sm:p-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)' }}
          aria-label={t.workspace.eyebrow}
        >
          {APP_ORDER.map((app) => {
            const active = app === activeApp;
            return (
              <button
                key={app}
                type="button"
                onClick={() => onSelectApp(app)}
                className="flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-all hover:-translate-y-px"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
                aria-pressed={active}
              >
                {appIcons[app]}
                <span>{t.workspace.appNames[app]}</span>
              </button>
            );
          })}
          <div
            className="mt-auto hidden items-center gap-2 rounded-2xl px-3.5 py-3 text-xs leading-snug sm:flex"
            style={{ color: 'var(--sage)', backgroundColor: 'var(--sage-soft)' }}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{t.workspace.localBadge}</span>
          </div>
        </aside>

        {/* App panes */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {activeApp === 'assistant' && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div
                className="flex items-center justify-between border-b px-5 py-3"
                style={{ borderColor: 'var(--border)' }}
              >
                <h3 className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                  {t.assistant.title}
                </h3>
                <button
                  type="button"
                  onClick={onClearMessages}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.assistant.clear}
                </button>
              </div>

              <div ref={scrollRef} className="nice-scroll min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-5">
                {messages.length === 0 ? (
                  <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center text-center">
                    <PolashEmblem size={52} className="animate-float-slow mb-4" />
                    <p className="text-base font-semibold" style={{ color: 'var(--text)' }}>{t.assistant.emptyTitle}</p>
                    <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {t.assistant.emptyDesc}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {t.assistant.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onSendMessage(s)}
                          className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all hover:-translate-y-0.5"
                          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {messages.map((m) => {
                      const isUser = m.role === 'user';
                      const isStreaming = streamingId === m.id;
                      return (
                        <div key={m.id} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
                          <span
                            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
                            style={
                              isUser
                                ? { backgroundColor: 'var(--surface-hover)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }
                                : { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border)', color: 'var(--accent)' }
                            }
                            aria-hidden="true"
                          >
                            {isUser ? t.assistant.you.charAt(0) : <PolashEmblem size={18} />}
                          </span>
                          <div className={`max-w-[82%] sm:max-w-[74%] ${isUser ? 'text-right' : ''}`}>
                            <div
                              className="inline-block rounded-3xl px-4 py-3 text-left text-sm leading-relaxed whitespace-pre-wrap break-words"
                              style={
                                isUser
                                  ? { backgroundColor: 'var(--accent)', color: '#fff', borderBottomRightRadius: 8 }
                                  : { backgroundColor: 'var(--surface-soft)', border: '1px solid var(--border)', color: 'var(--text)', borderBottomLeftRadius: 8 }
                              }
                            >
                              {m.content}
                              {isStreaming && (
                                <span className="ml-1 inline-flex items-center gap-1 align-middle" aria-label={t.assistant.thinking}>
                                  <i className="stream-dot block h-1.5 w-1.5 rounded-full bg-current" />
                                  <i className="stream-dot block h-1.5 w-1.5 rounded-full bg-current" />
                                  <i className="stream-dot block h-1.5 w-1.5 rounded-full bg-current" />
                                </span>
                              )}
                            </div>
                            <p className="font-mono-code mt-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              {m.timestamp}
                            </p>

                            {!isUser && !isStreaming && m.content && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onSaveToNote(m.noteTitle || t.notes.untitled, m.content)}
                                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:-translate-y-px"
                                  style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                                >
                                  <FileText className="h-3 w-3" /> {t.assistant.saveNote}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void copyText(m.content)}
                                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:-translate-y-px"
                                  style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                                >
                                  <Copy className="h-3 w-3" /> {t.common.copy}
                                </button>
                                {(m.suggestedTasks ?? []).map((task) => (
                                  <button
                                    key={task.title}
                                    type="button"
                                    onClick={() => onAddTasks([task])}
                                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:-translate-y-px"
                                    style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }}
                                    title={t.assistant.addTasks}
                                  >
                                    <Plus className="h-3 w-3" /> {task.title}
                                  </button>
                                ))}
                              </div>
                            )}
                            {!isUser && !isStreaming && (m.followUps?.length ?? 0) > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {m.followUps!.map((f) => (
                                  <button
                                    key={f}
                                    type="button"
                                    onClick={() => onSendMessage(f)}
                                    className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:-translate-y-px"
                                    style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface-soft)' }}
                                  >
                                    {f}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <form
                className="flex items-center gap-2 border-t p-3 sm:p-4"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)' }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  onSendMessage(draft);
                  setDraft('');
                }}
              >
                <Sparkles className="ml-1 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t.assistant.placeholder}
                  aria-label={t.assistant.placeholder}
                  className="min-w-0 flex-1 rounded-full border px-4 py-2.5 text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label={t.hero.send}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
                  style={{ backgroundColor: 'var(--accent)', boxShadow: '0 6px 16px -4px rgba(217, 78, 40, 0.5)' }}
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}

          {activeApp === 'notes' && (
            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
              {/* Notes list */}
              <div
                className="flex max-h-44 shrink-0 flex-col border-b md:max-h-none md:w-64 md:border-r md:border-b-0"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)' }}
              >
                <div className="flex items-center gap-2 p-3">
                  <div
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-full border px-3 py-2"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                  >
                    <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    <input
                      value={noteQuery}
                      onChange={(e) => setNoteQuery(e.target.value)}
                      placeholder={t.notes.search}
                      aria-label={t.notes.search}
                      className="min-w-0 flex-1 bg-transparent text-[13px] focus:outline-none"
                      style={{ color: 'var(--text)' }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onCreateNote}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap text-white transition-all hover:scale-[1.03] active:scale-[0.97]"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    <Plus className="h-3.5 w-3.5" /> {t.notes.newNote}
                  </button>
                </div>
                <div className="nice-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
                  {visibleNotes.length === 0 ? (
                    <p className="px-2 py-6 text-center text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {notes.length === 0 ? t.notes.noNotes : t.notes.noResults}
                    </p>
                  ) : (
                    visibleNotes.map((note) => {
                      const active = note.id === selectedNoteId;
                      return (
                        <button
                          key={note.id}
                          type="button"
                          onClick={() => onSelectNote(note.id)}
                          className="w-full rounded-2xl border px-3.5 py-3 text-left transition-all hover:-translate-y-px"
                          style={{
                            backgroundColor: active ? 'var(--surface)' : 'transparent',
                            borderColor: active ? 'var(--accent-border)' : 'var(--border)',
                            boxShadow: active ? 'var(--shadow-sm)' : 'none',
                          }}
                          aria-pressed={active}
                        >
                          <span className="flex items-center gap-1.5 text-sm font-semibold">
                            <span className="truncate" style={{ color: 'var(--text)' }}>
                              {note.title.trim() || t.notes.untitled}
                            </span>
                            {note.pinned && <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />}
                          </span>
                          <span
                            className="mt-1 line-clamp-2 block text-xs leading-relaxed"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {note.content || '—'}
                          </span>
                          <span className="font-mono-code mt-1.5 block text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {t.notes.updated} · {note.updatedAt}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Note editor */}
              <div className="flex min-h-0 min-w-0 flex-1 flex-col p-4 sm:p-5">
                {selectedNote ? (
                  <>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateNote(selectedNote.id, { pinned: !selectedNote.pinned })}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                        style={{
                          borderColor: selectedNote.pinned ? 'var(--accent-border)' : 'var(--border)',
                          color: selectedNote.pinned ? 'var(--accent)' : 'var(--text-secondary)',
                          backgroundColor: selectedNote.pinned ? 'var(--accent-soft)' : 'var(--surface)',
                        }}
                        aria-pressed={selectedNote.pinned}
                      >
                        <Pin className="h-3.5 w-3.5" /> {selectedNote.pinned ? t.notes.unpin : t.notes.pin}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateNote(selectedNote.id, { content: polishText(selectedNote.content) });
                          onNotify(t.notes.polished);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                      >
                        <Sparkles className="h-3.5 w-3.5" /> {t.notes.polish}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateNote(selectedNote.id, { content: summarizeText(selectedNote.content) });
                          onNotify(t.notes.summarized);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                      >
                        <FileText className="h-3.5 w-3.5" /> {t.notes.summarize}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(selectedNote.id)}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', backgroundColor: 'var(--surface)' }}
                        aria-label={t.notes.delete}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> {t.notes.delete}
                      </button>
                    </div>
                    <input
                      value={selectedNote.title}
                      onChange={(e) => onUpdateNote(selectedNote.id, { title: e.target.value })}
                      placeholder={t.notes.titlePlaceholder}
                      aria-label={t.notes.titlePlaceholder}
                      className="w-full border-b bg-transparent pb-2 text-lg font-semibold tracking-tight focus:outline-none"
                      style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                    />
                    <textarea
                      value={selectedNote.content}
                      onChange={(e) => onUpdateNote(selectedNote.id, { content: e.target.value })}
                      placeholder={t.notes.contentPlaceholder}
                      aria-label={t.notes.contentPlaceholder}
                      className="nice-scroll mt-3 min-h-0 flex-1 resize-none bg-transparent text-sm leading-relaxed focus:outline-none"
                      style={{ color: 'var(--text-secondary)' }}
                    />
                    <p className="font-mono-code mt-3 border-t pt-3 text-[11px]" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                      {t.notes.updated} {selectedNote.updatedAt} ·{' '}
                      {selectedNote.content.trim() ? selectedNote.content.trim().split(/\s+/).length : 0} {t.notes.words} ·{' '}
                      {selectedNote.content.length} {t.notes.characters}
                    </p>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-center">
                    <p className="max-w-xs text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {t.notes.selectNote}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeApp === 'tasks' && (
            <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
              <div className="grid items-start gap-5 lg:grid-cols-[1fr_290px]">
                <div>
                  <div className="mb-4 flex items-end justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                        {t.tasks.title}
                      </h3>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {doneCount}/{tasks.length} {t.tasks.done}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={onSmartSortTasks}
                        className="rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                      >
                        {t.tasks.smartSort}
                      </button>
                      <button
                        type="button"
                        onClick={onClearDoneTasks}
                        className="rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', backgroundColor: 'var(--surface)' }}
                      >
                        {t.tasks.clearDone}
                      </button>
                    </div>
                  </div>

                  <div className="mb-4 h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-hover)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${progress}%`, backgroundColor: 'var(--accent)' }}
                    />
                  </div>

                  <form
                    className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!taskDraft.trim()) return;
                      onAddTask(taskDraft.trim(), taskPriority);
                      setTaskDraft('');
                    }}
                  >
                    <input
                      value={taskDraft}
                      onChange={(e) => setTaskDraft(e.target.value)}
                      placeholder={t.tasks.addPlaceholder}
                      aria-label={t.tasks.addPlaceholder}
                      className="min-w-0 flex-1 rounded-full border px-4 py-2.5 text-sm focus:outline-none"
                      style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text)' }}
                    />
                    <div className="flex items-center gap-1.5">
                      {(['focus', 'quick', 'later'] as TaskPriority[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setTaskPriority(p)}
                          className="rounded-full border px-3 py-2 text-xs font-semibold transition"
                          style={{
                            borderColor: taskPriority === p ? 'var(--accent-border)' : 'var(--border)',
                            backgroundColor: taskPriority === p ? 'var(--accent-soft)' : 'var(--surface)',
                            color: taskPriority === p ? 'var(--accent)' : 'var(--text-muted)',
                          }}
                          aria-pressed={taskPriority === p}
                        >
                          {t.tasks[p]}
                        </button>
                      ))}
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-white transition-all hover:scale-[1.03] active:scale-[0.97]"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        <Plus className="h-3.5 w-3.5" /> {t.tasks.add}
                      </button>
                    </div>
                  </form>

                  {tasks.length === 0 ? (
                    <p className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>{t.tasks.empty}</p>
                  ) : (
                    <ul className="space-y-2">
                      {tasks.map((task) => (
                        <li
                          key={task.id}
                          className="group flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition hover:-translate-y-px"
                          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)' }}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition"
                            style={{
                              borderColor: task.completed ? 'var(--accent)' : 'var(--border-strong)',
                              backgroundColor: task.completed ? 'var(--accent)' : 'transparent',
                              color: '#fff',
                            }}
                            aria-label={task.title}
                            aria-pressed={task.completed}
                          >
                            {task.completed && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </button>
                          <span
                            className="min-w-0 flex-1 truncate text-sm"
                            style={{
                              color: task.completed ? 'var(--text-muted)' : 'var(--text)',
                              textDecoration: task.completed ? 'line-through' : 'none',
                            }}
                          >
                            {task.title}
                          </span>
                          <span
                            className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide"
                            style={
                              task.priority === 'focus'
                                ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                                : task.priority === 'quick'
                                  ? { backgroundColor: 'var(--sage-soft)', color: 'var(--sage)' }
                                  : { backgroundColor: 'var(--surface-hover)', color: 'var(--text-muted)' }
                            }
                          >
                            {t.tasks[task.priority]}
                          </span>
                          <span className="font-mono-code hidden shrink-0 text-[10px] md:inline" style={{ color: 'var(--text-muted)' }}>
                            {task.createdAt}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            className="shrink-0 transition hover:scale-110"
                            style={{ color: 'var(--text-muted)' }}
                            aria-label={t.notes.delete}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Focus timer */}
                <div
                  className="rounded-3xl border p-5 text-center"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)' }}
                >
                  <span
                    className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <Timer className="h-5 w-5" />
                  </span>
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{t.tasks.focusSession}</h4>
                  <p className="font-mono-code mt-3 text-5xl font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                    {formatClock(focusLeft)}
                  </p>
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-hover)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${((FOCUS_SECONDS - focusLeft) / FOCUS_SECONDS) * 100}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>{t.tasks.focusHint}</p>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFocusRunning((v) => !v)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-sm font-semibold text-white transition-all hover:scale-[1.03] active:scale-[0.97]"
                      style={{ backgroundColor: 'var(--accent)' }}
                    >
                      {focusRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      {focusRunning ? t.tasks.pause : t.tasks.start}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusRunning(false);
                        setFocusLeft(FOCUS_SECONDS);
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition hover:-translate-y-px"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                    >
                      <RotateCcw className="h-4 w-4" /> {t.tasks.reset}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeApp === 'translate' && (
            <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto w-full max-w-2xl">
                <h3 className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                  {t.translate.title}
                </h3>
                <p className="mt-0.5 text-sm" style={{ color: 'var(--text-muted)' }}>{t.translate.subtitle}</p>

                <div className="mt-5 flex items-center justify-center gap-3">
                  <span
                    className="rounded-full border px-4 py-1.5 text-sm font-semibold"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)', color: 'var(--text-secondary)' }}
                  >
                    {trDir === 'en-bn' ? t.translate.fromEnglish : t.translate.fromBangla}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTrDir((d) => (d === 'en-bn' ? 'bn-en' : 'en-bn'));
                      setTrOut('');
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all hover:rotate-180"
                    style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }}
                    aria-label={t.translate.swap}
                    title={t.translate.swap}
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                  </button>
                  <span
                    className="rounded-full px-4 py-1.5 text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    {trDir === 'en-bn' ? t.translate.toBangla : t.translate.toEnglish}
                  </span>
                </div>

                <textarea
                  value={trText}
                  onChange={(e) => setTrText(e.target.value)}
                  placeholder={t.translate.inputPlaceholder}
                  aria-label={t.translate.inputPlaceholder}
                  rows={4}
                  className="nice-scroll mt-5 w-full resize-none rounded-3xl border p-4 text-[15px] leading-relaxed focus:outline-none"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)', color: 'var(--text)' }}
                />

                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTrOut(translateSimple(trText, trDir))}
                    disabled={!trText.trim()}
                    className="inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-all hover:scale-[1.03] active:scale-[0.97] disabled:opacity-40"
                    style={{ backgroundColor: 'var(--accent)', boxShadow: '0 6px 16px -4px rgba(217, 78, 40, 0.5)' }}
                  >
                    <Languages className="h-4 w-4" /> {t.translate.button}
                  </button>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{t.translate.examples}</span>
                  {trExamples.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => {
                        setTrText(ex);
                        setTrOut('');
                      }}
                      className="rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                    >
                      {ex}
                    </button>
                  ))}
                </div>

                {trOut && (
                  <div
                    className="animate-scale-in mt-6 rounded-3xl border p-5"
                    style={{ borderColor: 'var(--accent-border)', backgroundColor: 'var(--accent-soft)' }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--accent)' }}>
                        {trDir === 'en-bn' ? t.translate.toBangla : t.translate.toEnglish}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyText(trOut)}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:-translate-y-px"
                        style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)', backgroundColor: 'var(--surface)' }}
                      >
                        <Copy className="h-3 w-3" /> {t.translate.copy}
                      </button>
                    </div>
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text)' }}>
                      {trOut}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeApp === 'code' && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="px-4 pt-4 sm:px-5">
                <h3 className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                  {t.code.title}
                </h3>
                <p className="mt-0.5 text-sm" style={{ color: 'var(--text-muted)' }}>{t.code.subtitle}</p>
              </div>

              <div
                className="mt-3 flex flex-wrap items-center gap-1.5 border-b px-4 py-3 sm:px-5"
                style={{ borderColor: 'var(--border)' }}
              >
                {[
                  { label: t.code.formatJson, icon: <Sparkles className="h-3.5 w-3.5" />, run: () => {
                      try {
                        setCodeOut(JSON.stringify(JSON.parse(codeIn), null, 2));
                      } catch {
                        onNotify(t.code.jsonError);
                      }
                    } },
                  { label: t.code.uppercase, run: () => setCodeOut(codeIn.toUpperCase()) },
                  { label: t.code.lowercase, run: () => setCodeOut(codeIn.toLowerCase()) },
                  { label: t.code.titleCase, run: () => setCodeOut(codeIn.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())) },
                  { label: t.code.trim, run: () => setCodeOut(codeIn.split('\n').map((l) => l.trim()).join('\n')) },
                ].map((tool) => (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={tool.run}
                    disabled={!codeIn}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px disabled:opacity-40"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)', backgroundColor: 'var(--surface)' }}
                  >
                    {tool.icon}
                    {tool.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => void copyText(codeOut)}
                  disabled={!codeOut}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white transition hover:-translate-y-px disabled:opacity-40"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Copy className="h-3.5 w-3.5" /> {t.code.copy}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCodeIn('');
                    setCodeOut('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:-translate-y-px"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', backgroundColor: 'var(--surface)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> {t.code.clear}
                </button>
                <span className="font-mono-code ml-auto hidden text-[11px] sm:inline" style={{ color: 'var(--text-muted)' }}>
                  {codeStats.words} {t.code.words} · {codeStats.lines} {t.code.lines} · {codeStats.chars} {t.code.characters}
                </span>
              </div>

              <div className="grid min-h-0 flex-1 gap-4 p-4 sm:p-5 md:grid-cols-2">
                <div className="flex min-h-0 flex-col">
                  <p className="mb-2 text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                    {t.code.inputLabel}
                  </p>
                  <textarea
                    value={codeIn}
                    onChange={(e) => setCodeIn(e.target.value)}
                    placeholder={t.code.placeholder}
                    aria-label={t.code.inputLabel}
                    spellCheck={false}
                    className="font-mono-code nice-scroll min-h-44 flex-1 resize-none rounded-3xl border p-4 text-[13px] leading-relaxed focus:outline-none md:min-h-0"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-soft)', color: 'var(--text)' }}
                  />
                </div>
                <div className="flex min-h-0 flex-col">
                  <p className="mb-2 text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--accent)' }}>
                    {t.code.outputLabel}
                  </p>
                  <textarea
                    value={codeOut}
                    readOnly
                    placeholder={t.code.outputPlaceholder}
                    aria-label={t.code.outputLabel}
                    spellCheck={false}
                    className="font-mono-code nice-scroll min-h-44 flex-1 resize-none rounded-3xl border p-4 text-[13px] leading-relaxed focus:outline-none md:min-h-0"
                    style={{ borderColor: 'var(--accent-border)', backgroundColor: 'var(--accent-soft)', color: 'var(--text)' }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
