"use client";

import { Fragment, useMemo, useState } from "react";
import {
  ChevronDown,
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

type Category = DailyReport["categories"][number];

function amount(value: unknown) {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function itemDetails(product: Category["products"][number], index: number) {
  const row = product as unknown as Record<string, unknown>;
  const nested = row.financials ?? row.financial ?? row.summary;
  const fields =
    nested && typeof nested === "object" ? { ...row, ...nested } : row;
  const name = String(
    row.name ??
      row.productName ??
      `Item ${row.productId ?? row.id ?? index + 1}`,
  );
  const revenue = amount(fields.estimatedRevenue);
  const cost = amount(fields.totalCost);
  const profit =
    "profitAfterWaste" in fields
      ? amount(fields.profitAfterWaste)
      : revenue !== null && cost !== null
        ? (Math.round(revenue * 100) - Math.round(cost * 100)) / 100
        : null;
  const status = product.isNotDelivered
    ? "Not delivered"
    : product.isUncounted
      ? "Not counted"
      : profit === null
        ? "Profit unavailable"
        : null;
  return { name, status, profit: status ? null : profit };
}

function ItemProfits({ category }: { category: Category }) {
  const items = category.products.map(itemDetails);
  return (
    <div className="min-w-0 whitespace-normal">
      <div className="text-muted-foreground flex justify-between gap-3 pb-1 text-xs font-medium">
        <span>Product</span>
        <span>Profit after waste</span>
      </div>
      <ul className="divide-y">
        {items.map(({ name, profit, status }, index) => (
          <li
            key={index}
            className="flex items-center justify-between gap-3 py-2 text-sm"
          >
            <div className="min-w-0 break-words">
              {name}
              {status && (
                <div className="text-muted-foreground text-xs">{status}</div>
              )}
            </div>
            <span
              className={cn(
                "shrink-0 font-semibold tabular-nums",
                getProfitColor(profit),
              )}
            >
              {formatCurrency(profit)}
            </span>
          </li>
        ))}
      </ul>
      {!items.length && (
        <p className="text-muted-foreground text-sm">No products recorded.</p>
      )}
    </div>
  );
}

export default function ReportCategoryProfit({
  report,
}: ReportCategoryProfitProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  function categoryButton(category: Category) {
    const key = category.category;
    const open = expanded.has(key);
    const count = category.products.length;
    return (
      <button
        type="button"
        aria-expanded={open}
        onClick={() =>
          setExpanded((previous) => {
            const next = new Set(previous);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
          })
        }
        className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md text-left hover:underline"
      >
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 transition-transform",
            !open && "-rotate-90",
          )}
        />
        <span className="min-w-0">
          <span className="block font-semibold">
            {key === "HotFood" ? "Hot Food" : key}
          </span>
          <span className="text-muted-foreground block text-xs">
            {count} {count === 1 ? "product" : "products"}
          </span>
        </span>
      </button>
    );
  }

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
            Select a category to see profit after waste for each product.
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
                <Fragment key={category.category}>
                  <TableRow className="hover:bg-muted/40">
                    <TableCell className="py-3 pl-5">
                      {categoryButton(category)}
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
                  {expanded.has(category.category) && (
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableCell colSpan={6} className="px-6 py-3">
                        <ItemProfits category={category} />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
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
                {categoryButton(category)}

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
              {expanded.has(category.category) && (
                <div className="border-t pt-3">
                  <ItemProfits category={category} />
                </div>
              )}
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
