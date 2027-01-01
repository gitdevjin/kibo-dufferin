"use client";

import { useMemo, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  ChartColumnIncreasing,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { cn } from "@/lib/utils";
import type { DailyReport } from "@/types";

type ReportCategoryProfitProps = {
  report: DailyReport;
};

type SortField =
  | "estimatedRevenue"
  | "totalCost"
  | "leftoverCost"
  | "profitAfterWaste"
  | "profitMargin";

type SortDirection = "asc" | "desc";

const currencyFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number | null) {
  return value !== null ? currencyFormatter.format(value) : "—";
}

function formatPercentage(value: number | null) {
  return value !== null ? `${value.toFixed(1)}%` : "—";
}

function getProfitColor(value: number | null) {
  if (value === null || value === 0) {
    return "text-muted-foreground";
  }

  return value > 0
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-red-500 dark:text-red-400";
}

export default function ReportCategoryProfit({
  report,
}: ReportCategoryProfitProps) {
  const [sortField, setSortField] = useState<SortField>("profitAfterWaste");

  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const sortedCategories = useMemo(() => {
    return [...report.categories].sort((a, b) => {
      const valueA = a.summary[sortField];
      const valueB = b.summary[sortField];

      // Keep incomplete categories at the bottom
      if (valueA === null && valueB === null) return 0;
      if (valueA === null) return 1;
      if (valueB === null) return -1;

      return sortDirection === "asc" ? valueA - valueB : valueB - valueA;
    });
  }, [report.categories, sortField, sortDirection]);

  const maxProfit = Math.max(
    0,
    ...report.categories.map((category) =>
      Math.abs(category.summary.profitAfterWaste ?? 0),
    ),
  );

  const incompleteCategories = report.categories.filter(
    (category) => category.summary.profitAfterWaste === null,
  ).length;

  const renderSortHeader = (label: string, field: SortField) => (
    <TableHead
      className="text-right"
      aria-sort={
        sortField === field
          ? sortDirection === "asc"
            ? "ascending"
            : "descending"
          : undefined
      }
    >
      <button
        type="button"
        onClick={() => handleSort(field)}
        className="hover:text-foreground ml-auto flex cursor-pointer items-center gap-1 whitespace-nowrap transition-colors"
      >
        {label}

        {sortField !== field ? (
          <ArrowUpDown className="size-3.5 opacity-40" />
        ) : sortDirection === "asc" ? (
          <ArrowUp className="size-3.5" />
        ) : (
          <ArrowDown className="size-3.5" />
        )}
      </button>
    </TableHead>
  );

  return (
    <section className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <ChartColumnIncreasing className="size-5" />

            <h2 className="text-lg font-semibold tracking-tight md:text-xl">
              Category Profitability
            </h2>
          </div>

          <p className="text-muted-foreground mt-1 text-xs md:text-sm">
            Estimated profit after leftover waste
          </p>
        </div>

        <span className="text-muted-foreground text-xs md:text-sm">
          {report.categories.length} categories
        </span>
      </div>

      {/* Desktop table */}
      <div className="bg-card hidden overflow-hidden rounded-2xl border shadow-sm lg:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="h-12 pl-5">Category</TableHead>

              {renderSortHeader("Revenue", "estimatedRevenue")}

              {renderSortHeader("Purchasing Cost", "totalCost")}

              {renderSortHeader("Waste Cost", "leftoverCost")}

              {renderSortHeader("Profit", "profitAfterWaste")}

              {renderSortHeader("Margin", "profitMargin")}
            </TableRow>
          </TableHeader>

          <TableBody>
            {sortedCategories.map((category) => {
              const { summary } = category;

              const profit = summary.profitAfterWaste;

              const profitWidth =
                profit !== null && maxProfit > 0
                  ? (Math.abs(profit) / maxProfit) * 100
                  : 0;

              return (
                <TableRow key={category.category} className="hover:bg-muted/40">
                  {/* Category */}
                  <TableCell className="py-4 pl-5">
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold">
                        {category.category === "HotFood"
                          ? "Hot Food"
                          : category.category}
                      </span>

                      <span className="text-muted-foreground text-xs">
                        {summary.totalProducts} products
                      </span>
                    </div>
                  </TableCell>

                  {/* Revenue */}
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(summary.estimatedRevenue)}
                  </TableCell>

                  {/* Purchasing cost */}
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(summary.totalCost)}
                  </TableCell>

                  {/* Waste cost */}
                  <TableCell className="text-right text-orange-600 tabular-nums">
                    {formatCurrency(summary.leftoverCost)}
                  </TableCell>

                  {/* Profit */}
                  <TableCell className="min-w-36 text-right">
                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={cn(
                          "text-base font-bold tabular-nums",
                          getProfitColor(profit),
                        )}
                      >
                        {formatCurrency(profit)}
                      </span>

                      {profit !== null && (
                        <div className="bg-muted h-1.5 w-28 overflow-hidden rounded-full">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              profit >= 0 ? "bg-emerald-500" : "bg-red-500",
                            )}
                            style={{
                              width: `${profitWidth}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {/* Profit margin */}
                  <TableCell className="pr-5 text-right">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
                        summary.profitMargin === null
                          ? "bg-muted text-muted-foreground"
                          : summary.profitMargin >= 0
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                            : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",
                      )}
                    >
                      {formatPercentage(summary.profitMargin)}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}

            {/* Total row */}
            <TableRow className="bg-muted/50 hover:bg-muted/50 border-t-2 font-bold">
              <TableCell className="py-5 pl-5">Total</TableCell>

              <TableCell className="text-right tabular-nums">
                {formatCurrency(report.summary.estimatedRevenue)}
              </TableCell>

              <TableCell className="text-right tabular-nums">
                {formatCurrency(report.summary.totalCost)}
              </TableCell>

              <TableCell className="text-right text-orange-600 tabular-nums">
                {formatCurrency(report.summary.leftoverCost)}
              </TableCell>

              <TableCell
                className={cn(
                  "text-right text-base tabular-nums",
                  getProfitColor(report.summary.profitAfterWaste),
                )}
              >
                {formatCurrency(report.summary.profitAfterWaste)}
              </TableCell>

              <TableCell className="pr-5 text-right tabular-nums">
                {formatPercentage(report.summary.profitMargin)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {/* Mobile / tablet cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
        {sortedCategories.map((category) => {
          const { summary } = category;
          const profit = summary.profitAfterWaste;

          const profitWidth =
            profit !== null && maxProfit > 0
              ? (Math.abs(profit) / maxProfit) * 100
              : 0;

          return (
            <div
              key={category.category}
              className="bg-card flex flex-col gap-4 rounded-2xl border p-4 shadow-sm"
            >
              {/* Category header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {category.category === "HotFood"
                      ? "Hot Food"
                      : category.category}
                  </h3>

                  <p className="text-muted-foreground text-xs">
                    {summary.totalProducts} products
                  </p>
                </div>

                <div className="text-right">
                  <div
                    className={cn(
                      "flex items-center justify-end gap-1",
                      getProfitColor(profit),
                    )}
                  >
                    {profit !== null &&
                      (profit >= 0 ? (
                        <TrendingUp className="size-4" />
                      ) : (
                        <TrendingDown className="size-4" />
                      ))}

                    <span className="text-xl font-bold tabular-nums">
                      {formatCurrency(profit)}
                    </span>
                  </div>

                  <p className="text-muted-foreground text-xs">
                    {formatPercentage(summary.profitMargin)} margin
                  </p>
                </div>
              </div>

              {/* Profit comparison bar */}
              {profit !== null && (
                <div className="bg-muted h-2 overflow-hidden rounded-full">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      profit >= 0 ? "bg-emerald-500" : "bg-red-500",
                    )}
                    style={{
                      width: `${profitWidth}%`,
                    }}
                  />
                </div>
              )}

              {/* Financial details */}
              <div className="grid grid-cols-3 gap-2 border-t pt-3">
                <div>
                  <p className="text-muted-foreground text-xs">Revenue</p>

                  <p className="mt-1 text-sm font-semibold tabular-nums">
                    {formatCurrency(summary.estimatedRevenue)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground text-xs">Cost</p>

                  <p className="mt-1 text-sm font-semibold tabular-nums">
                    {formatCurrency(summary.totalCost)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground text-xs">Waste</p>

                  <p className="mt-1 text-sm font-semibold text-orange-600 tabular-nums">
                    {formatCurrency(summary.leftoverCost)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Incomplete data warning */}
      {incompleteCategories > 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Profit unavailable for {incompleteCategories} of{" "}
          {report.categories.length} categories due to incomplete financial
          data.
        </p>
      )}

      {/* Explanation */}
      <p className="text-muted-foreground text-xs leading-relaxed">
        Profit is calculated by subtracting total purchasing cost from estimated
        revenue. Waste cost is already included in purchasing cost. Bars compare
        absolute profit or loss across categories.
      </p>
    </section>
  );
}
