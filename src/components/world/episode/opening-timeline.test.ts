import { expect, it } from "vitest";
import { openingSample } from "./opening-timeline";
it("samples a registered blink and never exposes choices before the end", () => {
  expect([1599, 1600, 1650, 1730, 1780].map(t => openingSample(t).frame)).toEqual([0, 1, 2, 1, 0]);
  expect(openingSample(3499).message).toBe(false);
  expect(openingSample(3500).message).toBe(true);
  expect(openingSample(8999).ready).toBe(false);
  expect(openingSample(9000).ready).toBe(true);
});
