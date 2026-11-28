import { createBrowserTeachingHandler } from "@/lib/mentor/browser.server";
import { browserTeachingRuntime } from "@/lib/mentor/runtime.server";

export const runtime = "nodejs";
export const POST = createBrowserTeachingHandler(browserTeachingRuntime);
