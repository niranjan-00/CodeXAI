import { NextRequest, NextResponse } from "next/server";

// ── LLM API Call ────────────────────────────────────────────────────────────
// Works with OpenAI, Groq, Together AI, or any OpenAI-compatible API.
// Set OPENAI_API_KEY and OPENAI_BASE_URL in your .env.local file.

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

async function callLLM(messages: ChatMessage[]): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set. Please add it to your .env.local file."
    );
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 2000,
      messages,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "No response from AI.";
}

// ── POST Handler ────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, lang, messages } = body as {
      code?: string;
      lang?: string;
      messages?: { role: string; content: string }[];
    };

    if (!code || typeof code !== "string" || !code.trim()) {
      return NextResponse.json({ error: "Code is required" }, { status: 400 });
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Chat messages are required" }, { status: 400 });
    }

    const systemPrompt = `You are an expert code tutor analyzing this ${lang || "code"}:\n\`\`\`\n${code}\n\`\`\`\nAnswer questions clearly and helpfully.`;

    const chatMessages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role === "user" ? ("user" as const) : ("assistant" as const),
        content: m.content,
      })),
    ];

    const result = await callLLM(chatMessages);

    return NextResponse.json({ result });
  } catch (error: unknown) {
    console.error("Chat error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
