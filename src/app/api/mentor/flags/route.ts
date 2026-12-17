import { mentorFeatureFlagsFromEnv } from "@/lib/mentor/integration";

export const runtime = "nodejs";

/** Public Mentor feature flags for UI. Never includes API keys or secrets. */
export async function GET() {
  const flags = mentorFeatureFlagsFromEnv();
  return Response.json(flags, {
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
