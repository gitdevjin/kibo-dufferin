"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Lock,
  LockKeyhole,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ChartNoAxesCombined,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import VerifyManagerDialog from "@/components/parts/verify-manager-dialog";
import { useDailyReportQuery } from "@/hooks/queries/use-daily-report-query";
import { QUERY_KEYS } from "@/lib/const";

import ReportOverview from "@/components/report/report-overview";
import ReportFinancialSummary from "@/components/report/report-financial-summary";
import ReportSalesChart from "@/components/report/report-sales-chart";
import ReportCategoryChart from "@/components/report/report-category-chart";
import ReportCategoryProfit from "@/components/report/report-category-profit";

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
  const queryClient = useQueryClient();

  const [date, setDate] = useState(getToday);

  const [managerPassword, setManagerPassword] = useState("");

  const [isVerifyOpen, setIsVerifyOpen] = useState(false);

  const today = getToday();

  const isUnlocked = !!managerPassword;

  const {
    data: report,
    isPending,
    isFetching,
    error,
    refetch,
  } = useDailyReportQuery({
    date,
    managerPassword,
  });

  // Unlock report
  const handleUnlock = (password: string) => {
    setManagerPassword(password);
    setIsVerifyOpen(false);
  };

  // Lock report and remove cached financial information
  const handleLock = async () => {
    setManagerPassword("");

    await queryClient.cancelQueries({
      queryKey: QUERY_KEYS.report.all,
    });

    queryClient.removeQueries({
      queryKey: QUERY_KEYS.report.all,
    });
  };

  // Date navigation
  const handleDateChange = (nextDate: string) => {
    if (!nextDate || nextDate > today) return;

    setDate(nextDate);
  };

  // Locked screen
  if (!isUnlocked) {
    return (
      <div className="flex min-h-[calc(100dvh-6rem)] items-center justify-center p-4">
        <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl border p-8 text-center shadow-sm">
          <div className="bg-muted flex size-20 items-center justify-center rounded-full">
            <LockKeyhole className="text-muted-foreground size-9" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Daily Report</h1>

            <p className="text-muted-foreground text-sm leading-relaxed">
              This report contains sales and financial information. Manager
              verification is required to continue.
            </p>
          </div>

          <Button
            onClick={() => setIsVerifyOpen(true)}
            className="h-11 w-full cursor-pointer"
          >
            <Lock className="size-4" />
            Unlock Report
          </Button>

          <VerifyManagerDialog
            open={isVerifyOpen}
            onOpenChange={setIsVerifyOpen}
            onSuccess={handleUnlock}
          />
        </div>
      </div>
    );
  }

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
            onClick={() => refetch()}
            className="cursor-pointer"
            aria-label="Refresh report"
          >
            <RefreshCw
              className={`size-4 ${isFetching ? "animate-spin" : ""}`}
            />
          </Button>

          {/* Lock */}
          <Button
            variant="outline"
            onClick={handleLock}
            className="cursor-pointer"
          >
            <Lock className="size-4" />
            Lock
          </Button>
        </div>
      </div>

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

          <Button variant="outline" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      )}

      {/* Report content */}
      {report && !error && (
        <div className="flex flex-col gap-6">
          {/* Weather */}
          {report.weather && (
            <div className="bg-muted/40 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border px-5 py-4 text-sm">
              <span className="font-semibold">Toronto</span>

              <span>
                Average:{" "}
                {report.weather.temperatureMean !== null
                  ? `${report.weather.temperatureMean}°C`
                  : "—"}
              </span>

              <span>
                High:{" "}
                {report.weather.temperatureMax !== null
                  ? `${report.weather.temperatureMax}°C`
                  : "—"}
              </span>

              <span>
                Low:{" "}
                {report.weather.temperatureMin !== null
                  ? `${report.weather.temperatureMin}°C`
                  : "—"}
              </span>

              <span>
                Precipitation:{" "}
                {report.weather.precipitation !== null
                  ? `${report.weather.precipitation} mm`
                  : "—"}
              </span>

              <span>
                Snowfall:{" "}
                {report.weather.snowfall !== null
                  ? `${report.weather.snowfall} cm`
                  : "—"}
              </span>
            </div>
          )}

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
    </div>
  );
}
