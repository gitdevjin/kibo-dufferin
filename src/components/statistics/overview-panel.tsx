"use client";

import type { ReactNode } from "react";
import type { Overview, Period } from "@/lib/statistics-overview";
import {
  ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip,
  Legend, PieChart, Pie, Cell, BarChart, Bar,
} from "recharts";

const colors = ["#0d9488","#2563eb","#d97706","#9333ea","#db2777","#64748b","#0891b2","#65a30d"];
const cad = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const cards = [
  ["received","Received","qty"], ["sold","Sold","qty"], ["leftover","Leftover","qty"],
  ["wasteRate","Waste rate","rate"], ["estimatedRevenue","Est. revenue","money"],
  ["leftoverCost","Waste cost","money"], ["profitAfterWaste","Profit after waste","money"],
  ["profitMargin","Profit margin","rate"],
] as const;

function change(now: number | null, prev: number | null, rate: boolean) {
  if (now === null || prev === null) return "No comparison";
  const diff = now - prev;
  const sign = diff > 0 ? "+" : "";
  if (rate) return sign + diff.toFixed(1) + " pp";
  if (prev <= 0) return "Prior " + prev.toLocaleString("en-CA");
  return sign + (100 * diff / prev).toFixed(1) + "%";
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="bg-card min-w-0 rounded-xl border p-4">
    <h2 className="mb-4 font-semibold">{title}</h2>{children}
  </section>;
}

function Ranking({ rows, field }: { rows: Period["best"]; field: "sold" | "leftover" }) {
  return <Panel title={field === "sold" ? "Top 10 sellers · units" : "Top 10 leftovers · units"}>
    {!rows.length && <p className="text-muted-foreground text-sm">No units recorded.</p>}
    <ol className="space-y-3">
      {rows.map(p => <li key={p.id}>
        <div className="mb-1 flex justify-between gap-3 text-sm">
          <span>{p.name} <small className="text-muted-foreground">{p.category}</small></span>
          <b>{p[field]}</b>
        </div>
        <div className="bg-muted h-2 rounded-full">
          <div className="h-full rounded-full" style={{
            width: 100 * p[field] / rows[0][field] + "%",
            background: field === "sold" ? colors[0] : colors[2],
          }} />
        </div>
      </li>)}
    </ol>
  </Panel>;
}

export default function OverviewPanel({ current: c, previous: p }: Overview) {
  const comparable = c.days > 0 && c.days === p.days && c.covered === c.days && p.covered === c.days && !c.excluded && !p.excluded;
  return <>
    <div className="text-muted-foreground space-y-1 text-sm">
      <p>{c.covered}/{c.days} operating days with usable counts · {c.excluded} incomplete or inconsistent product records excluded from quantities.</p>
      <p>Previous period {p.start} – {p.end} · {p.covered}/{p.days} operating days with usable counts.</p>
      {!comparable && <p>Changes require complete counts and equal nonzero operating days.</p>}
      {(c.partial || p.partial) && <p className="text-amber-700 dark:text-amber-400">
        {c.partial ? "Current financial totals are partial. " : ""}
        {p.partial ? "Previous financial totals are partial. " : ""}
        Financial changes are hidden.
      </p>}
    </div>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {cards.map(([key,label,type],i) => {
        const value = c.metrics[key];
        return <div key={key} className="bg-card min-w-0 rounded-xl border p-3">
          <div className="text-muted-foreground text-xs">{label}</div>
          <div className="my-1 break-words text-lg font-semibold tabular-nums md:text-2xl">
            {value === null ? "—" : type === "money" ? cad.format(value) :
              type === "rate" ? value.toFixed(1) + "%" : value.toLocaleString("en-CA")}
          </div>
          {comparable && (i < 4 || (!c.partial && !p.partial)) &&
            <div className="text-muted-foreground text-xs">{change(value,p.metrics[key],type === "rate")}</div>}
        </div>;
      })}
    </div>
    {!c.covered ? <p>No completed delivery and leftover counts in this period.</p> :
    <div className="grid min-w-0 gap-3 lg:grid-cols-2">
      <Panel title="Daily units">
        <ResponsiveContainer width="100%" height={245}>
          <LineChart data={c.daily}>
            <CartesianGrid vertical={false} strokeOpacity={0.2}/>
            <XAxis dataKey="date" fontSize={11} tickFormatter={v => String(v).slice(5)} minTickGap={24}/>
            <YAxis width={38} fontSize={11} allowDecimals={false}/>
            <Tooltip contentStyle={{ color: "#111827" }}/><Legend wrapperStyle={{ fontSize: 12 }}/>
            {(["received","sold","leftover"] as const).map((key,i) =>
              <Line key={key} dataKey={key} stroke={[colors[1],colors[0],colors[2]][i]}
                strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </Panel>
      <Panel title="Units sold by category">
        {c.categories.length ? <>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart><Pie data={c.categories} dataKey="value" nameKey="name" innerRadius={45} outerRadius={73}>
              {c.categories.map((item,i) => <Cell key={item.name} fill={colors[i % colors.length]} />)}
            </Pie><Tooltip contentStyle={{ color: "#111827" }}/></PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {c.categories.map((item,i) => <span key={item.name}>
              <span style={{ color: colors[i % colors.length] }}>●</span> {item.name} · {item.value}
            </span>)}
          </div>
        </> : <p>No sales recorded.</p>}
      </Panel>
      <div className="lg:col-span-2">
        <Panel title="Daily waste rate · leftover units ÷ received units">
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={c.daily}>
              <XAxis dataKey="date" fontSize={11} tickFormatter={v => String(v).slice(5)} minTickGap={24}/>
              <YAxis width={45} fontSize={11} unit="%"/>
              <Tooltip contentStyle={{ color: "#111827" }} formatter={v => Number(v).toFixed(1) + "%"}/>
              <Bar dataKey="wasteRate" name="Waste" fill={colors[2]} maxBarSize={32}/>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
      <Ranking rows={c.best} field="sold"/><Ranking rows={c.wasted} field="leftover"/>
    </div>}
    <p className="text-muted-foreground text-xs">CAD · Changes compare equal periods. Rates use percentage points (pp). Past days include recorded products only. Missing days are gaps, not zero sales.</p>
  </>;
}

