import { getEvalFeedbackStore } from "@/lib/mentor/eval/runtime.server";
import { mentorFeedbackSchema } from "@/lib/mentor/eval";

export const runtime = "nodejs";

/** Accept learner feedback about Mentor answers. Never accepts API credentials. */
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "JSON required" }, { status: 415 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  try {
    const parsed = mentorFeedbackSchema.omit({ id: true, createdAt: true }).parse(body);
    const saved = getEvalFeedbackStore().submit(parsed);
    return Response.json({ ok: true, id: saved.id }, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Invalid feedback" }, { status: 400 });
  }
}
