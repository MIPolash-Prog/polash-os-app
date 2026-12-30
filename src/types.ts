export type Theme = 'light' | 'dark';
export type Language = 'en' | 'bn';
export type AppId = 'assistant' | 'notes' | 'tasks' | 'translate' | 'code';
export type TaskPriority = 'focus' | 'quick' | 'later';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  followUps?: string[];
  suggestedTasks?: { title: string; priority: TaskPriority }[];
  noteTitle?: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  pinned: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  priority: TaskPriority;
  createdAt: string;
}

export interface ToastItem {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface Translation {
  brand: string;
  nav: {
    workspace: string;
    apps: string;
    how: string;
    search: string;
    openWorkspace: string;
    exitFullscreen: string;
  };
  hero: {
    badge: string;
    titleStart: string;
    titleAccent: string;
    titleEnd: string;
    subtitle: string;
    placeholder: string;
    send: string;
    tryLabel: string;
    suggestions: { label: string; prompt: string }[];
  };
  workspace: {
    eyebrow: string;
    subtitle: string;
    localBadge: string;
    appNames: Record<AppId, string>;
  };
  assistant: {
    title: string;
    placeholder: string;
    emptyTitle: string;
    emptyDesc: string;
    clear: string;
    you: string;
    thinking: string;
    saveNote: string;
    addTasks: string;
    suggestions: string[];
  };
  notes: {
    untitled: string;
    polish: string;
    summarize: string;
    polished: string;
    summarized: string;
    newNote: string;
    search: string;
    noNotes: string;
    noResults: string;
    selectNote: string;
    delete: string;
    pin: string;
    unpin: string;
    updated: string;
    words: string;
    characters: string;
    titlePlaceholder: string;
    contentPlaceholder: string;
  };
  tasks: {
    title: string;
    addPlaceholder: string;
    add: string;
    focus: string;
    quick: string;
    later: string;
    smartSort: string;
    clearDone: string;
    empty: string;
    focusSession: string;
    focusHint: string;
    start: string;
    pause: string;
    reset: string;
    done: string;
  };
  translate: {
    title: string;
    subtitle: string;
    inputPlaceholder: string;
    button: string;
    swap: string;
    copy: string;
    fromEnglish: string;
    toBangla: string;
    fromBangla: string;
    toEnglish: string;
    examples: string;
    outputPlaceholder: string;
  };
  code: {
    title: string;
    subtitle: string;
    inputLabel: string;
    outputLabel: string;
    placeholder: string;
    formatJson: string;
    uppercase: string;
    lowercase: string;
    titleCase: string;
    trim: string;
    copy: string;
    clear: string;
    words: string;
    lines: string;
    characters: string;
    jsonError: string;
    outputPlaceholder: string;
  };
  command: {
    placeholder: string;
    openApp: string;
    actions: string;
    askPolash: string;
    notes: string;
    tasks: string;
    noResults: string;
    toggleTheme: string;
    darkMode: string;
    lightMode: string;
    toggleLanguage: string;
    toggleFullscreen: string;
    enterFullscreen: string;
    exitFullscreen: string;
    createNote: string;
    shortcuts: string;
    hintNavigate: string;
    hintSelect: string;
    hintClose: string;
  };
  shortcuts: {
    title: string;
    subtitle: string;
    close: string;
    items: { keys: string; desc: string }[];
  };
  toasts: {
    clearedChat: string;
    savedNote: string;
    open: string;
    addedTasks: (count: number) => string;
    sortedTasks: string;
    copied: string;
    focusComplete: string;
  };
  bento: {
    eyebrow: string;
    title: string;
    subtitle: string;
    open: string;
    cards: { id: AppId | 'privacy'; title: string; desc: string; tag?: string }[];
  };
  how: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: { num: string; title: string; desc: string }[];
    highlights: { label: string; detail: string }[];
  };
  cta: {
    title: string;
    subtitle: string;
    primary: string;
    secondary: string;
  };
  footer: {
    tagline: string;
    shortcuts: string;
    rights: string;
  };
  common: {
    close: string;
    copy: string;
    copied: string;
  };
}
