"use client";

import { useSyncExternalStore } from "react";
import { createInitialLabState } from "./engine";
import { DEFAULT_SCENARIO } from "./fixtures";
import { readLabState, subscribeLabStore } from "./scenario-store";
import type { MarketLabState } from "./types";

/** Stable SSR snapshot — same seed as default Explorer scenario. */
const SERVER_LAB: MarketLabState = createInitialLabState(DEFAULT_SCENARIO);

export function useLabStore() {
  return useSyncExternalStore(subscribeLabStore, readLabState, () => SERVER_LAB);
}
