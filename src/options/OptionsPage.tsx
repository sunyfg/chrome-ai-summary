import { useEffect, useState } from "react"
import { Save } from "lucide-react"

import { Button } from "~src/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "~src/components/ui/card"
import { Input } from "~src/components/ui/input"
import { Label } from "~src/components/ui/label"
import { Toaster } from "~src/components/ui/toaster"
import { toast } from "~src/hooks/use-toast"
import { DEFAULT_API_CONFIG } from "~src/utils/constants"

function OptionsPage() {
  const [apiEndpoint, setApiEndpoint] = useState(DEFAULT_API_CONFIG.apiEndpoint)
  const [apiKey, setApiKey] = useState("")
  const [model, setModel] = useState(DEFAULT_API_CONFIG.model)
  const [prompt, setPrompt] = useState(DEFAULT_API_CONFIG.prompt)

  useEffect(() => {
    chrome.storage.sync
      .get(["apiEndpoint", "apiKey", "model", "prompt"])
      .then((result) => {
        if (result.apiEndpoint) setApiEndpoint(result.apiEndpoint)
        if (result.apiKey) setApiKey(result.apiKey)
        if (result.model) setModel(result.model)
        if (result.prompt) setPrompt(result.prompt)
      })
  }, [])

  const handleSave = () => {
    chrome.storage.sync.set({ apiEndpoint, apiKey, model, prompt })
    toast({ content: "已保存" })
  }

  return (
    <div className="min-h-screen bg-muted/30 flex justify-center p-8">
      <Card className="w-full max-w-lg self-start">
        <CardHeader>
          <CardTitle className="text-xl">AI 页面总结 - 设置</CardTitle>
          <CardDescription>
            配置 AI 接口参数。支持任何 OpenAI 兼容接口（OpenAI / DeepSeek /
            通义千问等）。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* API Configuration */}
          <fieldset>
            <legend className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">
              API 接口配置
            </legend>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="apiEndpoint">API 地址</Label>
                <Input
                  id="apiEndpoint"
                  value={apiEndpoint}
                  onChange={(e) => setApiEndpoint(e.target.value)}
                  placeholder="https://api.openai.com/v1/chat/completions"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="apiKey">API Key</Label>
                <Input
                  id="apiKey"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="model">模型</Label>
                <Input
                  id="model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                />
              </div>
            </div>
          </fieldset>

          {/* Prompt Template */}
          <fieldset>
            <legend className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">
              提示词模板
            </legend>
            <div className="space-y-2">
              <Label htmlFor="prompt">
                提示词（使用 <code className="text-xs bg-muted px-1 rounded">{`{content}`}</code>{" "}
                占位页面内容）
              </Label>
              <textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={5}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-vertical font-mono"
              />
            </div>
          </fieldset>

          <Button onClick={handleSave} className="w-full gap-2">
            <Save className="h-4 w-4" />
            保存设置
          </Button>
        </CardContent>
      </Card>
      <Toaster />
    </div>
  )
}

export default OptionsPage
