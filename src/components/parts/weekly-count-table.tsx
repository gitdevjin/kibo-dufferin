"use client";
import { useStoreClosures } from "@/hooks/queries/use-store-closures";

import { Fragment, useMemo, useRef, useState, type PointerEvent } from "react";
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { WeeklyCounts, WeeklyProduct, WeeklyCount } from "@/types";

type WeeklyCountTableProps = {
  data: WeeklyCounts;
  showBeforeDiscount: boolean;
  showWeather: boolean;
  showSubtotals: boolean;
  onToggleBeforeDiscount: () => void;
  onToggleWeather: () => void;
  onToggleSubtotals: () => void;
  today: string;
};

type CountField = "receivedQty" | "beforeDiscountQty" | "leftoverQty";

type Column = {
  field: CountField;
  label: string;
  title: string;
  headerClass: string;
  cellClass: string;
};

const COLUMNS: Column[] = [
  {
    field: "receivedQty",
    label: "RCV",
    title: "Received",
    headerClass:
      "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    cellClass: "bg-blue-50/50 dark:bg-blue-950/20",
  },
  {
    field: "beforeDiscountQty",
    label: "BD",
    title: "Before Discount",
    headerClass:
      "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    cellClass: "bg-amber-50/50 dark:bg-amber-950/20",
  },
  {
    field: "leftoverQty",
    label: "LFT",
    title: "Leftover",
    headerClass: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    cellClass: "bg-red-50/50 dark:bg-red-950/20",
  },
];

function getWeekDates(startDate: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${startDate}T00:00:00Z`);

    date.setUTCDate(date.getUTCDate() + index);

    return date.toISOString().slice(0, 10);
  });
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export default function WeeklyCountTable({
  data,
  showBeforeDiscount,
  showWeather,
  showSubtotals,
  onToggleBeforeDiscount,
  onToggleWeather,
  onToggleSubtotals,
  today,
}: WeeklyCountTableProps) {
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    new Set(),
  );

  // The browser handles vertical scrolling and pinch zoom.
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    left: number;
    horizontal: boolean;
  } | null>(null);

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch") return;
    drag.current = event.isPrimary
      ? {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          left: event.currentTarget.scrollLeft,
          horizontal: false,
        }
      : null;
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy)) {
        drag.current = null;
        return;
      }
      start.horizontal = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.currentTarget.scrollLeft = start.left - dx;
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }

  // Generate Monday through Sunday
  const dates = useMemo(() => getWeekDates(data.startDate), [data.startDate]);

  // Visible columns
  const columns = COLUMNS.filter(
    (column) => showBeforeDiscount || column.field !== "beforeDiscountQty",
  );

  const columnsPerDay = columns.length;

  const totalColumns = 1 + dates.length * columnsPerDay;

  // Group products by category
  const groupedProducts = useMemo(() => {
    const groups = new Map<string, WeeklyProduct[]>();

    for (const product of data.products) {
      const category = product.category || "Uncategorized";

      if (!groups.has(category)) {
        groups.set(category, []);
      }

      groups.get(category)!.push(product);
    }

    return Array.from(groups.entries()).map(([category, products]) => ({
      category,
      products,
    }));
  }, [data.products]);

  // Create a lookup map for product counts
  const calendar = useStoreClosures(dates[0],dates[6]);
  const closed = new Map(calendar.data?.map(c => [c.date,c.reason] as const));
  const closedCell = (day:string) => (
    <td key={day} colSpan={columnsPerDay} title={closed.get(day)}
      className="bg-muted text-muted-foreground border-b border-r-2 text-center">—</td>
  );
  const countMap = useMemo(() => {
    const map = new Map<string, WeeklyCount>();

    for (const product of data.products) {
      for (const count of product.dailyCounts) {
        map.set(`${product.id}-${count.date}`, count);
      }
    }

    return map;
  }, [data.products]);

  // Create a weather lookup map
  const weatherMap = useMemo(() => {
    return new Map(data.weather.map((weather) => [weather.date, weather]));
  }, [data.weather]);

  // Expand / collapse category
  const toggleCategory = (category: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);

      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }

      return next;
    });
  };

  const allExpanded = groupedProducts.every(
    ({ category }) => !collapsedCategories.has(category),
  );
  const action = allExpanded ? "Collapse All" : "Expand All";
  const ActionIcon = allExpanded ? ChevronsDownUp : ChevronsUpDown;

  const expandAll = () => {
    setCollapsedCategories(new Set());
  };

  const collapseAll = () => {
    setCollapsedCategories(
      new Set(groupedProducts.map((group) => group.category)),
    );
  };

  // Calculate category subtotals and grand totals
  const calculateTotal = (
    products: WeeklyProduct[],
    date: string,
    field: CountField,
  ) => {
    if (date > today) {
      return {
        value: null,
        isPartial: false,
      };
    }

    let total = 0;
    let recorded = 0;
    let expected = 0;

    for (const product of products) {
      const count = countMap.get(`${product.id}-${date}`);

      // Ignore archived products without a record
      if (!product.isActive && !count) continue;

      expected++;

      const qty = count?.[field];

      if (qty !== null && qty !== undefined) {
        total += qty;
        recorded++;
        continue;
      }

      // No delivery means later quantities can be treated
      // as zero for totals when no conflicting count exists
      if (
        field !== "receivedQty" &&
        count?.receivedQty === 0 &&
        (count.beforeDiscountQty ?? 0) === 0 &&
        (count.leftoverQty ?? 0) === 0
      ) {
        recorded++;
      }
    }

    return {
      value: recorded > 0 ? total : null,
      isPartial: recorded > 0 && recorded < expected,
    };
  };

  // Render subtotal or grand total
  const renderTotalRow = (
    products: WeeklyProduct[],
    label: string,
    isGrandTotal = false,
  ) => (
    <tr
      className={cn(
        "font-semibold",
        isGrandTotal ? "bg-slate-200 dark:bg-slate-800" : "bg-muted",
      )}
    >
      <th
        scope="row"
        className={cn(
          "sticky left-0 z-10 border-r-2 border-b px-3 py-2 md:py-3 text-left text-sm whitespace-nowrap",
          isGrandTotal
            ? "bg-slate-200 font-bold dark:bg-slate-800"
            : "bg-muted",
        )}
      >
        {label}
      </th>

      {dates.map((date) => closed.has(date) ? closedCell(date) : (
        <Fragment key={date}>
          {columns.map((column, index) => {
            const { value, isPartial } = calculateTotal(
              products,
              date,
              column.field,
            );

            return (
              <td
                key={column.field}
                title={
                  isPartial
                    ? "Partial total: some counts are missing"
                    : undefined
                }
                className={cn(
                  "border-r border-b px-1 py-2 md:py-3 text-center text-sm tabular-nums",
                  index === columns.length - 1 && "border-r-2",
                  isGrandTotal && "font-bold",
                  column.field === "receivedQty" &&
                    "text-blue-700 dark:text-blue-400",
                  column.field === "beforeDiscountQty" &&
                    "text-amber-700 dark:text-amber-400",
                  column.field === "leftoverQty" &&
                    "text-red-600 dark:text-red-400",
                )}
              >
                {value ?? ""}

                {isPartial && <sup className="ml-0.5 text-amber-500">*</sup>}
              </td>
            );
          })}
        </Fragment>
      ))}
    </tr>
  );

  if (calendar.isError) return <button onClick={()=>calendar.refetch()}>Calendar unavailable · Retry</button>;
  if (calendar.isPending) return <p>Checking store calendar…</p>;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
      <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-5">
        {[
          { label: "BD", title: "Before Discount", active: showBeforeDiscount, toggle: onToggleBeforeDiscount },
          { label: "Temp", title: "Temperature", active: showWeather, toggle: onToggleWeather },
          { label: "Subtotals", title: "Subtotals", active: showSubtotals, toggle: onToggleSubtotals },
        ].map(({ label, title, active, toggle }) => (
          <Label key={label} className="flex min-h-9 cursor-pointer items-center gap-1 text-xs sm:gap-2 sm:text-sm">
            <Switch
              checked={active}
              onCheckedChange={toggle}
              aria-label={title}
              className="cursor-pointer"
            />
            <span className="sm:hidden">{label}</span>
            <span className="hidden sm:inline">{title}</span>
          </Label>
        ))}
        <button
          type="button"
          onClick={allExpanded ? collapseAll : expandAll}
          disabled={!groupedProducts.length}
          title={action}
          aria-label={action}
          className="hover:bg-muted ml-auto flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1 rounded-md border px-2 text-xs disabled:opacity-50"
        >
          <ActionIcon className="size-4" />
          <span className="hidden sm:inline">{action}</span>
        </button>
      </div>

      {/* Table container */}
      <div
        className="relative min-h-0 min-w-0 flex-1 overflow-auto rounded-xl border [touch-action:pan-y_pinch-zoom] [@media(pointer:coarse)]:overscroll-none"
        onPointerDown={startSwipe}
        onPointerMove={moveSwipe}
        onPointerUp={endSwipe}
        onPointerCancel={endSwipe}
      >
        <table className="w-full border-separate border-spacing-0 text-sm">
          {/* Column widths */}
          <colgroup>
            <col className="w-28 md:w-42" />

            {dates.map((date) => (
              <Fragment key={date}>
                {columns.map((column) => (
                  <col key={column.field} className="w-11 md:w-12" />
                ))}
              </Fragment>
            ))}
          </colgroup>

          {/* Sticky header */}
          <thead className="sticky top-0 z-30">
            {/* Date row */}
            <tr>
              <th
                rowSpan={2}
                className="bg-muted sticky left-0 z-40 min-w-36 border-r-2 border-b-2 px-3 py-2 md:py-3 text-left font-semibold md:min-w-52"
              >
                Product
              </th>

              {dates.map((date) => {
                if (closed.has(date)) return (
                  <th key={date} colSpan={columnsPerDay} rowSpan={2} scope="colgroup"
                    title={closed.get(date)} className="bg-muted text-muted-foreground border-b-2 border-r-2 px-1 text-xs">
                    {formatDate(date)}<br/>Closed
                    <span className="mx-auto block max-w-24 truncate font-normal">{closed.get(date)}</span>
                  </th>
                );
                const weather = weatherMap.get(date);

                const isToday = date === today;

                const isFuture = date > today;

                const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();

                const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                return (
                  <th
                    key={date}
                    colSpan={columnsPerDay}
                    scope="colgroup"
                    className={cn(
                      "border-r-2 border-b px-2 py-1.5 md:py-2.5 text-center whitespace-nowrap",
                      "bg-muted",
                      isWeekend && "bg-slate-200 dark:bg-slate-800",
                      isToday &&
                        "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
                      isFuture && "text-muted-foreground",
                    )}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold md:text-sm">
                        {formatDate(date)}
                      </span>

                      {showWeather && (
                        <span className="text-muted-foreground text-xs font-normal">
                          {weather?.temperatureMean != null
                            ? `${weather.temperatureMean}°C`
                            : "—"}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>

            {/* RCV / BD / LFT row */}
            <tr>
              {dates.map((date) => closed.has(date) ? null : (
                <Fragment key={date}>
                  {columns.map((column, index) => (
                    <th
                      key={column.field}
                      scope="col"
                      title={column.title}
                      className={cn(
                        "min-w-11 border-r border-b-2 px-1 py-2 text-center text-xs font-semibold md:min-w-12",
                        column.headerClass,
                        index === columns.length - 1 && "border-r-2",
                      )}
                    >
                      {column.label}
                    </th>
                  ))}
                </Fragment>
              ))}
            </tr>
          </thead>

          {/* Product rows */}
          <tbody>
            {groupedProducts.map((group) => {
              const isCollapsed = collapsedCategories.has(group.category);

              const categoryName =
                group.category === "HotFood" ? "Hot Food" : group.category;

              return (
                <Fragment key={group.category}>
                  {/* Category header */}
                  <tr>
                    <td
                      colSpan={totalColumns}
                      className="bg-slate-100 border-b p-0 dark:bg-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => toggleCategory(group.category)}
                        aria-expanded={!isCollapsed}
                        className="sticky left-0 flex cursor-pointer items-center gap-2 px-3 py-2 md:py-3 text-left"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}

                        <span className="text-sm font-semibold">
                          {categoryName}
                        </span>

                        <span className="bg-background text-muted-foreground rounded-full px-2 py-0.5 text-xs">
                          {group.products.length}
                        </span>
                      </button>
                    </td>
                  </tr>

                  {/* Individual products */}
                  {!isCollapsed &&
                    group.products.map((product) => (
                      <tr key={product.id} className="group hover:bg-muted/60">
                        {/* Sticky product name */}
                        <th
                          scope="row"
                          className="bg-background group-hover:bg-muted sticky left-0 z-10 border-r-2 border-b px-3 py-1.5 md:py-2.5 text-left font-medium"
                        >
                          <div className="flex flex-col gap-0.5">
                            <span
                              title={product.name}
                              className="max-w-32 truncate text-xs md:max-w-48 md:text-sm"
                            >
                              {product.name}
                            </span>

                            {!product.isActive && (
                              <span className="text-muted-foreground text-[10px]">
                                Archived
                              </span>
                            )}
                          </div>
                        </th>

                        {/* Daily quantities */}
                        {dates.map((date) => {
                          if (closed.has(date)) return closedCell(date);
                          const count = countMap.get(`${product.id}-${date}`);

                          const isFuture = date > today;

                          return (
                            <Fragment key={date}>
                              {columns.map((column, index) => {
                                const qty = count?.[column.field];

                                return (
                                  <td
                                    key={column.field}
                                    className={cn(
                                      "border-r border-b px-1 py-1.5 md:py-2.5 text-center text-sm tabular-nums",
                                      column.cellClass,

                                      index === columns.length - 1 &&
                                        "border-r-2",

                                      isFuture && "bg-muted/40",

                                      qty === 0 && "text-muted-foreground",

                                      column.field === "leftoverQty" &&
                                        qty != null &&
                                        qty > 0 &&
                                        "font-medium text-red-600 dark:text-red-400",

                                      column.field === "leftoverQty" &&
                                        qty === 0 &&
                                        (count?.receivedQty ?? 0) > 0 &&
                                        "font-medium text-emerald-600 dark:text-emerald-400",
                                    )}
                                  >
                                    {isFuture ? "" : (qty ?? "")}
                                  </td>
                                );
                              })}
                            </Fragment>
                          );
                        })}
                      </tr>
                    ))}

                  {/* Category subtotal */}
                  {showSubtotals && renderTotalRow(
                    group.products,
                    isCollapsed ? `${categoryName} Total` : "Subtotal",
                  )}
                </Fragment>
              );
            })}

            {/* Grand total */}
            {data.products.length > 0 &&
              renderTotalRow(data.products, "Grand Total", true)}

            {/* Empty state */}
            {data.products.length === 0 && (
              <tr>
                <td
                  colSpan={totalColumns}
                  className="text-muted-foreground py-16 text-center"
                >
                  No products available.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Table legend */}
        <div className="text-muted-foreground sticky left-0 flex flex-wrap items-center gap-x-3 gap-y-1 p-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-blue-400" />
            RCV — Received
          </div>

          {showBeforeDiscount && (
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-amber-400" />
              BD — Before Discount
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-red-400" />
            LFT — Leftover
          </div>

          <span>Blank = Not recorded</span>

          <span>
            <span className="font-bold text-amber-500">*</span> Partial total
          </span>
        </div>
      </div>
    </div>
  );
}
