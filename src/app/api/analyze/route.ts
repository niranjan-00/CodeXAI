import { NextRequest, NextResponse } from "next/server";
import { getAnalysisPrompt } from "@/lib/code-utils";

// ── LLM API Call ────────────────────────────────────────────────────────────
// Works with OpenAI, Groq, Together AI, or any OpenAI-compatible API.
// Set OPENAI_API_KEY and OPENAI_BASE_URL in your .env.local file.

async function callLLM(systemPrompt: string, userPrompt: string): Promise<string> {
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
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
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
    const { code, tab, lang, tutorLevel } = body;

    if (!code || typeof code !== "string" || !code.trim()) {
      return NextResponse.json({ error: "Code is required" }, { status: 400 });
    }

    if (!tab || typeof tab !== "string") {
      return NextResponse.json({ error: "Analysis type (tab) is required" }, { status: 400 });
    }

    const { prompt, systemPrompt } = getAnalysisPrompt(tab, code, lang, tutorLevel);
    const result = await callLLM(systemPrompt, prompt);

    return NextResponse.json({ result });
  } catch (error: unknown) {
    console.error("Analysis error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
