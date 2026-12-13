import { NextResponse } from "next/server";
import { liveAvailable, llmConfig } from "@/lib/llm";

export const dynamic = "force-dynamic";

export function GET() {
  const c = llmConfig();
  return NextResponse.json({
    live: liveAvailable(),
    provider: c.isLocal ? "Ollama (local)" : c.isGroq ? "Groq free tier" : new URL(c.baseUrl).host,
    fast: c.fast,
    smart: c.smart,
  });
}
