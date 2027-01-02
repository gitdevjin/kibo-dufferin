"use client";

import { useState } from "react";
import type { Period } from "@/lib/statistics-overview";
import { compareWeather, weekdays } from "@/lib/weather-analysis";

type Rows = ReturnType<typeof compareWeather>["temperature"];
const measurement = (n: number | null | undefined, unit: string) =>
  n == null ? "—" : n.toFixed(1) + unit;

function Comparison({ title, rows }: { title: string; rows: Rows }) {
  const max = Math.max(1, ...rows.map(r => r.avgSold ?? 0));
  return <section className="bg-card min-w-0 rounded-xl border p-3 md:p-4">
    <h3 className="mb-3 font-semibold">{title}</h3>
    <div className="text-muted-foreground grid grid-cols-[2fr_1fr_1fr_1fr] gap-1 pb-2 text-right text-xs">
      <span className="text-left">Group</span><span>Days</span><span>Avg sold</span><span>Waste</span>
    </div>
    {rows.map(r => !r.days.length ? null : (
      <details className="group border-t" key={r.label}>
        <summary className="cursor-pointer list-none py-3 [&::-webkit-details-marker]:hidden">
          <span className="grid grid-cols-[2fr_1fr_1fr_1fr] items-center gap-1 text-right text-xs tabular-nums md:text-sm">
            <span className="text-left font-medium">
              <span aria-hidden className="mr-1 inline-block group-open:rotate-90">›</span>{r.label}
            </span>
            <span>{r.days.length}</span>
            <strong>{measurement(r.avgSold,"")}</strong>
            <span>{measurement(r.waste,"%")}</span>
          </span>
          <span className="bg-muted mt-2 block h-2 rounded-full">
            <span className="block h-full rounded-full bg-sky-600" style={{width: 100*(r.avgSold ?? 0)/max + "%"}}/>
          </span>
        </summary>
        <div className="bg-muted/40 mb-2 max-h-72 divide-y overflow-y-auto rounded-lg px-2">
          {r.days.map(d => <div key={d.date} className="py-2 text-xs tabular-nums">
            <div className="flex flex-wrap justify-between gap-1">
              <strong>{d.date}</strong>
              <span>{d.received} received · {d.sold} sold · {d.left} left</span>
            </div>
            <div className="text-muted-foreground mt-1">
              Mean {measurement(d.weather?.temperatureMean,"°C")} · Precip. {measurement(d.weather?.precipitation," mm")} · Snow {measurement(d.weather?.snowfall," cm")}
            </div>
          </div>)}
        </div>
      </details>
    ))}
  </section>;
}

export default function WeatherPanel({ period }: { period: Period }) {
  const [category,setCategory] = useState("");
  const [product,setProduct] = useState("");
  const [weekday,setWeekday] = useState("");
  const options = period.products.filter(p => !category || p.category === category)
    .sort((a,b) => a.name.localeCompare(b.name));
  const groups = [...new Set(period.products.map(p => p.category))].sort();
  const result = compareWeather(period,category,product,weekday);
  const field = "bg-background h-10 min-w-0 rounded-md border px-2 text-sm";
  return <section className="min-w-0 space-y-4">
    <h2 className="text-lg font-semibold">Toronto weather and sales</h2>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
      <select aria-label="Category" className={field} value={category}
        onChange={e => {setCategory(e.target.value); setProduct("");}}>
        <option value="">All categories</option>
        {groups.map(c => <option key={c}>{c}</option>)}
      </select>
      <select aria-label="Weekday" className={field} value={weekday} onChange={e => setWeekday(e.target.value)}>
        <option value="">All weekdays</option>
        {weekdays.map(d => <option key={d}>{d}</option>)}
      </select>
      <select aria-label="Product" className={field+" col-span-2 md:col-span-1"} value={product} onChange={e => setProduct(e.target.value)}>
        <option value="">All products</option>
        {options.map(p => <option key={p.id} value={p.id}>{p.name} · {p.category}</option>)}
      </select>
    </div>
    <p className="text-muted-foreground text-sm">
      {result.count} matching days with usable deliveries. Select a group to inspect dates and counts.
      For a closer comparison, choose one weekday and check how many days each group includes.
    </p>
    {period.excluded > 0 && <p className="text-xs text-amber-700 dark:text-amber-400">
      {period.excluded} incomplete or inconsistent product records excluded across the full period. Partial days can understate sales.
    </p>}
    {result.count ? <div className="grid min-w-0 gap-3 lg:grid-cols-2">
      <Comparison title="Precipitation" rows={result.precipitation}/>
      <Comparison title="Daily mean temperature" rows={result.temperature}/>
    </div> : <p>No deliveries matched. Try a wider period or clear a filter.</p>}
    <p className="text-muted-foreground text-xs leading-relaxed">
      Bars show average units sold per matching day. Waste is leftover units divided by received units.
      Positive snowfall takes priority. Rain / wet means precipitation with zero recorded snowfall.
      Unknown readings stay separate. Stock availability and other factors may explain sales differences.
    </p>
  </section>;
}
