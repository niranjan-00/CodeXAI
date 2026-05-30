'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  FileText,
  List,
  GitBranch,
  Zap,
  Shield,
  BarChart3,
  BookOpen,
  MessageCircle,
  Upload,
  X,
  Send,
  Code2,
  Terminal,
  Activity,
  ChevronRight,
  Trash2,
  RotateCcw,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { detectLanguage, formatMarkdown, TUTOR_LEVELS, TABS } from '@/lib/code-utils'

// Icon mapping
const ICON_MAP: Record<string, React.ElementType> = {
  FileText,
  List,
  GitBranch,
  Zap,
  Shield,
  BarChart3,
  BookOpen,
  MessageCircle,
}

interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

export default function Home() {
  // Core state
  const [code, setCode] = useState<string>('')
  const [lang, setLang] = useState<string>('Unknown')
  const [activeTab, setActiveTab] = useState<string>('explain')
  const [loading, setLoading] = useState<boolean>(false)

  // Results cache
  const [results, setResults] = useState<Record<string, string>>({})

  // AI Tutor
  const [tutorLevel, setTutorLevel] = useState<string>(TUTOR_LEVELS[3])

  // Chat
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState<string>('')

  // Mermaid
  const [mermaidReady, setMermaidReady] = useState<boolean>(false)
  const [mermaidSvg, setMermaidSvg] = useState<string>('')

  // File upload
  const [fileName, setFileName] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Analysis count
  const [analysisCount, setAnalysisCount] = useState<number>(0)

  // Chat scroll ref
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Load Mermaid via CDN
  useEffect(() => {
    if (typeof window === 'undefined') return

    const existingScript = document.getElementById('mermaid-cdn')
    if (existingScript) {
      if (window.mermaid) setMermaidReady(true)
      return
    }

    const script = document.createElement('script')
    script.id = 'mermaid-cdn'
    script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js'
    script.async = true
    script.onload = () => {
      if (window.mermaid) {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          themeVariables: {
            primaryColor: '#0d2b2b',
            primaryBorderColor: '#00ffc8',
            primaryTextColor: '#00ffc8',
            lineColor: '#00ffc880',
            secondaryColor: '#1a1a2e',
            tertiaryColor: '#16213e',
            background: '#0a0a1a',
            mainBkg: '#0d2b2b',
            nodeBorder: '#00ffc8',
            clusterBkg: '#0d1b2a',
            titleColor: '#00ffc8',
            edgeLabelBackground: '#0a0a1a',
          },
        })
        setMermaidReady(true)
      }
    }
    document.head.appendChild(script)
  }, [])

  // Auto-detect language when code changes
  useEffect(() => {
    if (code.trim()) {
      const detected = detectLanguage(code)
      setLang(detected)
    } else {
      setLang('Unknown')
    }
  }, [code])

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  // Render Mermaid when visualize result changes
  useEffect(() => {
    if (activeTab !== 'visualize' || !results.visualize || !mermaidReady) {
      return
    }

    const renderMermaid = async () => {
      try {
        if (!window.mermaid) return
        let mermaidCode = results.visualize.trim()
        mermaidCode = mermaidCode.replace(/^```mermaid\n?/, '').replace(/\n?```$/, '')
        mermaidCode = mermaidCode.replace(/^```\n?/, '').replace(/\n?```$/, '')

        const id = `mermaid-${Date.now()}`
        const { svg } = await window.mermaid.render(id, mermaidCode)
        setMermaidSvg(svg)
      } catch {
        setMermaidSvg('')
      }
    }

    renderMermaid()
  }, [results.visualize, activeTab, mermaidReady])

  // File upload handler
  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      setCode(text)
      setFileName(file.name)
      setResults({})
      setMermaidSvg('')
    }
    reader.readAsText(file)
  }, [])

  // Clear code
  const handleClear = useCallback(() => {
    setCode('')
    setLang('Unknown')
    setFileName(null)
    setResults({})
    setMermaidSvg('')
    setChatHistory([])
    setAnalysisCount(0)
  }, [])

  // Analysis API call
  const runAnalysis = useCallback(async (tabId: string) => {
    if (!code.trim()) return

    // Check cache
    if (results[tabId]) {
      setActiveTab(tabId)
      return
    }

    setLoading(true)
    setActiveTab(tabId)

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          tab: tabId,
          lang,
          tutorLevel: tabId === 'tutor' ? tutorLevel : undefined,
        }),
      })

      const data = await response.json()

      if (data.error) {
        setResults(prev => ({ ...prev, [tabId]: `**Error:** ${data.error}` }))
      } else {
        setResults(prev => ({ ...prev, [tabId]: data.result }))
        setAnalysisCount(prev => prev + 1)
      }
    } catch {
      setResults(prev => ({ ...prev, [tabId]: '**Error:** Failed to connect to AI service. Please try again.' }))
    } finally {
      setLoading(false)
    }
  }, [code, lang, tutorLevel, results])

  // Quick analysis - runs a tab analysis
  const handleQuickAnalysis = useCallback((tabId: string) => {
    if (tabId === 'tutor' || tabId === 'chat') return
    runAnalysis(tabId)
  }, [runAnalysis])

  // Tutor analysis
  const handleTutorAnalysis = useCallback(() => {
    // Clear cached tutor result to force re-analysis with new level
    setResults(prev => {
      const next = { ...prev }
      delete next.tutor
      return next
    })
    setMermaidSvg('')
    runAnalysis('tutor')
  }, [runAnalysis])

  // Chat send
  const handleChatSend = useCallback(async () => {
    if (!chatInput.trim() || !code.trim() || loading) return

    const userMessage = chatInput.trim()
    setChatInput('')
    setChatHistory(prev => [...prev, { role: 'user', text: userMessage }])

    setLoading(true)
    try {
      const messages = [
        ...chatHistory.map(m => ({ role: m.role, content: m.text })),
        { role: 'user' as const, content: userMessage },
      ]

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, lang, messages }),
      })

      const data = await response.json()

      if (data.error) {
        setChatHistory(prev => [...prev, { role: 'assistant', text: `**Error:** ${data.error}` }])
      } else {
        setChatHistory(prev => [...prev, { role: 'assistant', text: data.result }])
      }
    } catch {
      setChatHistory(prev => [...prev, { role: 'assistant', text: '**Error:** Failed to connect to AI service.' }])
    } finally {
      setLoading(false)
    }
  }, [chatInput, code, lang, chatHistory, loading])

  // Handle tab click - trigger analysis if no cached result
  const handleTabClick = useCallback((tabId: string) => {
    setActiveTab(tabId)
    if (tabId !== 'chat' && !results[tabId] && code.trim()) {
      runAnalysis(tabId)
    }
  }, [results, code, runAnalysis])

  // Stats
  const lines = code ? code.split('\n').length : 0
  const chars = code.length
  const words = code.trim() ? code.trim().split(/\s+/).length : 0

  // Quick analysis tabs (exclude tutor and chat)
  const quickTabs = TABS.filter(t => t.id !== 'tutor' && t.id !== 'chat')

  return (
    <div className="min-h-screen flex flex-col bg-[radial-gradient(ellipse_at_20%_10%,oklch(0.12_0.04_200),oklch(0.07_0.02_200)_50%,oklch(0.08_0.03_280))]">
      {/* Scanline overlay */}
      <div className="scanline-overlay" aria-hidden="true" />

      {/* Header */}
      <header className="border-b border-primary/20 bg-card/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center shadow-lg shadow-primary/20">
              <Code2 className="size-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-wider glow-text font-mono">
                CODEX<span className="text-purple-400">AI</span>
              </h1>
              <p className="text-[10px] tracking-[0.2em] text-muted-foreground hidden sm:block">
                UNIVERSAL CODE EXPLAINER &amp; VISUALIZER
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {lang !== 'Unknown' && (
              <Badge className="gap-1 bg-primary/10 border-primary/30 text-primary font-mono text-[10px] tracking-wider">
                <Terminal className="size-3" />
                {lang}
              </Badge>
            )}
            <div className="flex items-center gap-1.5">
              <div className={`size-2 rounded-full ${loading ? 'bg-amber-400 animate-pulse' : 'bg-primary shadow-[0_0_8px_oklch(0.78_0.18_170)]'} pulse-glow`} />
              <span className="text-[10px] tracking-wider text-muted-foreground font-mono">
                {loading ? 'ANALYZING' : 'AI READY'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-5">
          {/* Left column - Code Input */}
          <div className="flex flex-col gap-4">
            {/* Code input card */}
            <Card className="border-primary/15 bg-card/80 backdrop-blur-sm shadow-lg shadow-black/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-mono tracking-[0.15em] text-primary/60 flex items-center gap-2">
                    <Code2 className="size-4 text-primary" />
                    CODE INPUT
                  </CardTitle>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="gap-1.5 text-xs border-dashed border-primary/30 hover:border-primary/60 hover:text-primary hover:bg-primary/5"
                    >
                      <Upload className="size-3.5" />
                      Upload
                    </Button>
                    {code && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleClear}
                        className="gap-1.5 text-xs border-destructive/30 text-destructive/70 hover:border-destructive/60 hover:text-destructive hover:bg-destructive/5"
                      >
                        <Trash2 className="size-3.5" />
                        Clear
                      </Button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      accept=".js,.jsx,.ts,.tsx,.py,.java,.cpp,.c,.go,.rs,.kt,.php,.html,.css,.sql,.txt,.rb,.swift,.sh,.json,.xml,.yaml,.yml,.md"
                      onChange={handleFileUpload}
                      aria-label="Upload code file"
                    />
                  </div>
                </div>
                {fileName && (
                  <CardDescription className="flex items-center gap-1 text-xs">
                    <FileText className="size-3" />
                    {fileName}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <Textarea
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value)
                    if (results && Object.keys(results).length > 0) {
                      setResults({})
                      setMermaidSvg('')
                    }
                  }}
                  placeholder={`// Paste your code here...\n// Or upload a source file above\n\nfunction example(arr) {\n  return arr.filter(x => x > 0)\n           .map(x => x * 2);\n}`}
                  className="min-h-[240px] md:min-h-[300px] font-mono text-sm bg-dark-bg/80 border-primary/20 text-foreground/90 resize-y focus-visible:border-primary/50 placeholder:text-muted-foreground/40"
                  spellCheck={false}
                  aria-label="Code input"
                />
              </CardContent>
              {/* Stats bar */}
              {code && (
                <CardFooter className="pt-0">
                  <div className="flex items-center gap-3 text-[10px] font-mono tracking-wider text-muted-foreground/60 flex-wrap w-full">
                    <span>LINES {lines}</span>
                    <Separator orientation="vertical" className="h-3 bg-primary/10" />
                    <span>CHARS {chars}</span>
                    <Separator orientation="vertical" className="h-3 bg-primary/10" />
                    <span>WORDS {words}</span>
                    <Separator orientation="vertical" className="h-3 bg-primary/10" />
                    <span className="text-primary/60">{lang}</span>
                    <Separator orientation="vertical" className="h-3 bg-primary/10" />
                    <span>{analysisCount} ANALYSES</span>
                  </div>
                </CardFooter>
              )}
            </Card>

            {/* Quick Analysis Buttons */}
            <Card className="border-primary/15 bg-card/80 backdrop-blur-sm shadow-lg shadow-black/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono tracking-[0.15em] text-primary/60 flex items-center gap-2">
                  <Zap className="size-4 text-primary" />
                  QUICK ANALYSIS
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {quickTabs.map((tab) => {
                    const Icon = ICON_MAP[tab.icon] || FileText
                    const hasResult = !!results[tab.id]
                    const isActive = activeTab === tab.id && hasResult
                    return (
                      <Button
                        key={tab.id}
                        variant={isActive ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleQuickAnalysis(tab.id)}
                        disabled={!code.trim() || loading}
                        className={`justify-start gap-2 text-xs ${isActive
                          ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/30'
                          : 'border-primary/15 text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5'
                        }`}
                      >
                        <Icon className="size-3.5" />
                        {tab.label}
                        {hasResult && (
                          <span className="ml-auto size-1.5 rounded-full bg-primary animate-pulse" />
                        )}
                      </Button>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* AI Tutor Controls */}
            <Card className="border-primary/15 bg-card/80 backdrop-blur-sm shadow-lg shadow-black/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono tracking-[0.15em] text-primary/60 flex items-center gap-2">
                  <BookOpen className="size-4 text-primary" />
                  AI TUTOR LEVEL
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono tracking-wider text-muted-foreground/60 shrink-0">LEVEL:</span>
                    <Select value={tutorLevel} onValueChange={setTutorLevel}>
                      <SelectTrigger className="flex-1 text-xs border-primary/20 focus:ring-primary/30">
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-primary/20">
                        {TUTOR_LEVELS.map((level) => (
                          <SelectItem key={level} value={level} className="text-xs focus:bg-primary/10 focus:text-primary">
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={handleTutorAnalysis}
                    disabled={!code.trim() || loading}
                    className="w-full gap-2 bg-gradient-to-r from-primary to-cyan-400 text-primary-foreground font-mono text-xs tracking-wider shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:translate-y-[-1px] transition-all"
                    size="sm"
                  >
                    {loading && activeTab === 'tutor' ? (
                      <>
                        <span className="spinner" />
                        EXPLAINING...
                      </>
                    ) : (
                      <>
                        <ChevronRight className="size-4" />
                        EXPLAIN FOR {tutorLevel.toUpperCase()}
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column - Results */}
          <div className="flex flex-col gap-4">
            {/* Tab bar */}
            <Card className="border-primary/15 bg-card/80 backdrop-blur-sm shadow-lg shadow-black/20">
              <CardContent className="p-2">
                <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                  {TABS.map((tab) => {
                    const Icon = ICON_MAP[tab.icon] || FileText
                    const isActive = activeTab === tab.id
                    const hasResult = !!results[tab.id]
                    return (
                      <button
                        key={tab.id}
                        onClick={() => handleTabClick(tab.id)}
                        className={`
                          flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all shrink-0 border
                          ${isActive
                            ? 'bg-primary/15 border-primary/40 text-primary shadow-sm shadow-primary/10'
                            : 'border-transparent text-muted-foreground/70 hover:text-foreground hover:bg-muted/50 hover:border-primary/15'
                          }
                        `}
                        aria-label={`${tab.label} tab`}
                        aria-pressed={isActive}
                      >
                        <Icon className="size-3.5" />
                        <span className="hidden sm:inline">{tab.label}</span>
                        {hasResult && !isActive && (
                          <span className="size-1.5 rounded-full bg-primary" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Result content */}
            <Card className="border-primary/15 bg-card/80 backdrop-blur-sm shadow-lg shadow-black/20 flex-1">
              {/* Chat tab */}
              {activeTab === 'chat' ? (
                <div className="flex flex-col h-full min-h-[460px]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <MessageCircle className="size-4 text-primary" />
                      Q&amp;A Chat
                    </CardTitle>
                    <CardDescription>Ask questions about your code</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 overflow-hidden pb-2">
                    <ScrollArea className="h-[300px] md:h-[360px]">
                      {chatHistory.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-[260px] text-muted-foreground gap-3">
                          <MessageCircle className="size-10 opacity-20" />
                          <p className="text-sm font-medium">Ask anything about your code</p>
                          <p className="text-xs text-muted-foreground/50 text-center">
                            &quot;What does this function do?&quot; • &quot;How can I optimize this?&quot; • &quot;Explain the logic&quot;
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 pr-2">
                          {chatHistory.map((msg, i) => (
                            <div
                              key={i}
                              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`
                                  max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed
                                  ${msg.role === 'user'
                                    ? 'bg-primary/15 border border-primary/30 text-foreground rounded-br-md'
                                    : 'bg-muted/50 border border-border text-foreground rounded-bl-md'
                                  }
                                `}
                              >
                                {msg.role === 'assistant' ? (
                                  <div
                                    className="prose-cyber"
                                    dangerouslySetInnerHTML={{
                                      __html: formatMarkdown(msg.text),
                                    }}
                                  />
                                ) : (
                                  msg.text
                                )}
                              </div>
                            </div>
                          ))}
                          {loading && (
                            <div className="flex justify-start">
                              <div className="bg-muted/50 border border-border rounded-2xl rounded-bl-md px-4 py-2.5 text-sm text-muted-foreground flex items-center gap-2">
                                <span className="spinner" />
                                Thinking...
                              </div>
                            </div>
                          )}
                          <div ref={chatEndRef} />
                        </div>
                      )}
                    </ScrollArea>
                  </CardContent>
                  <CardFooter className="pt-2">
                    <div className="flex items-center gap-2 w-full">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            handleChatSend()
                          }
                        }}
                        placeholder={code ? "Ask about your code..." : "Paste code first, then ask questions..."}
                        className="flex-1 bg-dark-bg/80 border border-primary/20 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 disabled:opacity-50 transition-colors"
                        disabled={!code.trim() || loading}
                        aria-label="Chat input"
                      />
                      <Button
                        size="icon"
                        onClick={handleChatSend}
                        disabled={!code.trim() || !chatInput.trim() || loading}
                        className="bg-primary/15 border border-primary/30 text-primary hover:bg-primary/25 hover:text-primary shrink-0"
                        aria-label="Send message"
                      >
                        <Send className="size-4" />
                      </Button>
                    </div>
                  </CardFooter>
                </div>
              ) : activeTab === 'visualize' ? (
                /* Visualize tab with Mermaid */
                <div className="flex flex-col h-full min-h-[460px]">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <GitBranch className="size-4 text-primary" />
                        Visualization
                      </CardTitle>
                      {results.visualize && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setResults(prev => {
                              const next = { ...prev }
                              delete next.visualize
                              return next
                            })
                            setMermaidSvg('')
                            runAnalysis('visualize')
                          }}
                          disabled={loading}
                          className="text-xs gap-1 border-primary/20 text-primary/60 hover:text-primary hover:border-primary/40"
                        >
                          <RotateCcw className="size-3" />
                          Regenerate
                        </Button>
                      )}
                    </div>
                    <CardDescription>Mermaid diagram of your code flow</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    {loading && activeTab === 'visualize' && !results.visualize ? (
                      <div className="flex flex-col items-center justify-center h-[300px] gap-3 text-muted-foreground">
                        <span className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} />
                        <p className="text-xs font-mono tracking-wider">GENERATING DIAGRAM...</p>
                      </div>
                    ) : !results.visualize ? (
                      <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground gap-3">
                        <GitBranch className="size-10 opacity-20" />
                        <p className="text-sm">Click &quot;Visualize&quot; to generate a diagram</p>
                      </div>
                    ) : mermaidSvg ? (
                      <ScrollArea className="h-[340px] md:h-[420px]">
                        <div
                          className="diagram-container bg-dark-bg/50 rounded-lg border border-primary/10 p-4"
                          dangerouslySetInnerHTML={{ __html: mermaidSvg }}
                        />
                      </ScrollArea>
                    ) : (
                      <ScrollArea className="h-[340px] md:h-[420px]">
                        <div className="bg-dark-bg/50 rounded-lg p-4 border border-amber-500/20">
                          <p className="text-xs text-amber-400/80 mb-3 flex items-center gap-1.5">
                            <Zap className="size-3" />
                            Diagram rendering unavailable — raw Mermaid syntax:
                          </p>
                          <pre className="text-xs font-mono text-foreground/80 whitespace-pre-wrap leading-relaxed">
                            {results.visualize.replace(/^```mermaid\n?/, '').replace(/\n?```$/, '').replace(/^```\n?/, '').replace(/\n?```$/, '')}
                          </pre>
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </div>
              ) : (
                /* Standard result tabs */
                <div className="flex flex-col h-full min-h-[460px]">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm flex items-center gap-2">
                        {(() => {
                          const Icon = ICON_MAP[TABS.find(t => t.id === activeTab)?.icon || 'FileText'] || FileText
                          return <Icon className="size-4 text-primary" />
                        })()}
                        {TABS.find(t => t.id === activeTab)?.label || 'Result'}
                      </CardTitle>
                      {results[activeTab] && activeTab !== 'chat' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setResults(prev => {
                              const next = { ...prev }
                              delete next[activeTab]
                              return next
                            })
                            setMermaidSvg('')
                            runAnalysis(activeTab)
                          }}
                          disabled={loading}
                          className="text-xs gap-1 border-primary/20 text-primary/60 hover:text-primary hover:border-primary/40"
                        >
                          <RotateCcw className="size-3" />
                          Re-analyze
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1">
                    {loading && !results[activeTab] ? (
                      <div className="flex flex-col items-center justify-center h-[300px] gap-3 text-muted-foreground">
                        <span className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} />
                        <p className="text-xs font-mono tracking-wider">ANALYZING CODE...</p>
                      </div>
                    ) : results[activeTab] ? (
                      <ScrollArea className="h-[340px] md:h-[420px]">
                        <div
                          className="prose-cyber text-sm leading-relaxed pr-2"
                          dangerouslySetInnerHTML={{
                            __html: formatMarkdown(results[activeTab]),
                          }}
                        />
                      </ScrollArea>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground gap-3">
                        {(() => {
                          const Icon = ICON_MAP[TABS.find(t => t.id === activeTab)?.icon || 'FileText'] || FileText
                          return <Icon className="size-10 opacity-20" />
                        })()}
                        <p className="text-sm text-center">
                          {activeTab === 'tutor'
                            ? 'Configure your level and click "Explain" below'
                            : code.trim()
                              ? `Click "${TABS.find(t => t.id === activeTab)?.label}" or use Quick Analysis`
                              : 'Paste some code to get started →'
                          }
                        </p>
                      </div>
                    )}
                  </CardContent>
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-primary/10 bg-card/40 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-center text-[10px] font-mono tracking-[0.2em] text-muted-foreground/30">
          <span className="flex items-center gap-2">
            <Code2 className="size-3 text-primary/30" />
            <span className="glow-text">CODEXAI</span>
            <span>·</span>
            <span>AI-POWERED CODE INTELLIGENCE</span>
          </span>
        </div>
      </footer>
    </div>
  )
}
