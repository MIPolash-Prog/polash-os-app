# Polash AI OS — Workspace App

A calm, on-device workspace for busy days: chat with Polash, notes,
tasks with a 25-minute focus timer, English ⇄ বাংলা translation, and a
small code/text studio. Works in English, বাংলা and Banglish.
Everything is saved only in your browser (localStorage) — no account,
no uploads.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Structure

- `src/App.tsx` — landing page, state, shortcuts, toasts
- `src/components/WorkspaceWindow.tsx` — Assistant, Notes, Tasks, Translate, Code
- `src/components/Navbar.tsx`, `CommandPalette.tsx`, `ShortcutsModal.tsx`, `PolashLogo.tsx`
- `src/data/translations.ts` — English / বাংলা copy + starter notes & tasks
- `src/utils/aiEngine.ts` — offline assistant replies, translation, polish/summarize
- `src/index.css` — design tokens (light & dark), fonts, animations
