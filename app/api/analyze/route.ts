import { NextResponse } from "next/server";
import { z } from "zod";
import { LlmError, liveAvailable } from "@/lib/llm";
import { runLive, runSample } from "@/lib/pipeline";
import { ProgressEvent } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const body = z.object({
  sample: z.boolean().optional(),
  round: z.number().int().min(1).max(9).default(1),
  passes: z.union([z.literal(1), z.literal(3)]).default(1),
  hypotheses: z
    .array(
      z.object({
        id: z.string().regex(/^H\d+$/),
        text: z.string().min(5).max(400),
        killMin: z.number().int().min(1).max(20),
        killText: z.string().max(500),
        origin: z.object({ round: z.number().int(), pattern: z.string().max(12).optional() }).optional(),
      })
    )
    .min(1)
    .max(6),
  transcripts: z
    .array(z.object({ id: z.string().regex(/^I\d{1,2}$/), name: z.string().max(200), text: z.string().min(20).max(80000) }))
    .min(1)
    .max(12),
});

/**
 * Streams newline-delimited JSON: progress events while the agents work, then one "result" (or "error") line.
 * The client shows real progress (which interview is being read, provider waits) instead of a timer.
 */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input: " + parsed.error.issues[0]?.message }, { status: 400 });
  }
  const { sample, round, passes, hypotheses, transcripts } = parsed.data;

  if (sample) return ndjson(async (emit) => emit({ type: "result", data: runSample(round, hypotheses) }));

  if (!liveAvailable()) {
    return NextResponse.json(
      { error: "Live analysis needs an API key. Add LLM_API_KEY to .env.local, or use the saved sample run of the demo startup." },
      { status: 503 }
    );
  }
  return ndjson(async (emit) => {
    try {
      emit({ type: "result", data: await runLive(hypotheses, transcripts, { round, passes, emit }) });
    } catch (e) {
      console.error(e);
      const busy = e instanceof LlmError && e.busy;
      emit({ type: "error", error: e instanceof LlmError ? e.message : "Unexpected error while analysing.", busy });
    }
  });
}

function ndjson(work: (emit: (e: ProgressEvent) => void) => Promise<void>) {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: ProgressEvent) => controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      await work(emit);
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" } });
}
