type Day = {
  date: string;
  received: number | null;
  sold: number | null;
  leftover: number | null;
};

const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function weekdayAnalysis(daily: readonly Day[]) {
  const groups = names.map(name => ({
    name, short: name.slice(0, 3), dates: [] as Day[],
    used: 0, received: 0, sold: 0, leftover: 0,
  }));
  for (const day of daily) {
    // The API already supplies Toronto calendar dates, not timestamps.
    const index = (new Date(day.date + "T00:00:00Z").getUTCDay() + 6) % 7;
    const g = groups[index];
    g.dates.push(day);
    if (day.received === null || day.received <= 0 ||
        day.sold === null || day.leftover === null) continue;
    g.used++;
    g.received += day.received;
    g.sold += day.sold;
    g.leftover += day.leftover;
  }
  return groups.map(g => ({
    ...g,
    avgReceived: g.used ? g.received / g.used : null,
    avgSold: g.used ? g.sold / g.used : null,
    avgLeftover: g.used ? g.leftover / g.used : null,
    wasteRate: g.received ? 100 * g.leftover / g.received : null,
  }));
}
