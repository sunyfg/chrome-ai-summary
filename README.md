# AI Page Summary

A Chrome extension (Manifest V3) that summarizes any web page with one click. Built with [Plasmo](https://docs.plasmo.com/) framework.

![screenshot](assets/icon.png)

[中文文档](README.zh-CN.md)

## Features

- **One-click summarize** — click the extension icon, press "Summarize", get a summary
- **Smart content extraction** — automatically finds the main article content, strips navigation, ads, comments, and sidebars (100k char cap)
- **Dual AI backends** — tries Chrome's built-in experimental summarization API first, falls back to an OpenAI-compatible API
- **Fully configurable** — custom API endpoint, model, and prompt template persisted in `chrome.storage.sync`
- **Multi-provider** — works with OpenAI, DeepSeek, Qwen (Tongyi Qianwen), or any OpenAI-compatible API
- **Summary history** — persistent history with list/detail views, single delete (with confirmation) and clear-all, capped at 200 entries
- **State persistence** — popup recovers extracting/summarizing state after close/reopen via `chrome.storage.local`

## Quick Start

```bash
# Install dependencies
bun install

# Development server (hot reload)
bun run dev

# Production build
bun run build

# Type check
npx tsc --noEmit

# Package for store submission
bun run package
```

## Load into Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the output directory:
   - Development: `build/chrome-mv3-dev/`
   - Production: `build/chrome-mv3-prod/`

## Configuration

Click the extension icon → click **Settings** (gear icon) in the popup header.

| Field | Default | Description |
|---|---|---|
| API Endpoint | `https://api.openai.com/v1/chat/completions` | Any OpenAI-compatible chat endpoint |
| API Key | *(empty)* | Your API key (e.g., `sk-...`) |
| Model | `gpt-4o-mini` | Model identifier, e.g., `gpt-4o`, `deepseek-chat`, `qwen-plus` |
| Prompt | *(see below)* | Prompt template — uses `{content}` as a placeholder for page text |

Default prompt:

> 请用中文总结以下网页内容，提取核心要点，保持简洁明了：
>
> {content}

### Provider examples

| Provider | Endpoint | Common models |
|---|---|---|
| OpenAI | `https://api.openai.com/v1/chat/completions` | `gpt-4o-mini`, `gpt-4o` |
| DeepSeek | `https://api.deepseek.com/v1/chat/completions` | `deepseek-chat` |
| Qwen (阿里通义千问) | `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions` | `qwen-plus`, `qwen-turbo` |

## Screenshots

| Popup (idle) | Popup (summarizing) | Popup (result) |
|---|---|---|
| ![Popup idle](screenshots/screenshot-20260707-152610.png) | ![Popup summarizing](screenshots/screenshot-20260707-152753.png) | ![Popup result](screenshots/screenshot-20260707-152829.png) |
| | | |

| Settings page | History list | History detail |
|---|---|---|
| ![Settings](screenshots/screenshot-20260707-152633.png) | ![History list](screenshots/screenshot-20260707-152647.png) | ![History detail](screenshots/screenshot-20260707-153425.png) |

| Popup (error) | | |
|---|---|---|
| ![Popup error](screenshots/screenshot-20260707-152712.png) | | |

## Architecture

### IPC flow

```
                    chrome.tabs.sendMessage("getPageContent")
Popup ───────────────────────────────────────────────────→ Content Script
                                                              │
                                                    querySelector("article")
                                                    → main → [role="main"]
                                                    → body, strip noise
                                                              │
                                                    return plain text
                                                              │
                    chrome.runtime.sendMessage("summarize")   │
Popup ───────────────────────────────────────────────────→ Background
                                                              │
                                   ┌──────────────────────────┤
                                   ↓                          ↓
                         Chrome built-in AI        OpenAI-compatible API
                         (experimental)             (configured endpoint)
                                   │                          │
                                   └──────────┬───────────────┘
                                              ↓
                                     Save to history
                                   (chrome.storage.local)
                                              ↓
                                   Save summaryResult to
                                   chrome.storage.local
                                   (for popup state recovery)
                                              ↓
                                   Send response back to popup
                                              ↓
                                   Popup displays summary
```

### Entry points

| Source file | Extension part |
|---|---|
| `src/popup.tsx` | Popup UI — re-exports `Popup` from `src/popup/Popup.tsx` |
| `src/content.ts` | Content script — injected on `http://*/*` and `https://*/*` |
| `src/background.ts` | Service worker — persistent background script |
| `src/options.tsx` | Options page — opened via `chrome.runtime.openOptionsPage()` |
| `src/tabs/history.tsx` | History page — opened as a regular tab (`chrome.tabs.create()`) |

### Project structure

```
src/
├── popup.tsx              # Popup entrypoint
├── options.tsx            # Options page entrypoint
├── content.ts             # Content script entrypoint
├── background.ts          # Background service worker entrypoint
├── tabs/
│   └── history.tsx        # History page entrypoint
├── popup/
│   └── Popup.tsx          # Popup UI: summarize button, progress states, result display
├── options/
│   └── Page.tsx           # Settings form (API endpoint, key, model, prompt)
├── background/
│   └── index.ts           # AI fallback chain, history save, result persistence
├── content/
│   └── index.ts           # Main content extraction (article → main → body)
├── history/
│   ├── Page.tsx           # History parent (state, routing, dialogs, toaster)
│   └── components/
│       ├── List.tsx                  # Scrollable history list
│       ├── Detail.tsx                # Full summary detail view
│       └── ConfirmDeleteDialog.tsx   # Delete confirmation dialog
├── components/
│   └── ui/                # shadcn/ui component library
│       ├── button.tsx     # Variants: default/destructive/outline/secondary/ghost/link
│       ├── card.tsx       # Card, CardHeader, CardTitle, CardDescription, CardContent
│       ├── dialog.tsx     # Modal dialog (via @radix-ui/react-dialog)
│       ├── input.tsx      # Text input
│       ├── label.tsx      # Form label
│       ├── separator.tsx  # Divider
│       ├── scroll-area.tsx  # Scrollable container
│       ├── toast.tsx      # Toast primitive
│       ├── toaster.tsx    # Toast renderer (bottom-center, capsule style)
│       └── use-toast.ts   # Toast hook + store
├── storage/
│   ├── history.ts         # History CRUD (load, add, delete, clear) — chrome.storage.local
│   └── settings.ts        # Settings helpers — chrome.storage.sync
├── types/
│   └── index.ts           # HistoryRecord, ApiConfig, PopupStatus, PendingSummary, SummaryResult
├── utils/
│   ├── constants.ts       # Default API config
│   └── format.ts          # Date/time formatting
├── lib/
│   └── utils.ts           # cn() — clsx + tailwind-merge utility
└── styles/
    └── globals.css        # Tailwind directives + CSS variable theme tokens (HSL)
```

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | [Plasmo](https://docs.plasmo.com/) v0.90.5 |
| UI | React 18.2 + [shadcn/ui](https://ui.shadcn.com/) + Tailwind CSS 3.4 |
| UI primitives | [Radix UI](https://www.radix-ui.com/) (Dialog, Label, Separator, Slot, ScrollArea, Toast) |
| Icons | [Lucide](https://lucide.dev/) |
| Runtime / package manager | Bun |
| Language | TypeScript 5.3.3 |
| Code style | Prettier + `@ianvs/prettier-plugin-sort-imports` |
| Manifest | Chrome Manifest V3 |
| Storage | `chrome.storage.sync` (settings), `chrome.storage.local` (history + transient state) |
| Packaging | Plasmo built-in bundler |

## Development

```bash
# Type check
npx tsc --noEmit

# Dev build with hot reload
bun run dev

# Production build
bun run build

# Package as .zip
bun run package
```

Run `bun run build && npx tsc --noEmit` to verify before shipping.

## CI / Publishing

The repository includes a GitHub Actions workflow (`.github/workflows/submit.yml`) for automated store publishing via [Plasmo BPP](https://bpp.browser.market). See [Plasmo submit docs](https://docs.plasmo.com/framework/workflows/submit) for setup instructions.

> **Note:** The CI workflow references `pnpm` but this project uses `bun` locally. Update the workflow if you intend to run CI.

## License

MIT
