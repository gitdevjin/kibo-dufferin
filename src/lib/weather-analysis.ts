import type { Period, WeatherReading } from "./statistics-overview";

export const weekdays = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const labels = {
  precipitation: ["Dry", "Rain / wet", "Snow or mixed", "Wet · snow unknown", "Unknown"],
  temperature: ["Below 0°C", "0 to <10°C", "10 to <20°C", "20 to <30°C", "30°C and up", "Unknown"],
};

function condition(w: WeatherReading | null) {
  const snow = w?.snowfall;
  const mm = w?.precipitation;
  if (snow != null && snow > 0) return 2;
  if (mm == null || mm < 0) return 4;
  if (mm === 0) return 0;
  return snow === 0 ? 1 : 3;
}

function band(t: number | null | undefined) {
  if (t == null || !Number.isFinite(t)) return 5;
  return t < 0 ? 0 : t < 10 ? 1 : t < 20 ? 2 : t < 30 ? 3 : 4;
}

export function compareWeather(period: Period, category = "", product = "", weekday = "") {
  const ids = new Set(period.products.filter(p =>
    (!category || p.category === category) && (!product || String(p.id) === product)
  ).map(p => p.id));
  const days = period.daily.flatMap(d => {
    if (weekday && weekdays[(new Date(d.date).getUTCDay()+6)%7] !== weekday) return [];
    let received = 0, left = 0;
    for (const [id, qty, remaining] of d.items) {
      if (!ids.has(id)) continue;
      received += qty;
      left += remaining;
    }
    return received ? [{ date: d.date, received, left, sold: received-left, weather: d.weather }] : [];
  });
  function group(key: keyof typeof labels) {
    const rows = labels[key].map(label => ({ label, days: [] as typeof days, received: 0, left: 0 }));
    for (const day of days) {
      const index = key === "temperature" ? band(day.weather?.temperatureMean) : condition(day.weather);
      const row = rows[index];
      row.days.push(day);
      row.received += day.received;
      row.left += day.left;
    }
    return rows.map(r => ({
      ...r, avgSold: r.days.length ? (r.received-r.left)/r.days.length : null,
      waste: r.received ? 100*r.left/r.received : null,
    }));
  }
  return { count: days.length, precipitation: group("precipitation"), temperature: group("temperature") };
}
