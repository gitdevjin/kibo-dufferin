"use client";
import { CalendarDays } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import WeeklyCountTable from "@/components/parts/weekly-count-table";
import { useWeeklyCountsQuery } from "@/hooks/queries/use-weekly-counts-query";

function getToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)?.value)
    .join("-");
}

function addDays(date: string, amount: number) {
  const target = new Date(`${date}T00:00:00Z`);
  target.setUTCDate(target.getUTCDate() + amount);
  return target.toISOString().slice(0, 10);
}

function getMonday(date: string) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, day === 0 ? -6 : 1 - day);
}

const weekFormat = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export default function WeeklyPage() {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const today = getToday();
  const currentMonday = getMonday(today);
  const [startDate, setStartDate] = useState(currentMonday);
  const [showBeforeDiscount, setShowBeforeDiscount] = useState(true);
  const [showWeather, setShowWeather] = useState(true);
  const [showSubtotals, setShowSubtotals] = useState(true);
  const { data, isPending, isFetching, error, refetch } =
    useWeeklyCountsQuery(startDate);

  const products = data?.products ?? [];
  const categories = new Set(
    products.map((p) => p.category || "Uncategorized"),
  );
  const week = weekFormat.formatRange(
    new Date(startDate + "T00:00:00Z"),
    new Date(addDays(startDate, 6) + "T00:00:00Z"),
  );

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-1 overflow-hidden px-1 md:gap-2 md:px-2">
      <header className="flex shrink-0 flex-col gap-1 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h1 className="text-lg font-bold tracking-tight md:text-2xl">
            Weekly Counts
          </h1>
          {data && !error && (
            <span className="text-muted-foreground text-xs tabular-nums">
              {products.length} {products.length === 1 ? "product" : "products"}{" "}
              · {categories.size}{" "}
              {categories.size === 1 ? "category" : "categories"}
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous week"
            onClick={() => setStartDate((prev) => addDays(prev, -7))}
          >
            <ChevronLeft />
          </Button>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="min-w-0 flex-1 cursor-pointer gap-1 px-1 text-xs font-medium md:gap-2 md:px-3 md:text-sm"
              >
                <CalendarDays className="size-4 shrink-0" />
                <span className="truncate">{week}</span>
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0" align="center">
              <Calendar
                mode="single"
                weekStartsOn={1}
                captionLayout="dropdown"
                defaultMonth={new Date(`${startDate}T12:00:00`)}
                selected={new Date(`${startDate}T12:00:00`)}
                endMonth={new Date(`${today}T12:00:00`)}
                disabled={{
                  after: new Date(`${today}T23:59:59`),
                }}
                onSelect={(date) => {
                  if (!date) return;

                  const year = date.getFullYear();
                  const month = String(date.getMonth() + 1).padStart(2, "0");
                  const day = String(date.getDate()).padStart(2, "0");

                  setStartDate(getMonday(`${year}-${month}-${day}`));
                  setCalendarOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next week"
            disabled={startDate >= currentMonday}
            onClick={() => setStartDate((prev) => addDays(prev, 7))}
          >
            <ChevronRight />
          </Button>
          <Button
            variant="outline"
            className="px-2 text-xs"
            disabled={startDate === currentMonday}
            onClick={() => setStartDate(currentMonday)}
          >
            This Week
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Refresh weekly counts"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
          </Button>
        </div>
      </header>

      {isPending && (
        <div className="text-muted-foreground flex flex-1 items-center justify-center gap-2">
          <Loader2 className="size-5 animate-spin" /> Loading weekly counts...
        </div>
      )}
      {error && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-destructive text-sm">{error.message}</p>
          <Button variant="outline" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      )}
      {data && !error && (
        <WeeklyCountTable
          data={data}
          today={today}
          showBeforeDiscount={showBeforeDiscount}
          showWeather={showWeather}
          showSubtotals={showSubtotals}
          onToggleBeforeDiscount={() => setShowBeforeDiscount((v) => !v)}
          onToggleWeather={() => setShowWeather((v) => !v)}
          onToggleSubtotals={() => setShowSubtotals((v) => !v)}
        />
      )}
    </div>
  );
}
