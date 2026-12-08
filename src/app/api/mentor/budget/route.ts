import { getServerTokenBudgetManager } from "@/lib/mentor/budget/runtime.server";

export const runtime = "nodejs";

/** Public Mentor resource snapshot. Never includes API keys or secret env values. */
export async function GET() {
  const snapshot = getServerTokenBudgetManager().snapshot();
  return Response.json(snapshot, {
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
