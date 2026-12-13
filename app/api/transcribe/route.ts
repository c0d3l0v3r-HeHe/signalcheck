import { NextResponse } from "next/server";
import { LlmError, liveAvailable, transcribe } from "@/lib/llm";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_BYTES = 25 * 1024 * 1024; // Groq free tier limit for speech-to-text uploads

/** Audio in, timed text segments out. The audio is forwarded to the speech-to-text model and never stored. */
export async function POST(req: Request) {
  if (!liveAvailable()) return NextResponse.json({ error: "Transcription needs an API key (LLM_API_KEY)." }, { status: 503 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (form?.get("consent") !== "yes") {
    return NextResponse.json({ error: "Confirm that the interviewee agreed to be recorded and transcribed." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "No audio file received." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Audio files must be under 25 MB (about 25 minutes of compressed audio)." }, { status: 413 });
  try {
    return NextResponse.json(await transcribe(file));
  } catch (e) {
    return NextResponse.json({ error: e instanceof LlmError ? e.message : "Transcription failed." }, { status: 502 });
  }
}
