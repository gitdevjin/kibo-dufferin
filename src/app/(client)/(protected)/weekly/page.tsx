"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  RefreshCw,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

import WeeklyCountTable from "@/components/parts/weekly-count-table";
import { useWeeklyCountsQuery } from "@/hooks/queries/use-weekly-counts-query";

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

function getMonday(date: string) {
  const target = new Date(`${date}T00:00:00Z`);

  const day = target.getUTCDay();

  const difference = day === 0 ? -6 : 1 - day;

  target.setUTCDate(target.getUTCDate() + difference);

  return target.toISOString().slice(0, 10);
}

function addDays(date: string, amount: number) {
  const target = new Date(`${date}T00:00:00Z`);

  target.setUTCDate(target.getUTCDate() + amount);

  return target.toISOString().slice(0, 10);
}

function formatWeekDate(date: string) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export default function WeeklyPage() {
  const today = getToday();

  const currentMonday = getMonday(today);

  const [startDate, setStartDate] = useState(() => getMonday(getToday()));

  const [showBeforeDiscount, setShowBeforeDiscount] = useState(true);

  const [showWeather, setShowWeather] = useState(true);

  const endDate = addDays(startDate, 6);

  const isCurrentWeek = startDate === currentMonday;

  const { data, isPending, isFetching, error, refetch } =
    useWeeklyCountsQuery(startDate);

  const handlePreviousWeek = () => {
    setStartDate((prev) => addDays(prev, -7));
  };

  const handleNextWeek = () => {
    if (isCurrentWeek) return;

    setStartDate((prev) => addDays(prev, 7));
  };

  const handleCurrentWeek = () => {
    setStartDate(currentMonday);
  };

  return (
    <div className="flex h-[calc(100dvh-5rem)] w-full min-w-0 flex-col gap-4 p-3 md:gap-5 md:p-5">
      {/* Page header */}
      <div className="flex shrink-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="size-6 md:size-7" />

            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              Weekly Counts
            </h1>
          </div>

          <p className="text-muted-foreground mt-1 text-sm">
            Review daily deliveries and leftovers.
          </p>
        </div>

        {/* Week navigation */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handlePreviousWeek}
            className="shrink-0 cursor-pointer"
            aria-label="Previous week"
          >
            <ChevronLeft className="size-4" />
          </Button>

          <div className="bg-muted/50 flex h-9 min-w-0 flex-1 items-center justify-center rounded-md border px-3">
            <span className="text-center text-xs font-medium whitespace-nowrap md:text-sm">
              {formatWeekDate(startDate)}
              {" – "}
              {formatWeekDate(endDate)}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleNextWeek}
            disabled={isCurrentWeek}
            className="shrink-0 cursor-pointer"
            aria-label="Next week"
          >
            <ChevronRight className="size-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleCurrentWeek}
            disabled={isCurrentWeek}
            className="cursor-pointer"
          >
            This Week
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={isFetching}
            onClick={() => refetch()}
            className="cursor-pointer"
            aria-label="Refresh weekly counts"
          >
            <RefreshCw
              className={`size-4 ${isFetching ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </div>

      {/* Display options */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <Switch
            id="show-before-discount"
            checked={showBeforeDiscount}
            onCheckedChange={setShowBeforeDiscount}
            className="cursor-pointer"
          />

          <Label
            htmlFor="show-before-discount"
            className="cursor-pointer text-sm"
          >
            Before Discount
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id="show-weather"
            checked={showWeather}
            onCheckedChange={setShowWeather}
            className="cursor-pointer"
          />

          <Label htmlFor="show-weather" className="cursor-pointer text-sm">
            Temperature
          </Label>
        </div>
      </div>

      {/* Loading */}
      {isPending && (
        <div className="text-muted-foreground flex flex-1 items-center justify-center gap-2">
          <Loader2 className="size-5 animate-spin" />
          Loading weekly counts...
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-destructive text-sm">{error.message}</p>

          <Button variant="outline" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      )}

      {/* Weekly count table */}
      {data && !error && (
        <WeeklyCountTable
          data={data}
          today={today}
          showBeforeDiscount={showBeforeDiscount}
          showWeather={showWeather}
        />
      )}
    </div>
  );
}
