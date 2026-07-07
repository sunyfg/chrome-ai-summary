# AI 页面总结

一键总结任意网页内容的 Chrome 浏览器扩展（Manifest V3）。基于 [Plasmo](https://docs.plasmo.com/) 框架开发。

![screenshot](assets/icon.png)

[English](README.md)

## 功能特性

- **一键总结** — 点击扩展图标，按「总结此页面」，立即获得摘要
- **智能内容提取** — 自动定位文章正文（article → main → body），过滤导航、广告、评论、侧边栏等干扰元素，上限 10 万字符
- **双引擎 AI** — 优先尝试 Chrome 内置实验性 AI 总结 API，不可用时自动切换至 OpenAI 兼容接口
- **灵活配置** — 可自定义 API 地址、模型、提示词模板，设置通过 `chrome.storage.sync` 跨浏览器同步
- **多供应商支持** — 兼容 OpenAI、DeepSeek、通义千问等任意 OpenAI 兼容接口
- **历史记录** — 持久化摘要历史，支持列表/详情双视图、单条删除（含确认弹窗）、清空全部，上限 200 条
- **状态持久化** — 关闭弹窗后重新打开，自动恢复「提取中」/「总结中」状态（通过 `chrome.storage.local`）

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

点击扩展图标 → 点击弹出窗口顶部的齿轮图标 **设置**。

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

## 界面截图

| 弹窗（空闲） | 弹窗（总结中） | 弹窗（结果） |
|---|---|---|
| ![Popup idle](screenshots/screenshot-20260707-152610.png) | ![Popup summarizing](screenshots/screenshot-20260707-152753.png) | ![Popup result](screenshots/screenshot-20260707-152829.png) |
| | | |

| 设置页面 | 历史列表 | 历史详情 |
|---|---|---|
| ![Settings](screenshots/screenshot-20260707-152633.png) | ![History list](screenshots/screenshot-20260707-152647.png) | ![History detail](screenshots/screenshot-20260707-153425.png) |

| 弹窗（错误） | | |
|---|---|---|
| ![Popup error](screenshots/screenshot-20260707-152712.png) | | |

## 架构说明

### IPC 通信流程

```
                    chrome.tabs.sendMessage("getPageContent")
弹出窗口 ───────────────────────────────────────────────────→ 内容脚本
                                                              │
                                                    querySelector("article")
                                                    → main → [role="main"]
                                                    → body，过滤干扰元素
                                                              │
                                                    返回纯文本
                                                              │
                    chrome.runtime.sendMessage("summarize")   │
弹出窗口 ───────────────────────────────────────────────────→ 后台服务
                                                              │
                                   ┌──────────────────────────┤
                                   ↓                          ↓
                         Chrome 内置 AI            OpenAI 兼容 API
                         （实验性）                  （已配置的接口地址）
                                   │                          │
                                   └──────────┬───────────────┘
                                              ↓
                                     保存到历史记录
                                   (chrome.storage.local)
                                              ↓
                                     保存 summaryResult 到
                                     chrome.storage.local
                                     （用于弹窗状态恢复）
                                              ↓
                                     发送响应回弹出窗口
                                              ↓
                                     弹出窗口展示摘要
```

### 入口文件

| 源文件 | 扩展部分 |
|---|---|
| `src/popup.tsx` | 弹出窗口 UI — 重新导出 `Popup` |
| `src/content.ts` | 内容脚本 — 注入 `http://*/*` 和 `https://*/*` |
| `src/background.ts` | Service Worker — 持久化后台脚本 |
| `src/options.tsx` | 设置页面 — 通过 `chrome.runtime.openOptionsPage()` 打开 |
| `src/tabs/history.tsx` | 历史记录页面 — 通过 `chrome.tabs.create()` 打开为独立标签页 |

### 项目结构

```
src/
├── popup.tsx              # 弹出窗口入口
├── options.tsx            # 设置页面入口
├── content.ts             # 内容脚本入口
├── background.ts          # 后台服务入口
├── tabs/
│   └── history.tsx        # 历史记录页面入口
├── popup/
│   └── Popup.tsx          # 弹出窗口 UI：总结按钮、状态进度、结果展示
├── options/
│   └── Page.tsx           # 设置表单（API 地址、密钥、模型、提示词）
├── background/
│   └── index.ts           # AI 引擎回退链、历史保存、结果持久化
├── content/
│   └── index.ts           # 页面正文提取（article → main → body）
├── history/
│   ├── Page.tsx           # 历史记录父组件（状态、路由、弹窗、Toast）
│   └── components/
│       ├── List.tsx                  # 可滚动的历史列表
│       ├── Detail.tsx                # 完整摘要详情
│       └── ConfirmDeleteDialog.tsx   # 删除确认弹窗
├── components/
│   └── ui/                # shadcn/ui 组件库
│       ├── button.tsx     # 按钮（default/destructive/outline/secondary/ghost/link）
│       ├── card.tsx       # Card 系列组件
│       ├── dialog.tsx     # 模态弹窗（@radix-ui/react-dialog）
│       ├── input.tsx      # 文本输入框
│       ├── label.tsx      # 表单标签
│       ├── separator.tsx  # 分隔线
│       ├── scroll-area.tsx # 滚动容器
│       ├── toast.tsx      # Toast 原语
│       ├── toaster.tsx    # Toast 渲染器（底部居中、胶囊样式）
│       └── use-toast.ts   # Toast hook + 状态管理
├── storage/
│   ├── history.ts         # 历史记录 CRUD（load/add/delete/clear）— chrome.storage.local
│   └── settings.ts        # 设置存取辅助函数 — chrome.storage.sync
├── types/
│   └── index.ts           # HistoryRecord, ApiConfig, PopupStatus 等类型定义
├── utils/
│   ├── constants.ts       # 默认 API 配置
│   └── format.ts          # 日期/时间格式化
├── lib/
│   └── utils.ts           # cn() — clsx + tailwind-merge 工具函数
└── styles/
    └── globals.css        # Tailwind 指令 + CSS 变量主题（HSL 色彩体系）
```

## 技术栈

| 层级 | 技术 |
|---|---|
| 框架 | [Plasmo](https://docs.plasmo.com/) v0.90.5 |
| 界面 | React 18.2 + [shadcn/ui](https://ui.shadcn.com/) + Tailwind CSS 3.4 |
| UI 原语 | [Radix UI](https://www.radix-ui.com/)（Dialog、Label、Separator、Slot、ScrollArea、Toast）|
| 图标 | [Lucide](https://lucide.dev/) |
| 运行时 / 包管理 | Bun |
| 语言 | TypeScript 5.3.3 |
| 代码风格 | Prettier + `@ianvs/prettier-plugin-sort-imports` |
| 清单 | Chrome Manifest V3 |
| 存储 | `chrome.storage.sync`（设置跨设备同步）、`chrome.storage.local`（历史 + 临时状态）|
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
