"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { weekdayAnalysis } from "@/lib/weekday-analysis";
import type { Period } from "@/lib/statistics-overview";

const fmt = (n: number | null) => n === null ? "—" : n.toFixed(1);
const rate = (n: number | null) => n === null ? "—" : fmt(n) + "%";

export default function WeekdayPanel({ period }: { period: Period }) {
  const rows = weekdayAnalysis(period.daily.filter(d => !d.closed));
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Weekday analysis</h2>
        <p className="text-muted-foreground text-sm">
          {period.covered} of {period.days} operating days have usable counts. Averages use only those days.
        </p>
        {period.excluded > 0 && (
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            Excluded {period.excluded} incomplete or inconsistent product records.
            Partially counted days may understate sales.
          </p>
        )}
      </div>
      {period.covered > 0 ? (
        <div className="bg-card min-w-0 rounded-xl border p-3 md:p-5">
          <h3 className="font-semibold">Average units per day</h3>
          <div className="my-3 flex gap-4 text-xs">
            <span><span className="text-teal-600">●</span> Sold</span>
            <span><span className="text-amber-600">●</span> Left over</span>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={rows} margin={{ left: 0, right: 0 }}>
              <CartesianGrid vertical={false} strokeOpacity={0.18}/>
              <XAxis dataKey="short" fontSize={11} interval={0} tickLine={false}/>
              <YAxis width={36} fontSize={11} tickLine={false}/>
              <Tooltip contentStyle={{color:"#111827"}} formatter={value => Number(value).toFixed(1)}/>
              <Bar dataKey="avgSold" name="Sold" stackId="units" fill="#0d9488" maxBarSize={48}/>
              <Bar dataKey="avgLeftover" name="Left over" stackId="units" fill="#d97706" maxBarSize={48}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <p>No usable counts for this period. Try a longer date range.</p>}
      <div className="bg-card rounded-xl border">
        <div className="border-b p-3">
          <h3 className="font-semibold">Daily averages</h3>
          <p className="text-muted-foreground text-xs">Select a weekday to see the dates behind its averages.</p>
        </div>
        <div className="grid grid-cols-[1.35fr_repeat(4,1fr)] gap-1 px-2 py-2 text-right text-[11px] font-medium md:px-4 md:text-sm">
          <span className="text-left">Day</span><span>Received</span><span>Sold</span><span>Left</span><span>Waste</span>
        </div>
        {rows.map(row => (
          <details key={row.name} className="group border-t">
            <summary className="hover:bg-muted/50 grid cursor-pointer list-none grid-cols-[1.35fr_repeat(4,1fr)] items-center gap-1 px-2 py-3 text-right text-xs tabular-nums md:px-4 md:text-sm [&::-webkit-details-marker]:hidden">
              <span className="text-left font-medium">
                <span aria-hidden className="mr-1 inline-block group-open:rotate-90">›</span>
                <span className="md:hidden">{row.short}</span><span className="hidden md:inline">{row.name}</span>
                <span className="text-muted-foreground block text-[11px] font-normal">
                  {row.used}/{row.dates.length} days
                </span>
              </span>
              <span>{fmt(row.avgReceived)}</span><strong>{fmt(row.avgSold)}</strong>
              <span>{fmt(row.avgLeftover)}</span><span>{rate(row.wasteRate)}</span>
            </summary>
            <div className="bg-muted/40 px-2 py-2 text-xs md:px-4">
              {!row.dates.length ? <p>No {row.name} in this range.</p> :
                <table className="w-full text-right tabular-nums">
                  <caption className="mb-2 text-left font-medium">{row.name} · actual units</caption>
                  <thead><tr><th className="text-left">Date</th><th>Received</th><th>Sold</th><th>Left</th></tr></thead>
                  <tbody>{row.dates.map(d => (
                    <tr key={d.date} className="border-t">
                      <td className="py-2 text-left">{d.date}</td>
                      {d.received === null || d.received <= 0 || d.sold === null || d.leftover === null
                        ? <td colSpan={3}>No usable counts</td>
                        : <><td>{d.received}</td><td>{d.sold}</td><td>{d.leftover}</td></>}
                    </tr>
                  ))}</tbody>
                </table>}
            </div>
          </details>
        ))}
      </div>
      <p className="text-muted-foreground text-xs">
        Waste is total leftover units divided by total received units for that weekday.
        A dash means no usable data. Historical dates include recorded products only.
      </p>
    </section>
  );
}
