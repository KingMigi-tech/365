export const OPENING_DURATION = 9000;
export function openingSample(time: number) {
  const ms = Math.max(0, Math.min(OPENING_DURATION, time));
  const blink = (start: number) => ms >= start && ms < start + 180
    ? (ms < start + 50 || ms >= start + 130 ? 1 : 2) : 0;
  return { frame: blink(1600) || blink(6100),
    phase: ms < 3500 ? "Quiet opening" : ms < 5500 ? "Incoming reminder" : ms < 8000 ? "Reaction drawing needed — held still" : "Settling",
    message: ms >= 3500, ready: ms >= OPENING_DURATION };
}
