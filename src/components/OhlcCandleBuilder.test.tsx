/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";
import { isValidOhlc } from "./OhlcCandleBuilder";

describe("OHLC invariant", () => {
  it("accepts valid candles", () => {
    expect(isValidOhlc(21, 25, 20, 24)).toBe(true);
    expect(isValidOhlc(24, 25, 20, 21)).toBe(true);
  });

  it("rejects low above open/close or high below", () => {
    expect(isValidOhlc(21, 22, 23, 24)).toBe(false);
    expect(isValidOhlc(10, 9, 8, 10)).toBe(false);
  });
});
