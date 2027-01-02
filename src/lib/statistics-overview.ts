export const dayMs = 86400000;

export function torontoToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k)?.value)
    .join("-");
}

export function shift(date: string, days: number) {
  return new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);
}

export function validDate(date: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    date >= "0002-01-01" &&
    Number.isFinite(Date.parse(date)) &&
    shift(date, 0) === date
  );
}

export function range(start: string, end: string, today: string) {
  if (!validDate(start) || !validDate(end) || start > end || end > today)
    return null;
  const days = (Date.parse(end) - Date.parse(start)) / dayMs + 1;
  if (days > 366) return null;
  return {
    start,
    end,
    days,
    previousStart: shift(start, -days),
    previousEnd: shift(start, -1),
  };
}

export type Count = {
  displayOrder: number;
  productId: number;
  name: string;
  category: string;
  receivedQty: number | null;
  leftoverQty: number | null;
  beforeDiscountQty: number | null;
  costPrice: number | null;
  sellingPrice: number | null;
};

type Financial = {
  totalCost: number | null;
  estimatedRevenue: number | null;
  leftoverCost: number | null;
  profitAfterWaste: number | null;
  isFinancialPartial: boolean;
};

const percent = (n: number, d: number) => (d > 0 ? (100 * n) / d : null);

function bucket() {
  return {
    days: 0,
    received: 0,
    sold: 0,
    leftover: 0,
    soldOut: 0,
    early: 0,
    observed: 0,
  };
}

function record(
  b: ReturnType<typeof bucket>,
  qty: number,
  left: number,
  bd: number | null,
) {
  b.days++;
  b.received += qty;
  b.sold += qty - left;
  b.leftover += left;
  if (left === 0) b.soldOut++;
  if (bd !== null) b.observed++;
  if (bd === 0) b.early++;
}

export function emptyDiscount() {
  return {
    regular: 0,
    discounted: 0,
    left: 0,
    unknownSold: 0,
    regularCents: 0,
    discountedCents: 0,
    markdownCents: 0,
    unpriced: 0,
  };
}

function newProduct(row: Count) {
  return {
    id: row.productId,
    name: row.name,
    category: row.category,
    ...bucket(),
    discount: emptyDiscount(),
    weekdays: Array.from({ length: 7 }, bucket),
  };
}

export type WeatherReading = {
  temperatureMean: number | null;
  precipitation: number | null;
  snowfall: number | null;
};

export function summarize(
  start: string,
  days: number,
  byDate: Map<string, Count[]>,
  financial: (rows: Count[]) => Financial,
  weather?: Map<string, WeatherReading>,
  closures: ReadonlySet<string> = new Set(),
) {
  const products = new Map<number, ReturnType<typeof newProduct>>();
  const categories = new Map<string, number>();
  let received = 0,
    sold = 0,
    leftover = 0,
    excluded = 0,
    counted = 0;
  let partial = false;
  const cents = { estimatedRevenue: 0, leftoverCost: 0, profitAfterWaste: 0 };
  const seen = new Set<keyof typeof cents>();
  const daily = Array.from({ length: days }, (_, i) => {
    const date = shift(start, i);
    const weekday = (new Date(date).getUTCDay() + 6) % 7;
    const beforeExcluded = excluded;
    const closed = closures.has(date);
    const rows = closed ? [] : (byDate.get(date) ?? []);
    const items: [id: number, received: number, left: number][] = [];
    let r = 0,
      l = 0,
      valid = 0;
    for (const row of rows) {
      const {
        receivedQty: qty,
        leftoverQty: left,
        beforeDiscountQty: bd,
      } = row;
      if (qty === 0 && (left ?? 0) === 0 && (bd ?? 0) === 0) continue;
      if (
        qty === null ||
        left === null ||
        left < 0 ||
        qty < left ||
        (bd !== null && (bd > qty || bd < left))
      ) {
        excluded++;
        continue;
      }
      if (weather) items.push([row.productId, qty, left]);
      valid++;
      r += qty;
      l += left;
      const p = products.get(row.productId) ?? newProduct(row);
      record(p, qty, left, bd);
      record(p.weekdays[weekday], qty, left, bd);
      const d = p.discount;
      if (bd === null) {
        d.unknownSold += qty - left;
      } else {
        const regular = qty - bd;
        const discounted = bd - left;
        d.regular += regular;
        d.discounted += discounted;
        d.left += left;
        if (row.sellingPrice !== null && row.sellingPrice > 0) {
          const price = Math.round(row.sellingPrice * 100);
          const reduced = Math.round((price * 7) / 10);
          d.regularCents += regular * price;
          d.discountedCents += discounted * reduced;
          d.markdownCents += discounted * (price - reduced);
        } else {
          d.unpriced += regular + discounted;
        }
      }
      products.set(p.id, p);
      categories.set(
        p.category,
        (categories.get(p.category) ?? 0) + qty - left,
      );
    }
    const summary = rows.length ? financial(rows) : null;
    const finance =
      summary &&
      valid > 0 &&
      beforeExcluded === excluded &&
      !summary.isFinancialPartial &&
      summary.estimatedRevenue != null &&
      summary.totalCost != null &&
      summary.leftoverCost != null &&
      summary.profitAfterWaste != null
        ? {
            revenue: summary.estimatedRevenue,
            cost: summary.totalCost,
            waste: summary.leftoverCost,
            profit: summary.profitAfterWaste,
          }
        : null;
    const financeStatus = finance
      ? "complete"
      : valid || beforeExcluded !== excluded
        ? "partial"
        : "missing";
    if (summary) {
      if (summary.isFinancialPartial) partial = true;
      for (const key of Object.keys(cents) as (keyof typeof cents)[]) {
        const value = summary[key];
        if (value == null) {
          if (valid) partial = true;
        } else {
          cents[key] += Math.round(value * 100);
          seen.add(key);
        }
      }
    }
    received += r;
    sold += r - l;
    leftover += l;
    counted += valid;
    return {
      date,
      closed,
      finance,
      financeStatus,
      items,
      weather: weather?.get(date) ?? null,
      received: valid ? r : null,
      sold: valid ? r - l : null,
      leftover: valid ? l : null,
      wasteRate: percent(l, r),
    };
  });
  const amount = (key: keyof typeof cents) =>
    seen.has(key) ? cents[key] / 100 : null;
  const revenue = amount("estimatedRevenue"),
    profit = amount("profitAfterWaste");
  const top = (key: "sold" | "leftover") =>
    [...products.values()]
      .filter((p) => p[key] > 0)
      .sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name))
      .slice(0, 10)
      .map(({ id, name, category, sold, leftover }) => ({
        id,
        name,
        category,
        sold,
        leftover,
      }));
  return {
    start,
    end: shift(start, days - 1),
    days: daily.filter((d) => !d.closed).length,
    excluded,
    closedDates: daily.filter((d) => d.closed).map((d) => d.date),
    covered: daily.filter((d) => d.sold !== null).length,
    partial,
    metrics: {
      received: counted ? received : null,
      sold: counted ? sold : null,
      leftover: counted ? leftover : null,
      wasteRate: percent(leftover, received),
      estimatedRevenue: revenue,
      leftoverCost: amount("leftoverCost"),
      profitAfterWaste: profit,
      profitMargin:
        revenue !== null && profit !== null ? percent(profit, revenue) : null,
    },
    products: [...products.values()],
    daily,
    best: top("sold"),
    wasted: top("leftover"),
    categories: [...categories]
      .map(([name, value]) => ({ name, value }))
      .filter((c) => c.value > 0)
      .sort((a, b) => b.value - a.value),
  };
}

export type Period = ReturnType<typeof summarize>;
export type Overview = {
  current: Period;
  previous: Pick<
    Period,
    "start" | "end" | "days" | "metrics" | "covered" | "partial" | "excluded"
  >;
};
