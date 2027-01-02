"use client";
import { useStoreClosures } from "@/hooks/queries/use-store-closures";
import StoreDayStatus from "@/components/parts/store-day-status";


import { usePermissions } from "@/hooks/use-permissions";
import { useState } from "react";
import {
  CloudSun,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ChartNoAxesCombined,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDailyReportQuery } from "@/hooks/queries/use-daily-report-query";

import ReportOverview from "@/components/report/report-overview";
import ReportFinancialSummary from "@/components/report/report-financial-summary";
import ReportSalesChart from "@/components/report/report-sales-chart";
import ReportCategoryChart from "@/components/report/report-category-chart";
import ReportCategoryProfit from "@/components/report/report-category-profit";

const weatherFields = [
  ["temperatureMean", "Average", "°C"],
  ["temperatureMax", "High", "°C"],
  ["temperatureMin", "Low", "°C"],
  ["precipitation", "Precipitation", " mm"],
  ["snowfall", "Snowfall", " cm"],
] as const;

function formatWeather(value: unknown, unit: string) {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n)
    ? n.toFixed(1) + unit
    : "—";
}

function getToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function changeDate(date: string, amount: number) {
  const target = new Date(`${date}T00:00:00Z`);

  target.setUTCDate(target.getUTCDate() + amount);

  return target.toISOString().slice(0, 10);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export default function ReportPage() {
  const {user, canViewReports, isPending, error} = usePermissions();
  if (isPending) return <p>Loading session…</p>;
  if (error || !user || !canViewReports) return <p role="alert">Manager access required.</p>;
  return <ReportContent key={user.id} userId={user.id} />;
}

function ReportContent({userId}: {userId:number}) {

  const [date, setDate] = useState(getToday);



  const today = getToday();

  const calendar = useStoreClosures(date);
  const blocked = !calendar.isSuccess || calendar.data.length > 0;

  const {
    data: report,
    isPending,
    isFetching,
    error,
    refetch,
  } = useDailyReportQuery({
    date,
    userId,
    enabled: !blocked,
  });

  const weatherRows = weatherFields.map(([key, label, unit]) => ({
    label,
    value: formatWeather(report?.weather?.[key], unit),
  }));

  // Date navigation
  const handleDateChange = (nextDate: string) => {
    if (!nextDate || nextDate > today) return;

    setDate(nextDate);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 p-3 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ChartNoAxesCombined className="size-7" />

            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              Daily Report
            </h1>
          </div>

          <p className="text-muted-foreground mt-1 text-sm">
            {formatDate(date)}
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Previous day */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => handleDateChange(changeDate(date, -1))}
            className="shrink-0 cursor-pointer"
            aria-label="Previous day"
          >
            <ChevronLeft className="size-4" />
          </Button>

          {/* Date picker */}
          <Input
            type="date"
            value={date}
            max={today}
            onChange={(e) => handleDateChange(e.target.value)}
            className="min-w-0 flex-1 sm:w-44 sm:flex-none"
          />

          {/* Next day */}
          <Button
            variant="outline"
            size="icon"
            disabled={date >= today}
            onClick={() => handleDateChange(changeDate(date, 1))}
            className="shrink-0 cursor-pointer"
            aria-label="Next day"
          >
            <ChevronRight className="size-4" />
          </Button>

          {/* Today */}
          <Button
            variant="outline"
            disabled={date === today}
            onClick={() => handleDateChange(today)}
            className="cursor-pointer"
          >
            Today
          </Button>

          {/* Refresh */}
          <Button
            variant="outline"
            size="icon"
            disabled={isFetching}
            onClick={() => { void calendar.refetch(); if (!blocked) void refetch(); }}
            className="cursor-pointer"
            aria-label="Refresh report"
          >
            <RefreshCw
              className={`size-4 ${isFetching ? "animate-spin" : ""}`}
            />
          </Button>

        </div>
      </div>

      {blocked ? <StoreDayStatus calendar={calendar}/> : <>
      {/* Loading */}
      {isPending && (
        <div className="text-muted-foreground flex h-64 items-center justify-center gap-2">
          <Loader2 className="size-5 animate-spin" />
          Generating report...
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex flex-col items-center gap-4 rounded-xl border py-12">
          <p className="text-destructive text-sm">{error.message}</p>

          <Button variant="outline" onClick={() => { void calendar.refetch(); if (!blocked) void refetch(); }}>
            Try Again
          </Button>
        </div>
      )}

      {/* Report content */}
      {report && !error && (
        <div className="flex flex-col gap-6">
          {/* Weather */}
          <section
            aria-label="Toronto weather"
            className="bg-card flex flex-col gap-3 rounded-2xl border p-4 shadow-sm lg:flex-row lg:items-center lg:gap-8"
          >
            <h2 className="flex shrink-0 items-center gap-2 font-semibold">
              <CloudSun aria-hidden className="size-5 text-sky-600 dark:text-sky-400" />
              Toronto weather
            </h2>
            {weatherRows.some(({ value }) => value !== "—") ? (
              <dl className="grid min-w-0 flex-1 grid-cols-6 gap-y-3 sm:grid-cols-5">
                {weatherRows.map(({ label, value }, index) => (
                  <div
                    key={label}
                    className={index < 3 ? "col-span-2 sm:col-span-1" : "col-span-3 sm:col-span-1"}
                  >
                    <dt className="text-muted-foreground text-xs">{label}</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-muted-foreground text-sm">
                No weather data recorded for this date.
              </p>
            )}
          </section>

          {/* Historical coverage notice */}
          {report.coverage === "recorded-only" && (
            <p className="text-muted-foreground text-xs">
              Historical reports include products with recorded counts only.
            </p>
          )}

          {/* Empty state */}
          {report.summary.totalProducts === 0 ? (
            <div className="text-muted-foreground rounded-xl border border-dashed py-20 text-center">
              No counting records found for this date.
            </div>
          ) : (
            <>
              {/* Overview */}
              <ReportOverview report={report} />

              {/* Financial Summary */}
              <ReportFinancialSummary report={report} />

              {/* Category Profitability */}
              <ReportCategoryProfit report={report} />

              {/* Sales Analysis */}
              <section className="flex flex-col gap-4">
                <h2 className="text-lg font-semibold tracking-tight md:text-xl">
                  Sales Analysis
                </h2>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <ReportSalesChart report={report} />
                  <ReportCategoryChart report={report} />
                </div>
              </section>
              {/* Temporary debug section */}
              <details className="rounded-xl border p-4">
                <summary className="cursor-pointer text-sm font-medium">
                  Report Data (Development)
                </summary>

                <pre className="bg-muted mt-4 max-h-96 overflow-auto rounded-lg p-4 text-xs">
                  {JSON.stringify(report, null, 2)}
                </pre>
              </details>
            </>
          )}
        </div>
      )}
      </>}
    </div>
  );
}