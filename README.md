# CODEXAI - Universal Code Explainer & Visualizer

AI-powered code analysis tool. Explain, trace, visualize, debug, and understand any code.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure API Key

Copy the example env file and add your API key:

```bash
cp .env.example .env.local
```

Edit `.env.local` and set your `OPENAI_API_KEY`:

```
OPENAI_API_KEY=sk-your-actual-key-here
```

### 3. Run the Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔧 Supported API Providers

CODEXAI works with **any OpenAI-compatible API**. Just change the `.env.local` values:

| Provider | `OPENAI_BASE_URL` | `OPENAI_MODEL` | Free Tier? |
|---|---|---|---|
| **OpenAI** | `https://api.openai.com/v1` | `gpt-4o-mini` | ❌ |
| **Groq** | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` | ✅ |
| **Together AI** | `https://api.together.xyz/v1` | `deepseek-r1/distill-llama-70b` | ✅ |
| **OpenRouter** | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` | ✅ |
| **Ollama (local)** | `http://localhost:11434/v1` | `llama3` | ✅ |

### Free Option (Recommended)

1. Sign up at [groq.com](https://console.groq.com)
2. Get a free API key
3. Set in `.env.local`:
   ```
   OPENAI_API_KEY=gsk_your-groq-key
   OPENAI_BASE_URL=https://api.groq.com/openai/v1
   OPENAI_MODEL=llama-3.3-70b-versatile
   ```

## ✨ Features

- **Explain** - Overall code summary and analysis
- **Line-by-Line** - Detailed line-by-line explanation
- **Visualize** - Mermaid diagram of code flow
- **Trace** - Step-by-step execution tracing
- **Bug Scan** - Find syntax errors, logic bugs, security issues
- **Complexity** - Big-O analysis and optimization suggestions
- **AI Tutor** - Code explanations tailored to your level
- **Q&A Chat** - Ask questions about your code

## 📁 Project Structure

```
src/
├── app/
│   ├── page.tsx              # Main UI
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Cyberpunk theme
│   └── api/
│       ├── analyze/route.ts  # Analysis API endpoint
│       └── chat/route.ts     # Chat API endpoint
├── components/ui/            # shadcn/ui components
├── lib/
│   ├── code-utils.ts         # Language detection, prompts
│   └── utils.ts              # Tailwind utilities
└── types/
    └── global.d.ts           # Mermaid type declarations
```

## 🛠 Tech Stack

- **Next.js 15** with App Router
- **TypeScript**
- **Tailwind CSS 4** + shadcn/ui
- **OpenAI-compatible API** (OpenAI, Groq, Together, Ollama, etc.)
- **Mermaid.js** for code visualization
