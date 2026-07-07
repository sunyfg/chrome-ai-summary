# AI 页面总结

一键总结任意网页内容的 Chrome 浏览器扩展（Manifest V3）。基于 [Plasmo](https://docs.plasmo.com/) 框架开发。

![screenshot](assets/icon.png)

## 功能特性

- **一键总结** — 点击扩展图标，按「总结此页面」，立即获得摘要
- **智能内容提取** — 自动定位文章正文，过滤导航、广告、评论、侧边栏等干扰元素
- **双引擎 AI** — 优先尝试 Chrome 内置实验性 AI 总结 API，不可用时自动切换至 OpenAI 兼容接口
- **灵活配置** — 可自定义 API 地址、模型、提示词模板
- **多供应商支持** — 兼容 OpenAI、DeepSeek、通义千问等任意 OpenAI 兼容接口

## 快速开始

```bash
# 安装依赖
bun install

# 开发模式（热更新）
bun run dev

# 生产构建
bun run build

# 类型检查
npx tsc --noEmit

# 打包为 .zip（用于商店提交）
bun run package
```

## 载入 Chrome

1. 打开 `chrome://extensions`
2. 开启右上角的 **开发者模式**
3. 点击 **加载已解压的扩展程序**
4. 选择构建输出目录：
   - 开发模式：`build/chrome-mv3-dev/`
   - 生产模式：`build/chrome-mv3-prod/`

## 配置说明

点击扩展图标 → 点击弹出窗口顶部的 **设置** 按钮。

| 配置项 | 默认值 | 说明 |
|---|---|---|
| API 地址 | `https://api.openai.com/v1/chat/completions` | 任意 OpenAI 兼容的聊天接口地址 |
| API Key | *(空)* | 你的 API 密钥（如 `sk-...`）|
| 模型 | `gpt-4o-mini` | 模型名称，如 `deepseek-chat`、`qwen-plus` |
| 提示词 | *(见下)* | 提示词模板，用 `{content}` 占位页面文本 |

默认提示词：

> 请用中文总结以下网页内容，提取核心要点，保持简洁明了：
>
> {content}

### 常用供应商配置

| 供应商 | 接口地址 | 推荐模型 |
|---|---|---|
| OpenAI | `https://api.openai.com/v1/chat/completions` | `gpt-4o-mini`、`gpt-4o` |
| DeepSeek | `https://api.deepseek.com/v1/chat/completions` | `deepseek-chat` |
| 阿里通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions` | `qwen-plus`、`qwen-turbo` |

## 架构说明

```
弹出窗口 ──tabs.sendMessage──→ 内容脚本 ── 提取页面文字
弹出窗口 ──runtime.sendMessage──→ 后台服务 ── 调用 AI API，返回摘要
```

- **[popup.tsx](popup.tsx)** — React 弹出窗口界面：设置面板、总结按钮、结果展示
- **[content.ts](content.ts)** — 注入每个页面的内容脚本；收到请求后提取正文
- **[background.ts](background.ts)** — Service Worker 后台服务；优先尝试 Chrome 内置 AI，失败后调用配置的 API

所有用户设置通过 `chrome.storage.sync` 持久化，跨浏览器实例同步。

## 技术栈

| 层级 | 技术 |
|---|---|
| 框架 | [Plasmo](https://docs.plasmo.com/) v0.90.5 |
| 界面 | React 18.2，内联样式 |
| 运行时 | Bun |
| 语言 | TypeScript 5.3.3 |
| 清单 | Chrome Manifest V3 |
| 打包 | Plasmo 内置构建工具 |

## 开发命令

```bash
# 类型检查
npx tsc --noEmit

# 开发模式（热更新）
bun run dev

# 生产构建
bun run build

# 打包 .zip
bun run package
```

提交流畅验证：`bun run build && npx tsc --noEmit`

## CI / 商店发布

仓库包含 GitHub Actions 工作流（`.github/workflows/submit.yml`），可通过 [Plasmo BPP](https://bpp.browser.market) 自动发布到 Chrome Web Store。配置方式详见 [Plasmo 提交文档](https://docs.plasmo.com/framework/workflows/submit)。

> **注意：** CI 工作流引用的是 `pnpm`，而本工程本地使用 `bun`。如需启用 CI，请更新工作流配置。

## 许可证

MIT
