import type { Period } from "./statistics-overview";

export type Interval = "Daily" | "Weekly" | "Monthly";
type Day = Period["daily"][number];

function groupKey(date: string, interval: Interval) {
  if (interval === "Monthly") return date.slice(0,7);
  if (interval === "Daily") return date;
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}

function totals(days: Day[]) {
  let count = 0, partial = 0, revenue = 0, cost = 0, waste = 0, profit = 0;
  for (const d of days) {
    if (!d.finance) {
      if (d.financeStatus === "partial") partial++;
      continue;
    }
    count++;
    revenue += Math.round(d.finance.revenue * 100);
    cost += Math.round(d.finance.cost * 100);
    waste += Math.round(d.finance.waste * 100);
    profit += Math.round(d.finance.profit * 100);
  }
  return {
    count, partial, missing: days.length - count - partial, days: days.length,
    revenue: count ? revenue / 100 : null,
    cost: count ? cost / 100 : null,
    waste: count ? waste / 100 : null,
    profit: count ? profit / 100 : null,
    margin: revenue > 0 ? 100 * profit / revenue : null,
  };
}

export function financialTrends(daily: Day[], interval: Interval) {
  const groups = new Map<string, Day[]>();
  for (const d of daily) {
    const key = groupKey(d.date, interval);
    const days = groups.get(key) ?? [];
    days.push(d);
    groups.set(key, days);
  }
  const rows = [...groups.values()].map(days => {
    const start = days[0].date, end = days[days.length-1].date;
    const label = start === end ? start : start + " – " + end;
    return { label, ...totals(days) };
  });
  return { rows, total: totals(daily) };
}
