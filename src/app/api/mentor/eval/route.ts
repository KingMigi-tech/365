import { getImprovementDashboardSnapshot } from "@/lib/mentor/eval/runtime.server";

export const runtime = "nodejs";

/** Secret-free Mentor evaluation dashboard snapshot. */
export async function GET() {
  const snapshot = await getImprovementDashboardSnapshot();
  return Response.json(snapshot, {
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
