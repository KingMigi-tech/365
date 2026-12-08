import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { BrowserTeachingDependencies } from "./browser.server";

/** Worker bindings are obtained from OpenNext, never assumed to exist in process.env.
 * A flag alone cannot activate inference: production services are intentionally unwired.
 * When Live is approved (M9.6), wire `getServerTokenBudgetManager().asMentorQuota()` as `quota`. */
export async function browserTeachingRuntime(): Promise<BrowserTeachingDependencies | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const bindings = env as typeof env & { MENTOR_BROWSER_ENABLED?: string };
    if (bindings.MENTOR_BROWSER_ENABLED !== "true") return null;
    return null; // Launch gates: verified session, authorization, M9.5 budget quota, reviewed provider.
  } catch { return null; }
}
