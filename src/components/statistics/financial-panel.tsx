"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { financialTrends, type Interval } from "@/lib/financial-trends";
import type { Period } from "@/lib/statistics-overview";

const metrics = [
  ["revenue", "Revenue", "#2563eb"],
  ["cost", "Purchasing cost", "#9333ea"],
  ["waste", "Waste cost", "#d97706"],
  ["profit", "Profit after waste", "#0d9488"],
  ["margin", "Profit margin", "#0891b2"],
] as const;
type Key = typeof metrics[number][0];
const cad = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
function format(key: Key, value: number | null) {
  if (value === null) return "—";
  return key === "margin" ? value.toFixed(1) + "%" : cad.format(value);
}

export default function FinancialPanel({ period }: { period: Period }) {
  const [interval, setIntervalView] = useState<Interval>("Daily");
  const [metric,setMetric] = useState<Key>("profit");
  const { total, rows } = financialTrends(period.daily.filter(d => !d.closed), interval);
  const [,title,color] = metrics.find(m => m[0] === metric)!;
  return (
    <section className="min-w-0 space-y-4">
      <h2 className="text-lg font-semibold">Financial trends</h2>
      <div className="text-muted-foreground space-y-1 text-sm">
        <p>{total.count} of {total.days} days included · {total.partial} incomplete · {total.missing} without usable deliveries</p>
        {total.count < total.days && <p className="text-amber-700 dark:text-amber-400">
          Only days with complete recorded financial data are included. Overview may include partial amounts.
        </p>}
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        {metrics.map(([key,name]) => (
          <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}
            className="bg-card hover:bg-muted min-w-0 cursor-pointer rounded-xl border p-3 text-left aria-pressed:ring-2 aria-pressed:ring-primary">
            <span className="text-muted-foreground block text-xs">{name}</span>
            <span className="break-words text-lg font-semibold tabular-nums">{format(key,total[key])}</span>
          </button>
        ))}
      </div>
      <div className="bg-card min-w-0 space-y-3 rounded-xl border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">{title} · {metric === "margin" ? "%" : "CAD"}</h3>
          <div className="flex flex-wrap gap-1">
            {(["Daily","Weekly","Monthly"] as const).map(v => (
              <Button key={v} size="sm" aria-pressed={v === interval}
                variant={v === interval ? "default" : "outline"} onClick={() => setIntervalView(v)}>{v}</Button>
            ))}
          </div>
        </div>
        {rows.some(r => r[metric] !== null) ?
          <ResponsiveContainer width="100%" height={238}>
            <LineChart data={rows} margin={{ right: 12, top: 8 }}>
              <CartesianGrid vertical={false} strokeOpacity={0.2}/>
              <XAxis dataKey="label" tickFormatter={v => String(v).slice(5,10)} minTickGap={20} fontSize={11}/>
              <YAxis width={56} tickFormatter={v => Number(v).toLocaleString("en-CA",{notation:"compact"})} fontSize={11}/>
              <Tooltip contentStyle={{color:"#111827"}} formatter={v => format(metric, Number(v))}/>
              <Line dataKey={metric} name={title} stroke={color} strokeWidth={2} dot={{r:2}}
                connectNulls={false} isAnimationActive={false}/>
            </LineChart>
          </ResponsiveContainer> :
          <p className="py-6 text-sm">{total.count ? "Margin requires positive revenue." : "No complete financial days for this range."}</p>}
        <p className="text-muted-foreground text-xs">Select a card to change the chart. Weeks start on Monday. Totals use only included dates within the selected range.</p>
      </div>
      <div className="bg-card rounded-xl border">
        <h3 className="border-b p-3 font-semibold">{interval} breakdown · latest first</h3>
        {[...rows].reverse().map(row => (
          <details key={row.label} className="group border-b last:border-0">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 p-3 text-sm [&::-webkit-details-marker]:hidden">
              <span>
                <span aria-hidden className="mr-2 inline-block group-open:rotate-90">›</span>{row.label}
                <span className="text-muted-foreground block text-xs">{row.count}/{row.days} days included</span>
              </span>
              <strong className="tabular-nums">{format(metric,row[metric])}</strong>
            </summary>
            {row.count ? <dl className="bg-muted/30 space-y-2 p-3 text-sm">
              {metrics.map(([k,name]) => <div key={k} className="flex justify-between gap-2">
                <dt>{name}</dt><dd className="tabular-nums">{format(k,row[k])}</dd>
              </div>)}
            </dl> : <p className="px-3 pb-3 text-xs">{row.partial} incomplete · {row.missing} without usable deliveries</p>}
          </details>
        ))}
      </div>
      <p className="text-muted-foreground text-xs">Estimated profit after waste already includes the cost of discarded items and excludes operating expenses. Margin uses total profit divided by total revenue. Historical dates cover recorded products only.</p>
    </section>
  );
}
