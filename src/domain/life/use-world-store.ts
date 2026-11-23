"use client";

import { useSyncExternalStore } from "react";
import { readWorldState, subscribeWorldStore } from "./store";
import type { LifeState } from "./types";

const SERVER_NULL: LifeState | null = null;

export function useWorldStore(): LifeState | null {
  return useSyncExternalStore(subscribeWorldStore, readWorldState, () => SERVER_NULL);
}
