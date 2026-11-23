"use client";

import { useSyncExternalStore } from "react";
import { readStore, subscribeStore } from "./local-store";
import type { MiguelStoreV1 } from "./types";

/** Must be a stable reference for useSyncExternalStore. */
const SERVER_SNAPSHOT: MiguelStoreV1 = {
  version: 1,
  profile: {
    id: "ssr",
    challengeStartDate: "1970-01-01",
    createdAt: "1970-01-01T00:00:00.000Z",
    timezone: "UTC",
  },
  dayProgress: {
    "1": {
      day: 1,
      status: "available",
      completedTeachSteps: [],
      practiceCompleted: false,
      quizScore: null,
      quizPassed: false,
      reflectionText: null,
      reflectionSaved: false,
      completedAt: null,
      updatedAt: "1970-01-01T00:00:00.000Z",
      xpAwarded: {},
    },
  },
  learningJournal: [],
  productFeedback: [],
  streak: { current: 0, longest: 0, lastActiveDate: null },
  xp: 0,
};

export function getServerSnapshot(): MiguelStoreV1 {
  return SERVER_SNAPSHOT;
}

export function useMiguelStore() {
  return useSyncExternalStore(subscribeStore, readStore, getServerSnapshot);
}
