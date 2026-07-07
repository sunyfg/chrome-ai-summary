# AGENTS.md — chrome-ai-summary

## Stack

- **Framework**: Plasmo v0.90.5 (Chrome extension framework, Manifest V3)
- **UI**: React 18.2 + inline styles (no CSS modules, no Tailwind)
- **Runtime**: Bun (lockfile: `bun.lock`). README and CI reference `pnpm` but the project uses bun.
- **TypeScript**: 5.3.3, `tsconfig.json` extends `plasmo/templates/tsconfig.base`

## Commands

| Command | Action |
|---|---|
| `bun run dev` | Dev server + hot reload → `build/chrome-mv3-dev/` |
| `bun run build` | Production build → `build/chrome-mv3-prod/` |
| `bun run package` | Zip for store submission |
| `npx tsc --noEmit` | Type-check without emitting |

Run `bun run build && npx tsc --noEmit` to verify before shipping.

## Entrypoints (`src/` files → extension parts)

Plasmo maps source files under `src/` to extension entrypoints when a `src/` directory exists:

| File | Extension part |
|---|---|
| `src/popup.tsx` | Popup UI (re-exports from `src/popup/IndexPopup`) |
| `src/content.ts` | Content script injected on http\://*/* and https\://*/* |
| `src/background.ts` | Service worker (persistent) |
| `src/options.tsx` | Options page (tab-based, opened via popup gear icon or right-click) |
| `src/tabs/history.tsx` | History page (opened via popup "查看全部" button or footer link) |
| (not used) `src/contents/*.ts` | Multi-content-script pattern |

**Important**: When a `src/` directory exists, Plasmo sets `sourceDirectory = src/` and scans for entrypoints inside `src/` only. Entrypoints must live under `src/`, not at the project root. Internal feature modules live in subdirectories (`src/popup/`, `src/options/`, `src/background/`, etc.) and are imported by the entrypoint stubs using relative paths.

## IPC architecture

```
Popup ──chrome.tabs.sendMessage──→ Content Script ("getPageContent")
Popup ──chrome.runtime.sendMessage──→ Background ("summarize")
Popup ──chrome.runtime.openOptionsPage──→ Options page (settings)
Popup ──chrome.tabs.create──→ History page (tabs/history.html)
```

Key rules for all three handlers:
- Must `return true` for async `sendResponse` (Chrome closes the channel otherwise).
- Popup uses `as { ... }` type assertions for message responses because `@types/chrome` generics clash with the patterns used here.
- Content script `action` field is a plain string dispatch (no enum/message-payload wrapper).

## Content extraction logic (`src/content/index.ts`)

Priority: `document.querySelector("article")` → `document.querySelector("main")` → `[role="main"]` → `document.body`. Strips nav, footer, aside, sidebar, ads, social, comments, scripts, iframes, SVGs. Caps output at 100k chars.

## AI fallback chain (`src/background/index.ts`)

1. Chrome built-in `aiOriginTrial.summarizer` (experimental, rarely available)
2. OpenAI-compatible API (default: `gpt-4o-mini`, configurable endpoint/key/model/prompt)

Chrome AI is attempted silently; if unavailable it falls through to the API. The user must configure an API key via the options page (gear icon in popup) — settings stored in `chrome.storage.sync`.

## History persistence

After each successful summarization, background saves a record to `chrome.storage.local` (key: `history`). Each record has `id`, `pageTitle`, `pageUrl`, `summary`, `timestamp`. Capped at 200 items. Popup reads/writes history directly from `chrome.storage.local` for display, individual delete, and clear-all operations.

The `src/tabs/history.tsx` page has two views: a list view with all records (showing title, URL, time, summary preview) and a detail view with the full summary, clickable URL, copy, and delete actions. The popup shows only the 3 most recent entries as a preview, linking to the full history page.

## Style

Prettier with `@ianvs/prettier-plugin-sort-imports`: `semi: false`, `singleQuote: false`, `trailingComma: "none"`, `bracketSameLine: true`. Import order: builtins → third-party → @plasmo/\* → @plasmohq/\* → ~\* → relative.

## Conventions

- React components: PascalCase, `.tsx`, default-export for each entrypoint.
- Inline `React.CSSProperties` objects for styles (no CSS files).
- Extension config embedded in `package.json` under `"manifest"` key (Plasmo convention).
- Settings stored in `chrome.storage.sync` (cross-device). History in `chrome.storage.local` (larger quota).
- Content extraction tries content script first (`chrome.tabs.sendMessage`), falls back to `chrome.scripting.executeScript` injection if content script is not available.
- `scripting` permission is declared in manifest to support the injection fallback.
- No test infrastructure exists (no test runner, no test files).

## TypeScript quirks

- Path alias `~*` maps to `./*` (baseUrl `.`), so `import { x } from "~/file"` works.
- `@types/chrome` version 0.0.258 is pinned — newer versions may break the `chrome.tabs.sendMessage` cast pattern used in `src/popup.tsx`.
- The `.plasmo/` directory is auto-generated; its `index.d.ts` re-exports `.plasmo/process.env` and `.plasmo/messaging` types. Do not edit manually.

## CI / release

Workflow in `.github/workflows/submit.yml` expects `pnpm` (Node 16), not bun. Uses `PlasmoHQ/bpp@v3` action for store publishing with `SUBMIT_KEYS` secret. The workflow caches `pnpm-lock.yaml` but the project has `bun.lock` — this may need updating if CI is ever run.
