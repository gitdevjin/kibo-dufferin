"use client";

import Link from "next/link";
import { useState } from "react";
import { usePermissions } from "@/hooks/use-permissions";
import OverviewPanel from "@/components/statistics/overview-panel";
import FinancialPanel from "@/components/statistics/financial-panel";
import WeatherPanel from "@/components/statistics/weather-panel";
import DiscountPanel from "@/components/statistics/discount-panel";
import ProductPanel from "@/components/statistics/product-panel";
import WeekdayPanel from "@/components/statistics/weekday-panel";
import { Button } from "@/components/ui/button";

import { useStatisticsOverview } from "@/hooks/queries/use-statistics-overview";
import { range, shift, torontoToday } from "@/lib/statistics-overview";

export default function StatisticsPage() {
  const {user, canViewStatistics, isPending, error} = usePermissions();
  if (isPending) return <p>Loading session…</p>;
  if (error || !user || !canViewStatistics) return <p role="alert">Manager access required.</p>;
  return <StatisticsContent key={user.id} userId={user.id} />;
}

function StatisticsContent({userId}: {userId:number}) {
  const today = torontoToday();
  const [view, setView] = useState<"Overview" | "Weekdays" | "Products" | "Discounts" | "Weather" | "Financial">("Overview");
  const [dates,setDates] = useState({ start: shift(today,-29), end: today });
  const [draft,setDraft] = useState(dates);
  const query = useStatisticsOverview(dates.start,dates.end,userId);
  return <div className="flex min-w-0 flex-col gap-4 p-2 pb-8 md:p-5">
    <header className="flex items-center justify-between gap-2">
      <h1 className="text-xl font-bold md:text-3xl">Statistics</h1>
      <Link href="/store-calendar" className="ml-auto text-sm underline underline-offset-4">Store calendar</Link>

    </header>
    <div className="flex flex-wrap gap-2">
      {[7,30,90].map(n => <Button key={n} size="sm"
        variant={dates.start === shift(today,1-n) && dates.end === today ? "default" : "outline"}
        onClick={() => {
          const next = { start: shift(today,1-n), end: today };
          setDates(next); setDraft(next);
        }}>{n} days</Button>)}
      <Button size="sm" variant="outline" disabled={query.isFetching} onClick={() => query.refetch()}>Refresh</Button>
    </div>
    <form className="flex flex-wrap items-end gap-2" onSubmit={e => {
      e.preventDefault();
      if (range(draft.start,draft.end,today)) setDates(draft);
    }}>
      {(["start","end"] as const).map(k => <label key={k} className="flex flex-col gap-1 text-xs capitalize">
        {k}<input type="date" className="bg-background h-9 rounded-md border px-2"
          value={draft[k]} max={today} onChange={e => setDraft({...draft,[k]:e.target.value})}/>
      </label>)}
      <Button disabled={!range(draft.start,draft.end,today)}>Apply</Button>
    </form>
    {!range(draft.start,draft.end,today) && <p role="alert">Choose 1–366 days ending no later than today.</p>}
    <h2 className="font-medium">{dates.start} – {dates.end}</h2>
    <div role="group" aria-label="Statistics view" className="bg-muted flex w-fit max-w-full flex-wrap gap-1 rounded-lg p-1">
      {(["Overview", "Weekdays", "Products", "Discounts", "Weather", "Financial"] as const).map(label => (
        <Button key={label} size="sm" variant={view === label ? "secondary" : "ghost"}
          aria-pressed={view === label} onClick={() => setView(label)}
          className="aria-pressed:bg-background aria-pressed:shadow-sm">
          {label}
        </Button>
      ))}
    </div>
    {query.data && !query.isError && query.data.current.closedDates.length > 0 && (
      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer">{query.data.current.closedDates.length} closed days excluded · {query.data.current.days} operating days</summary>
        <p className="mt-2">{query.data.current.closedDates.join(", ")}</p>
      </details>
    )}
    {query.isPending ? <p>Loading statistics…</p> : query.isError ?
      <p role="alert">{query.error.message}</p> : view === "Weekdays" ?
      <WeekdayPanel key={dates.start + dates.end} period={query.data.current}/> : view === "Products" ?
      <ProductPanel key={dates.start + dates.end} period={query.data.current}/> :
      view === "Discounts" ? <DiscountPanel key={dates.start + dates.end} period={query.data.current}/> :
      view === "Weather" ? <WeatherPanel key={dates.start + dates.end} period={query.data.current}/> :
      view === "Financial" ? <FinancialPanel period={query.data.current}/> :
      <OverviewPanel {...query.data}/>}
  </div>;
}

