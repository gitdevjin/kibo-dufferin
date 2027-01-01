"use client";

import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Percent,
  Wallet,
  ShoppingBag,
  BadgePercent,
  Package,
  Trash2,
  Receipt,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { DailyReport } from "@/types";

type ReportFinancialSummaryProps = {
  report: DailyReport;
};

type FinancialRowProps = {
  label: string;
  value: number | null;
  icon: LucideIcon;
  valueClassName?: string;
};

const currencyFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number | null) {
  return value !== null ? currencyFormatter.format(value) : "—";
}

function FinancialRow({
  label,
  value,
  icon: Icon,
  valueClassName,
}: FinancialRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5">
      <div className="flex items-center gap-2.5">
        <Icon className="text-muted-foreground size-4 shrink-0" />

        <span className="text-muted-foreground text-sm">{label}</span>
      </div>

      <span
        className={cn(
          "shrink-0 text-sm font-semibold tabular-nums md:text-base",
          valueClassName,
          value === null && "text-muted-foreground",
        )}
      >
        {formatCurrency(value)}
      </span>
    </div>
  );
}

export default function ReportFinancialSummary({
  report,
}: ReportFinancialSummaryProps) {
  const { summary } = report;

  const {
    regularRevenue,
    discountedRevenue,
    estimatedRevenue,
    totalCost,
    costOfGoodsSold,
    leftoverCost,
    grossProfit,
    profitAfterWaste,
    discountImpact,
    profitMargin,
  } = summary;

  const products = report.categories.flatMap((category) => category.products);

  const financialCount = summary.financialProductCount;

  const missingPriceCount = products.filter(
    (product) =>
      !product.isNotDelivered &&
      !product.isUncounted &&
      (product.costPrice === null || product.sellingPrice === null),
  ).length;

  const isLoss = profitAfterWaste !== null && profitAfterWaste < 0;

  const isIncomplete = summary.isFinancialPartial;

  const regularRevenueRate =
    estimatedRevenue !== null && estimatedRevenue > 0 && regularRevenue !== null
      ? (regularRevenue / estimatedRevenue) * 100
      : null;

  const discountedRevenueRate =
    estimatedRevenue !== null &&
    estimatedRevenue > 0 &&
    discountedRevenue !== null
      ? (discountedRevenue / estimatedRevenue) * 100
      : null;

  return (
    <section className="flex flex-col gap-4">
      {/* Section header */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Financial Summary
        </h2>

        <span className="text-muted-foreground text-xs md:text-sm">CAD</span>
      </div>

      {/* Incomplete financial data warning */}
      {isIncomplete && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />

          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">Partial Financial Report</p>

            <p className="text-xs leading-relaxed md:text-sm">
              Financial totals include {financialCount} of{" "}
              {summary.totalProducts} products. Products with insufficient
              information have been excluded.
            </p>

            {summary.uncountedProducts > 0 && (
              <p className="text-xs">
                Uncounted products: {summary.uncountedProducts}
              </p>
            )}

            {summary.missingDiscountCounts > 0 && (
              <p className="text-xs">
                Missing discount counts: {summary.missingDiscountCounts}
              </p>
            )}

            {missingPriceCount > 0 && (
              <p className="text-xs">
                Missing historical prices: {missingPriceCount}
              </p>
            )}

            {summary.discrepancyProducts > 0 && (
              <p className="text-xs">
                Counting discrepancies: {summary.discrepancyProducts}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main financial cards */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
        {/* Estimated revenue */}
        <div className="col-span-2 flex flex-col justify-between gap-5 rounded-2xl bg-slate-900 p-5 text-white shadow-sm md:p-6 lg:col-span-1 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-300">
              Estimated Revenue
            </p>

            <div className="flex size-10 items-center justify-center rounded-xl bg-white/10">
              <DollarSign className="size-5" />
            </div>
          </div>

          <div>
            <p className="text-3xl font-bold tracking-tight tabular-nums md:text-4xl">
              {formatCurrency(estimatedRevenue)}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Regular and discounted sales
            </p>
          </div>
        </div>

        {/* Profit after waste */}
        <div
          className={cn(
            "flex flex-col justify-between gap-5 rounded-2xl border p-4 shadow-sm md:p-6",
            profitAfterWaste === null
              ? "bg-card"
              : isLoss
                ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30"
                : "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-muted-foreground text-xs font-medium md:text-sm">
              Profit After Waste
            </p>

            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl md:size-10",
                isLoss
                  ? "bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-300"
                  : "bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-300",
              )}
            >
              {isLoss ? (
                <TrendingDown className="size-5" />
              ) : (
                <TrendingUp className="size-5" />
              )}
            </div>
          </div>

          <div>
            <p
              className={cn(
                "text-xl font-bold tracking-tight tabular-nums sm:text-2xl md:text-3xl",
                profitAfterWaste === null
                  ? "text-muted-foreground"
                  : isLoss
                    ? "text-red-600 dark:text-red-400"
                    : "text-emerald-700 dark:text-emerald-400",
              )}
            >
              {formatCurrency(profitAfterWaste)}
            </p>

            <p className="text-muted-foreground mt-2 text-xs">
              Revenue minus purchasing cost
            </p>
          </div>
        </div>

        {/* Profit margin */}
        <div className="bg-card flex flex-col justify-between gap-5 rounded-2xl border p-4 shadow-sm md:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-muted-foreground text-xs font-medium md:text-sm">
              Profit Margin
            </p>

            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 md:size-10 dark:bg-violet-950 dark:text-violet-400">
              <Percent className="size-5" />
            </div>
          </div>

          <div>
            <p
              className={cn(
                "text-2xl font-bold tracking-tight tabular-nums md:text-3xl",
                profitMargin !== null && profitMargin < 0 && "text-red-600",
              )}
            >
              {profitMargin !== null ? `${profitMargin.toFixed(1)}%` : "—"}
            </p>

            <p className="text-muted-foreground mt-2 text-xs">
              After leftover waste
            </p>
          </div>
        </div>
      </div>

      {/* Financial breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Revenue breakdown */}
        <div className="bg-card rounded-2xl border p-5 shadow-sm md:p-6">
          <div className="mb-3 flex items-center gap-2">
            <Wallet className="size-5" />

            <h3 className="font-semibold">Revenue Breakdown</h3>
          </div>

          <div className="divide-y">
            <FinancialRow
              label="Regular Sales"
              value={regularRevenue}
              icon={ShoppingBag}
            />

            <FinancialRow
              label="Discounted Sales"
              value={discountedRevenue}
              icon={BadgePercent}
            />

            <FinancialRow
              label="Discount Impact"
              value={discountImpact}
              icon={Percent}
              valueClassName="text-orange-600 dark:text-orange-400"
            />
          </div>

          {/* Total revenue */}
          <div className="mt-2 flex items-center justify-between border-t pt-4">
            <span className="text-sm font-semibold">Total Revenue</span>

            <span className="text-lg font-bold tabular-nums">
              {formatCurrency(estimatedRevenue)}
            </span>
          </div>

          {/* Revenue distribution */}
          {regularRevenueRate !== null && discountedRevenueRate !== null && (
            <div className="mt-6 flex flex-col gap-3">
              <div className="flex h-3 overflow-hidden rounded-full">
                <div
                  className="bg-emerald-500 transition-all duration-500"
                  style={{
                    width: `${regularRevenueRate}%`,
                  }}
                />

                <div
                  className="bg-amber-400 transition-all duration-500"
                  style={{
                    width: `${discountedRevenueRate}%`,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-emerald-500" />

                  <span className="text-muted-foreground">Regular</span>

                  <span className="font-medium">
                    {regularRevenueRate.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-amber-400" />

                  <span className="text-muted-foreground">Discounted</span>

                  <span className="font-medium">
                    {discountedRevenueRate.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Cost breakdown */}
        <div className="bg-card rounded-2xl border p-5 shadow-sm md:p-6">
          <div className="mb-3 flex items-center gap-2">
            <Receipt className="size-5" />

            <h3 className="font-semibold">Cost Breakdown</h3>
          </div>

          <div className="divide-y">
            <FinancialRow
              label="Total Purchasing Cost"
              value={totalCost}
              icon={Package}
            />

            <FinancialRow
              label="Cost of Goods Sold"
              value={costOfGoodsSold}
              icon={ShoppingBag}
            />

            <FinancialRow
              label="Leftover Waste"
              value={leftoverCost}
              icon={Trash2}
              valueClassName="text-red-500 dark:text-red-400"
            />
          </div>

          <div className="mt-2 flex items-center justify-between border-t pt-4">
            <span className="text-sm font-semibold">Gross Profit</span>

            <span
              className={cn(
                "text-lg font-bold tabular-nums",
                grossProfit !== null && grossProfit < 0 && "text-red-600",
              )}
            >
              {formatCurrency(grossProfit)}
            </span>
          </div>

          {/* Waste cost percentage */}
          {totalCost !== null &&
            totalCost > 0 &&
            leftoverCost !== null &&
            leftoverCost <= totalCost &&
            summary.discrepancyProducts === 0 && (
              <div className="mt-6 flex flex-col gap-3">
                <div className="bg-muted h-3 overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full bg-red-400 transition-all duration-500"
                    style={{
                      width: `${(leftoverCost / totalCost) * 100}%`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-red-400" />

                    <span className="text-muted-foreground">
                      Waste cost rate
                    </span>
                  </div>

                  <span className="font-semibold">
                    {((leftoverCost / totalCost) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
        </div>
      </div>

      {/* Disclaimer */}
      <p className="text-muted-foreground text-xs leading-relaxed">
        Financial figures are estimates based on recorded quantities and
        historical product prices. Profit after waste assumes leftovers are
        discarded and excludes operating expenses.
      </p>
    </section>
  );
}
