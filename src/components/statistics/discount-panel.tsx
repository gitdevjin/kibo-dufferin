"use client";

import { useState } from "react";
import { emptyDiscount, type Period } from "@/lib/statistics-overview";

type Mix = ReturnType<typeof emptyDiscount>;
const cad = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const sold = (d: Mix) => d.regular + d.discounted;
const ratio = (n: number, total: number) => total ? (100 * n / total).toFixed(1) + "%" : "—";
const share = (d: Mix) => sold(d) ? d.discounted / sold(d) : -1;

function Breakdown({ mix, days }: { mix: Mix; days: number }) {
  const amount = (cents: number) => days && !mix.unpriced
    ? cad.format(cents / 100) : "—";
  const entries = [
    ["Regular units", days ? mix.regular : "—"],
    ["Discounted units", days ? mix.discounted : "—"],
    ["Left at closing", days ? mix.left : "—"],
    ["Regular revenue", amount(mix.regularCents)],
    ["Discount revenue", amount(mix.discountedCents)],
    ["Markdown value", amount(mix.markdownCents)],
  ];
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {entries.map(([label,value]) => (
          <div key={label}>
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="break-words font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground text-xs">
        Sold after markdown · {ratio(mix.discounted, mix.discounted + mix.left)} of units remaining at discount time
      </p>
      {mix.unpriced > 0 && <p className="text-xs text-amber-700 dark:text-amber-400">
        Dollar figures hidden because {mix.unpriced} sold units lack a valid historical price.
      </p>}
    </div>
  );
}

function MixBar({ mix }: { mix: Mix }) {
  if (!sold(mix)) return null;
  return (
    <div aria-hidden className="flex h-2 overflow-hidden rounded-full bg-teal-600">
      <div className="ml-auto bg-amber-500" style={{ width: 100 * share(mix) + "%" }}/>
    </div>
  );
}

export default function DiscountPanel({ period }: { period: Period }) {
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("share");
  const categories = [...new Set(period.products.map(p => p.category))].sort();
  const score = (m: Mix) => sort === "value" && m.unpriced ? -1 : sort === "units" ? m.discounted
    : sort === "value" ? m.markdownCents : share(m);
  const rows = period.products.filter(p => (!category || p.category === category) &&
    p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b) => score(b.discount) - score(a.discount) ||
      sold(b.discount) - sold(a.discount) || a.name.localeCompare(b.name));
  const total = emptyDiscount();
  let observed = 0, eligible = 0;
  for (const p of rows) {
    observed += p.observed;
    eligible += p.days;
    for (const k of Object.keys(total) as (keyof Mix)[]) total[k] += p.discount[k];
  }
  const control = "bg-background h-10 min-w-0 rounded-md border px-2 text-sm";
  return (
    <section className="min-w-0 space-y-4">
      <h2 className="text-lg font-semibold">Discount analysis · 30% off</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        <input type="search" aria-label="Search products" placeholder="Search products"
          className={control + " col-span-2 md:col-span-1"} value={search} onChange={e => setSearch(e.target.value)}/>
        <select className={control} aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className={control} aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="share">Discount share</option>
          <option value="units">Discounted units</option>
          <option value="value">Markdown value</option>
        </select>
      </div>
      {period.excluded > 0 && <p className="text-muted-foreground text-xs">
        Across all products, {period.excluded} incomplete or inconsistent records were excluded.
      </p>}
      {!rows.length ? <p>No matching deliveries in this period.</p> : <>
        <div className="bg-card space-y-3 rounded-xl border p-4">
          <h3 className="font-medium">Discount share of known sales</h3>
          <p className="text-2xl font-semibold">{ratio(total.discounted,sold(total))}</p>
          <MixBar mix={total}/>
          <div className="flex flex-wrap gap-4 text-xs">
            <span><span className="text-teal-600">●</span> Regular</span>
            <span><span className="text-amber-500">●</span> Discounted</span>
          </div>
          <p className="text-muted-foreground text-sm">
            Before-discount counts recorded for {observed} of {eligible} product-days.
            {observed < eligible && (" Excluded " + total.unknownSold + " sales with unknown timing.")}
          </p>
          {observed ? <Breakdown mix={total} days={observed}/> :
            <p>No before-discount counts available for this selection.</p>}
        </div>
        <h3 className="font-semibold">Discount share by product</h3>
        <div className="space-y-2">
          {rows.map(p => (
            <details key={p.id} className="bg-card group rounded-xl border">
              <summary className="cursor-pointer list-none space-y-2 p-3 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-2">
                  <span className="min-w-0 break-words text-sm font-medium">
                    <span aria-hidden className="mr-2 inline-block group-open:rotate-90">›</span>{p.name}
                    <span className="text-muted-foreground block text-xs font-normal">
                      {p.category} · {p.observed}/{p.days} days with counts
                    </span>
                  </span>
                  <span className="shrink-0 text-right font-semibold tabular-nums">
                    {ratio(p.discount.discounted,sold(p.discount))}
                    <span className="text-muted-foreground block text-xs font-normal">
                      {sold(p.discount) ? p.discount.discounted + " of " + sold(p.discount) + " sold" :
                        p.observed ? "No known sales" : "No discount count"}
                    </span>
                  </span>
                </span>
                {sold(p.discount) > 0 && <span aria-hidden className="flex h-1.5 overflow-hidden rounded-full bg-teal-600">
                  <span className="ml-auto bg-amber-500" style={{width: 100 * share(p.discount) + "%"}}/>
                </span>}
              </summary>
              <div className="bg-muted/30 space-y-2 border-t p-3 text-sm">
                <Breakdown mix={p.discount} days={p.observed}/>
                {p.days > p.observed && <p>{p.discount.unknownSold} sales excluded because the discount count was missing.</p>}
              </div>
            </details>
          ))}
        </div>
        <p className="text-muted-foreground text-xs leading-relaxed">
          All figures use days with a recorded before-discount count. Estimated CAD amounts use historical prices
          with 30% off rounded to cents per unit. Markdown value measures the price reduction on sold units.
          Some of those units might have gone unsold at full price.
        </p>
      </>}
    </section>
  );
}
