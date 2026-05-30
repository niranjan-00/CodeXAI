// ── Language Detection ──────────────────────────────────────────────────────
export function detectLanguage(code: string): string {
  if (/^\s*import\s+\w+\s+from|const\s+\w+\s*=\s*require|=>/.test(code)) return "JavaScript";
  if (/def\s+\w+\s*\(|import\s+\w+|print\s*\(/.test(code)) return "Python";
  if (/public\s+(class|static|void)|System\.out\.print/.test(code)) return "Java";
  if (/#include\s*<|std::|\bint\s+main\s*\(/.test(code)) return "C/C++";
  if (/fun\s+\w+\s*\(|val\s+|var\s+/.test(code) && /->/.test(code)) return "Kotlin";
  if (/<\?php|echo\s+/.test(code)) return "PHP";
  if (/func\s+\w+\s*\(|fmt\.Print/.test(code)) return "Go";
  if (/fn\s+\w+\s*\(.*->/i.test(code)) return "Rust";
  if (/<[A-Z][a-zA-Z]+|jsx|tsx/.test(code)) return "React/JSX";
  if (/SELECT|INSERT|CREATE TABLE/i.test(code)) return "SQL";
  if (/<html|<div|<style/.test(code)) return "HTML/CSS";
  return "Unknown";
}

// ── Markdown Formatter ──────────────────────────────────────────────────────
export function formatMarkdown(text: string): string {
  if (!text) return "";
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-emerald-400">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="bg-emerald-950/30 text-purple-400 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>')
    .replace(/^#{1,3}\s+(.+)$/gm, '<div class="text-emerald-400 text-base font-bold mt-4 mb-2">$1</div>')
    .replace(/▶\s/g, '<span class="text-amber-400">▶ </span>')
    .replace(/→\s/g, '<span class="text-purple-400">→ </span>')
    .replace(/\n/g, "<br/>");
}

// ── Constants ───────────────────────────────────────────────────────────────
export const TUTOR_LEVELS = [
  "10-year-old child",
  "High school student",
  "College freshman",
  "Beginner programmer",
  "Intermediate developer",
  "Senior engineer",
];

export interface TabConfig {
  id: string;
  label: string;
  icon: string;
}

export const TABS: TabConfig[] = [
  { id: "explain",    label: "Explain",      icon: "FileText" },
  { id: "lineline",   label: "Line-by-Line", icon: "List" },
  { id: "visualize",  label: "Visualize",    icon: "GitBranch" },
  { id: "trace",      label: "Trace",        icon: "Zap" },
  { id: "bugs",       label: "Bug Scan",     icon: "Shield" },
  { id: "complexity", label: "Complexity",   icon: "BarChart3" },
  { id: "tutor",      label: "AI Tutor",     icon: "BookOpen" },
  { id: "chat",       label: "Q&A Chat",     icon: "MessageCircle" },
];

// ── Analysis Prompts ────────────────────────────────────────────────────────
export function getAnalysisPrompt(tab: string, code: string, lang: string, tutorLevel?: string): { prompt: string; systemPrompt: string } {
  const sys = "You are an expert code explainer. Be detailed, accurate, and educational.";

  switch (tab) {
    case "explain":
      return {
        prompt: `Analyze this ${lang || "code"} and provide:\n1. **Overall Summary** (2-3 sentences)\n2. **Purpose** - what does this code achieve?\n3. **Main Functionality** - key operations\n4. **Business Logic** - real-world role\n5. **Key Components** - list main functions/classes/modules\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
        systemPrompt: sys,
      };
    case "lineline":
      return {
        prompt: `Do a line-by-line explanation of this code. For each line (or logical block), format as:\n**Line N:** \`code\`\n→ *What it does:* ...\n→ *Why it's used:* ...\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
        systemPrompt: sys,
      };
    case "visualize":
      return {
        prompt: `Generate a Mermaid.js flowchart diagram for this code. Return ONLY the raw Mermaid syntax starting with "flowchart TD" or "graph TD". No markdown fences, no explanation, just the diagram code.\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
        systemPrompt: "You are a Mermaid.js diagram expert. Return ONLY valid Mermaid syntax, nothing else.",
      };
    case "trace":
      return {
        prompt: `Simulate execution tracing for this code. Show step-by-step:\n- Variable states at each step\n- Function calls\n- Loop iterations\n- Conditional branches\nFormat each step clearly with ▶ Step N: ...\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
        systemPrompt: sys,
      };
    case "bugs":
      return {
        prompt: `Perform a thorough bug scan on this code. Report:\n1. **Syntax Errors** (if any)\n2. **Logic Errors** (if any)\n3. **Performance Bottlenecks**\n4. **Security Vulnerabilities**\n5. **Dead Code / Unused Variables**\n6. **Suggested Fixes** with corrected code snippets\n\nIf no issues found, state it clearly.\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
        systemPrompt: sys,
      };
    case "complexity":
      return {
        prompt: `Analyze the computational complexity of this code:\n1. **Time Complexity** (Big-O) - per function and overall\n2. **Space Complexity** (Big-O)\n3. **Algorithm Efficiency** rating\n4. **Optimization Suggestions** with improved code examples\n5. **Bottleneck Identification**\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
        systemPrompt: sys,
      };
    case "tutor":
      return {
        prompt: `Explain this code as if teaching a ${tutorLevel || "Beginner programmer"}. Use simple analogies, avoid jargon where possible, and make it engaging and easy to understand. Use emojis where appropriate.\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
        systemPrompt: sys,
      };
    default:
      return { prompt: code, systemPrompt: sys };
  }
}
