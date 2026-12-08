import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { BrowserTeachingDependencies, MentorQuota } from "./browser.server";
import {
  createDurableObjectQuota,
  createMemoryQuota,
  estimateReservationMicroUsd,
  type MentorQuotaDurableObject,
} from "./quota.server";
import { reviewMentorOutput } from "./safety.server";
import { createSessionAuthenticator } from "./session.server";
import { apinexTeachingProvider } from "./teaching.server";

type MentorEnv = {
  MENTOR_BROWSER_ENABLED?: string;
  MENTOR_KILL_SWITCH?: string;
  MENTOR_PUBLIC_ORIGIN?: string;
  MENTOR_SESSION_SECRET?: string;
  MENTOR_ROLLOUT_SUBJECTS?: string;
  MENTOR_APPROVED_LESSONS?: string;
  MENTOR_GENERAL_ENABLED?: string;
  APINEX_API_KEY?: string;
  /** Legacy Worker secret name observed in earlier deploys; prefer APINEX_API_KEY. */
  apinex?: string;
  APINEX_MODEL?: string;
  APINEX_INPUT_PRICE_MICRO_USD_PER_M?: string;
  APINEX_OUTPUT_PRICE_MICRO_USD_PER_M?: string;
  MENTOR_GLOBAL_DAILY_MICRO_USD?: string;
  MENTOR_SUBJECT_DAILY?: string;
  MENTOR_SUBJECT_MINUTE?: string;
  /** Cloudflare DurableObjectNamespace shape: `get` takes an id from `idFromName`, never a bare string. */
  MENTOR_QUOTA?: {
    idFromName(name: string): unknown;
    get(id: never): MentorQuotaDurableObject;
  };
};

const QUOTA_OBJECT_NAME = "mentor-quota";

function quotaStub(env: MentorEnv): MentorQuotaDurableObject | null {
  const namespace = env.MENTOR_QUOTA;
  if (!namespace || typeof namespace.idFromName !== "function" || typeof namespace.get !== "function") return null;
  try {
    return namespace.get(namespace.idFromName(QUOTA_OBJECT_NAME) as never);
  } catch {
    return null; // Fail closed when the binding is malformed.
  }
}

function csv(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function readApiKey(env: MentorEnv) {
  const key = env.APINEX_API_KEY || env.apinex;
  if (!key || key === "your_key_here") return null;
  return key;
}

function pricing(env: MentorEnv) {
  const input = Number(env.APINEX_INPUT_PRICE_MICRO_USD_PER_M ?? "0");
  const output = Number(env.APINEX_OUTPUT_PRICE_MICRO_USD_PER_M ?? "0");
  if (!Number.isInteger(input) || !Number.isInteger(output) || input < 0 || output < 0) return null;
  return { inputPerMillionMicroUsd: input, outputPerMillionMicroUsd: output };
}

function composeSecureRuntime(env: MentorEnv): BrowserTeachingDependencies | null {
  if (env.MENTOR_KILL_SWITCH === "true") return null;
  if (env.MENTOR_BROWSER_ENABLED !== "true") return null;

  const key = readApiKey(env);
  const model = env.APINEX_MODEL;
  const origin = env.MENTOR_PUBLIC_ORIGIN;
  const secret = env.MENTOR_SESSION_SECRET;
  const prices = pricing(env);
  if (!key || !model || !origin || !secret || secret.length < 32 || !prices) return null;
  // A zero price is only meaningful for `free/` catalog models (weighted allowance, not wallet).
  // Any other model with a missing price would bill the wallet while reserving 0 micro-USD.
  if (!model.startsWith("free/") && (prices.inputPerMillionMicroUsd === 0 || prices.outputPerMillionMicroUsd === 0)) return null;

  const rollout = new Set(csv(env.MENTOR_ROLLOUT_SUBJECTS));
  const lessons = new Set(csv(env.MENTOR_APPROVED_LESSONS));
  const generalEnabled = env.MENTOR_GENERAL_ENABLED === "true";
  if (rollout.size === 0) return null;

  const globalDaily = Number(env.MENTOR_GLOBAL_DAILY_MICRO_USD ?? "0");
  const subjectDaily = Number(env.MENTOR_SUBJECT_DAILY ?? "20");
  const subjectMinute = Number(env.MENTOR_SUBJECT_MINUTE ?? "3");
  if (
    !Number.isInteger(globalDaily) ||
    globalDaily < 0 ||
    !Number.isInteger(subjectDaily) ||
    subjectDaily < 1 ||
    !Number.isInteger(subjectMinute) ||
    subjectMinute < 1
  ) {
    return null;
  }

  const estimatedMicroUsd = estimateReservationMicroUsd(16000, 600, prices);
  const durable = createDurableObjectQuota(quotaStub(env));
  // Without a Durable Object binding, production stays unavailable (fail closed).
  const quota: MentorQuota | null = durable;
  if (!quota) return null;

  return {
    enabled: true,
    origin,
    estimatedMicroUsd,
    authenticate: createSessionAuthenticator({ secret }),
    authorize: async (subject, lessonId) => {
      if (!rollout.has(subject.id)) return false;
      if (lessonId === null) return generalEnabled;
      return lessons.has(lessonId);
    },
    quota,
    provider: apinexTeachingProvider(key, model, fetch),
    validateOutput: async (answer, sourceIds, evidence) =>
      reviewMentorOutput(answer, sourceIds, {
        secretFragments: [key],
        allowEmptySources: evidence === "general_model",
      }),
  };
}

/** In-memory local pilot meter. Resets on process restart. Not a production quota. */
function localBrowserPilot(): BrowserTeachingDependencies | null {
  const config = process.env;
  if (config.NODE_ENV === "production") return null;
  if (config.MENTOR_LIVE_ENABLED !== "true") return null;
  const key = config.APINEX_API_KEY;
  const model = config.APINEX_MODEL;
  if (
    !key ||
    key === "your_key_here" ||
    model !== "free/deepseek-v4.1-flash" ||
    config.APINEX_FREE_CONFIRMED !== "true"
  ) {
    return null;
  }

  const allowlist = csv(config.MENTOR_APPROVED_LESSONS);
  if (allowlist.length === 0) return null;

  const configured = Number(config.MENTOR_BROWSER_MAX_REQUESTS ?? config.MENTOR_MAX_REQUESTS ?? "50");
  const maximum = Number.isInteger(configured) && configured >= 1 ? Math.min(configured, 200) : 50;
  const origin =
    config.MENTOR_BROWSER_ORIGIN ?? "http://localhost:3000,http://127.0.0.1:3000";
  const generalEnabled = config.MENTOR_GENERAL_ENABLED !== "false";
  const quota = createMemoryQuota({
    perSubjectDaily: maximum,
    perSubjectMinute: Math.min(maximum, 30),
    globalDailyMicroUsd: 1_000_000,
    perRequestMicroUsd: 10_000,
  });

  return {
    enabled: true,
    origin,
    estimatedMicroUsd: 0,
    authenticate: async () => ({ id: "local-pilot" }),
    authorize: async (_subject, lessonId) => {
      if (lessonId === null) return generalEnabled;
      return allowlist.includes(lessonId);
    },
    quota,
    provider: apinexTeachingProvider(key, model, fetch),
    validateOutput: async (answer, sourceIds, evidence) =>
      reviewMentorOutput(answer, sourceIds, {
        secretFragments: [key],
        allowEmptySources: evidence === "general_model",
      }),
  };
}

/** Worker bindings come from OpenNext request context — never assume process.env holds secrets. */
export async function browserTeachingRuntime(): Promise<BrowserTeachingDependencies | null> {
  const local = localBrowserPilot();
  if (local) return local;

  try {
    const { env } = await getCloudflareContext({ async: true });
    return composeSecureRuntime(env as typeof env & MentorEnv);
  } catch {
    return null;
  }
}

/** Test seam for the production composition without Cloudflare. */
export function composeSecureRuntimeForTests(env: MentorEnv): BrowserTeachingDependencies | null {
  return composeSecureRuntime(env);
}
