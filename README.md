# AI Page Summary

A Chrome extension (Manifest V3) that summarizes any web page with one click. Built with [Plasmo](https://docs.plasmo.com/) framework.

![screenshot](assets/icon.png)

## Features

- **One-click summarize** — click the extension icon, press "Summarize", get a summary
- **Smart content extraction** — automatically finds the main article content, strips navigation, ads, comments, and sidebars
- **Dual AI backends** — tries Chrome's built-in experimental summarization API first, falls back to an OpenAI-compatible API
- **Fully configurable** — custom API endpoint, model, and prompt template
- **Multi-provider** — works with OpenAI, DeepSeek, Qwen (Tongyi Qianwen), or any OpenAI-compatible API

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

Click the extension icon → click **Settings** in the popup header.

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

## Architecture

```
Popup ──tabs.sendMessage──→ Content Script ── extracts page text
Popup ──runtime.sendMessage──→ Background ── calls AI API, returns summary
```

- **[popup.tsx](popup.tsx)** — React popup UI with settings panel, summarize button, and result display
- **[content.ts](content.ts)** — Content script injected into every page; extracts main content on request
- **[background.ts](background.ts)** — Service worker; tries Chrome built-in AI, then falls back to the configured API

All user settings are persisted in `chrome.storage.sync`.

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | [Plasmo](https://docs.plasmo.com/) v0.90.5 |
| UI | React 18.2, inline styles |
| Runtime | Bun |
| Language | TypeScript 5.3.3 |
| Manifest | Chrome Manifest V3 |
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
