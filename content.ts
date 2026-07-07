import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["http://*/*", "https://*/*"]
}

chrome.runtime.onMessage.addListener((
  message: { action: string },
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: Record<string, unknown>) => void
) => {
  if (message.action === "getPageContent") {
    sendResponse({ content: extractContent() })
  }
  return true // Keep channel open for async
})

function extractContent(): string {
  // Prefer semantic content containers
  const article =
    document.querySelector("article") ||
    document.querySelector("main") ||
    document.querySelector('[role="main"]')

  const source = (article || document.body).cloneNode(true) as HTMLElement

  // Strip non-content elements
  const removeSelectors = [
    "script", "style", "noscript", "iframe", "svg",
    "nav", "header", "footer", "aside",
    ".sidebar", ".nav", ".footer", ".header",
    ".ad", ".ads", ".advertisement", ".ad-container",
    ".social", ".social-share", ".social-media",
    ".comments", ".comment", ".comment-list",
    ".menu", ".navbar", ".sidebar",
    "#sidebar", "#comments", "#footer"
  ]
  source.querySelectorAll(removeSelectors.join(",")).forEach((el) => el.remove())

  const text = source.textContent || ""
  return text
    .replace(/[\t\n\r]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\s+|\s+$/gm, "")
    .trim()
    .slice(0, 100000) // Cap at 100k chars
}

export {}
