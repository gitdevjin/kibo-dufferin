"use client";

import { useState } from "react";
import type { Period } from "@/lib/statistics-overview";

type Product = Period["products"][number];
const weekdays = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const avg = (n: number, days: number) => days ? (n / days).toFixed(1) : "—";
const percent = (n: number, total: number) => total ? (100 * n / total).toFixed(1) + "%" : "—";
const sorts = [
  ["sold", "Most sold"], ["leftover", "Most left over"], ["waste", "Highest waste rate"],
  ["out", "Highest sellout rate"], ["name", "Product name"],
];

function score(p: Product, key: string) {
  if (key === "out") return p.soldOut / p.days;
  if (key === "waste") return p.leftover / p.received;
  if (key === "name") return 0;
  return key === "leftover" ? p.leftover : p.sold;
}

function ProductRow({ p }: { p: Product }) {
  return (
    <details className="group bg-card rounded-xl border">
      <summary className="hover:bg-muted/40 grid cursor-pointer list-none gap-3 rounded-xl p-3 md:grid-cols-[2fr_3fr] md:items-center [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="text-muted-foreground inline-block text-lg group-open:rotate-90">›</span>
          <span className="min-w-0 break-words">
            <strong className="text-sm">{p.name}</strong>
            <span className="text-muted-foreground block text-xs">
              {p.category} · {p.days} {p.days === 1 ? "day" : "days"} counted
            </span>
          </span>
        </span>
        <span className="grid grid-cols-4 gap-1 text-right tabular-nums">
          {[
            ["Sold",p.sold],["Left",p.leftover],["Waste",percent(p.leftover,p.received)],
            ["Sold out",p.soldOut + "/" + p.days],
          ].map(([label,value]) => (
            <span key={label} className="text-sm font-semibold">
              <span className="text-muted-foreground block text-xs font-normal">{label}</span>
              {value}
            </span>
          ))}
        </span>
      </summary>
      <div className="bg-muted/30 space-y-3 rounded-b-xl border-t p-3 text-sm">
        <p>{p.received} received · {percent(p.soldOut,p.days)} of counted days sold out</p>
        <p className="text-muted-foreground text-xs">
          {p.observed ? "Sold out before discount on " + p.early + " of " + p.observed + " days with a discount count."
            : "No before-discount counts recorded."}
          {p.days < 3 && " Fewer than three delivery days recorded."}
        </p>
        <table className="w-full text-right text-xs tabular-nums md:text-sm">
          <caption className="mb-2 text-left font-semibold">Average units per delivery day</caption>
          <thead><tr>
            {["Day","Days","Received","Sold","Left","Waste"].map((label,i) =>
              <th key={label} className={i === 0 ? "text-left" : ""}>{label}</th>)}
          </tr></thead>
          <tbody>
            {[p,...p.weekdays].map((b,i) => (
              <tr key={i} className="border-t first:font-semibold">
                <th scope="row" className="py-2 text-left">{i ? weekdays[i-1] : "All"}</th>
                <td>{b.days}</td><td>{avg(b.received,b.days)}</td>
                <td>{avg(b.sold,b.days)}</td><td>{avg(b.leftover,b.days)}</td>
                <td>{percent(b.leftover,b.received)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export default function ProductPanel({ period }: { period: Period }) {
  const [search,setSearch] = useState("");
  const [category,setCategory] = useState("");
  const [sort,setSort] = useState("sold");
  const categories = [...new Set(period.products.map(p => p.category))].sort();
  const rows = period.products.filter(p => (!category || category === p.category)
    && p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b) => score(b,sort) - score(a,sort) || a.name.localeCompare(b.name) || a.id-b.id);
  const control = "bg-background h-10 min-w-0 w-full rounded-md border px-2 text-sm";
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold">Product analysis</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        <input type="search" aria-label="Search products" placeholder="Search products"
          className={control + " col-span-2 md:col-span-1"} value={search} onChange={e => setSearch(e.target.value)}/>
        <select className={control} aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className={control} aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}>
          {sorts.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      <p className="text-muted-foreground text-xs leading-relaxed">
        Showing {rows.length} of {period.products.length} products with usable delivery counts.
        Sold and left are totals. Sold out means zero leftovers at closing.
        Select a product for weekday averages.
      </p>
      {period.excluded > 0 && <p className="text-xs text-amber-700 dark:text-amber-400">
        {period.excluded} incomplete or inconsistent records excluded across all products.
      </p>}
      {!rows.length && <p>{period.products.length ? "No matching products." : "No usable deliveries in this period."}</p>}
      {rows.map(p => <ProductRow key={p.id} p={p}/>)}
    </section>
  );
}
