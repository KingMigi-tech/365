/** Calendar date YYYY-MM-DD in a given IANA timezone. */
export function localDateString(instant: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(instant);
  } catch {
    return instant.toISOString().slice(0, 10);
  }
}

/** Previous calendar date in the learner timezone. */
export function previousLocalDate(dateStr: string, timeZone: string): string {
  // Interpret dateStr as noon UTC to avoid DST edge when shifting days.
  const [y, m, d] = dateStr.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  probe.setUTCDate(probe.getUTCDate() - 1);
  return localDateString(probe, timeZone);
}

export function nextStreak(args: {
  lastActiveDate: string | null;
  current: number;
  longest: number;
  todayLocal: string;
  timeZone: string;
}): { current: number; longest: number; lastActiveDate: string } {
  const { lastActiveDate, todayLocal, timeZone } = args;
  if (lastActiveDate === todayLocal) {
    return {
      current: args.current,
      longest: args.longest,
      lastActiveDate: todayLocal,
    };
  }
  let current = 1;
  if (lastActiveDate) {
    const yesterday = previousLocalDate(todayLocal, timeZone);
    if (lastActiveDate === yesterday) {
      current = args.current + 1;
    } else {
      // Long gap or non-adjacent day — restart streak.
      current = 1;
    }
  }
  return {
    current,
    longest: Math.max(args.longest, current),
    lastActiveDate: todayLocal,
  };
}
