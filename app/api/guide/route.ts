import { NextResponse } from "next/server";
import { z } from "zod";
import { LlmError, liveAvailable } from "@/lib/llm";
import { runGuide, sampleGuide } from "@/lib/pipeline";
import { CallLog } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const body = z.object({
  sample: z.boolean().optional(),
  hypotheses: z
    .array(
      z.object({
        id: z.string().regex(/^H\d+$/),
        text: z.string().min(5).max(400),
        killMin: z.number().int(),
        killText: z.string().max(500),
        origin: z.object({ round: z.number().int(), pattern: z.string().max(12).optional() }).optional(),
      })
    )
    .min(1)
    .max(6),
});

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { sample, hypotheses } = parsed.data;
  const saved = sampleGuide(hypotheses);
  if (sample && saved) return NextResponse.json(saved);
  if (!liveAvailable()) {
    return saved ? NextResponse.json(saved) : NextResponse.json({ error: "The interview guide needs an API key (LLM_API_KEY)." }, { status: 503 });
  }
  const log: CallLog[] = [];
  try {
    const guide = await runGuide(hypotheses, log);
    return NextResponse.json({ ...guide, log });
  } catch (e) {
    if (saved) return NextResponse.json({ ...saved, fallback: "The free model provider was busy, so this is the saved guide for the demo startup." });
    return NextResponse.json({ error: e instanceof LlmError ? e.message : "Could not write the guide." }, { status: 502 });
  }
}
