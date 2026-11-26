import { createTeachingHandler } from "@/lib/mentor/teaching.server";

export const runtime = "nodejs";
export const POST = createTeachingHandler();
