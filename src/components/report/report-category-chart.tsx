"use client";

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { ChartNoAxesColumn } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DailyReport } from "@/types";

type ReportCategoryChartProps = {
  report: DailyReport;
};

type ChartMode = "quantity" | "percentage";

const COLORS = {
  regular: "#10b981",
  discounted: "#f59e0b",
  leftover: "#ef4444",
};

const LEGEND_ITEMS = [
  {
    label: "Regular",
    color: COLORS.regular,
  },
  {
    label: "Discounted",
    color: COLORS.discounted,
  },
  {
    label: "Leftover",
    color: COLORS.leftover,
  },
];

export default function ReportCategoryChart({
  report,
}: ReportCategoryChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>("quantity");

  const categoryData = useMemo(() => {
    return report.categories.map((category) => {
      // Only include products with complete, valid counts
      const validProducts = category.products.filter(
        (product) =>
          product.receivedQty !== null &&
          product.beforeDiscountQty !== null &&
          product.leftoverQty !== null &&
          !product.hasDiscrepancy,
      );

      const received = validProducts.reduce(
        (sum, product) => sum + (product.receivedQty ?? 0),
        0,
      );

      const regularSold = validProducts.reduce(
        (sum, product) => sum + (product.regularSold ?? 0),
        0,
      );

      const discountedSold = validProducts.reduce(
        (sum, product) => sum + (product.discountedSold ?? 0),
        0,
      );

      const leftover = validProducts.reduce(
        (sum, product) => sum + (product.leftoverQty ?? 0),
        0,
      );

      const getPercentage = (value: number) =>
        received > 0 ? (value / received) * 100 : 0;

      return {
        category:
          category.category === "HotFood" ? "Hot Food" : category.category,

        received,
        regularSold,
        discountedSold,
        leftover,

        regularRate: getPercentage(regularSold),
        discountedRate: getPercentage(discountedSold),
        leftoverRate: getPercentage(leftover),

        sellThroughRate: getPercentage(regularSold + discountedSold),

        validProducts: validProducts.length,
        totalProducts: category.products.length,
      };
    });
  }, [report.categories]);

  // Exclude categories with no received quantities
  const chartData = categoryData.filter((category) => category.received > 0);

  const validProductCount = categoryData.reduce(
    (sum, category) => sum + category.validProducts,
    0,
  );

  const totalProductCount = categoryData.reduce(
    (sum, category) => sum + category.totalProducts,
    0,
  );

  const isPartial = validProductCount < totalProductCount;

  const isPercentage = chartMode === "percentage";

  const chartHeight = Math.max(280, chartData.length * 55);

  return (
    <div className="bg-card flex h-full min-w-0 flex-col rounded-2xl border p-5 shadow-sm md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ChartNoAxesColumn className="size-5" />

            <h3 className="text-base font-semibold md:text-lg">
              Category Performance
            </h3>
          </div>

          <p className="text-muted-foreground mt-1 text-xs md:text-sm">
            Sales and leftovers by category
          </p>
        </div>

        {isPartial && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-400">
            Partial
          </span>
        )}
      </div>

      {/* Chart mode toggle */}
      <div className="bg-muted mt-5 inline-flex w-fit rounded-lg p-1">
        <button
          type="button"
          onClick={() => setChartMode("quantity")}
          aria-pressed={!isPercentage}
          className={cn(
            "cursor-pointer rounded-md px-4 py-1.5 text-xs font-medium transition-all",
            !isPercentage
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Quantity
        </button>

        <button
          type="button"
          onClick={() => setChartMode("percentage")}
          aria-pressed={isPercentage}
          className={cn(
            "cursor-pointer rounded-md px-4 py-1.5 text-xs font-medium transition-all",
            isPercentage
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Percentage
        </button>
      </div>

      {chartData.length > 0 ? (
        <>
          {/* Horizontal stacked bar chart */}
          <div className="mt-5 min-w-0 flex-1">
            <div className="w-full min-w-0" style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{
                    top: 5,
                    right: 12,
                    bottom: 5,
                    left: 0,
                  }}
                  barCategoryGap="30%"
                >
                  <CartesianGrid
                    horizontal={false}
                    strokeDasharray="3 3"
                    stroke="var(--border)"
                  />

                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    domain={isPercentage ? [0, 100] : [0, "auto"]}
                    ticks={isPercentage ? [0, 25, 50, 75, 100] : undefined}
                    tick={{
                      fontSize: 11,
                      fill: "var(--muted-foreground)",
                    }}
                    tickFormatter={(value) =>
                      isPercentage ? `${value}%` : `${value}`
                    }
                  />

                  <YAxis
                    type="category"
                    dataKey="category"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    width={95}
                    tick={{
                      fontSize: 12,
                      fill: "var(--foreground)",
                    }}
                  />

                  <Tooltip
                    cursor={{
                      fill: "var(--muted)",
                      opacity: 0.5,
                    }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) {
                        return null;
                      }

                      const data = payload[0]
                        .payload as (typeof chartData)[number];

                      return (
                        <div className="bg-popover text-popover-foreground min-w-52 rounded-xl border p-4 shadow-lg">
                          <div className="mb-3">
                            <p className="font-semibold">{data.category}</p>

                            <p className="text-muted-foreground mt-1 text-xs">
                              Received: {data.received}
                            </p>
                          </div>

                          <div className="flex flex-col gap-2 text-xs">
                            {/* Regular */}
                            <div className="flex items-center justify-between gap-5">
                              <div className="flex items-center gap-2">
                                <span
                                  className="size-2.5 rounded-full"
                                  style={{
                                    backgroundColor: COLORS.regular,
                                  }}
                                />

                                <span>Regular</span>
                              </div>

                              <span className="font-medium tabular-nums">
                                {data.regularSold} (
                                {data.regularRate.toFixed(1)}%)
                              </span>
                            </div>

                            {/* Discounted */}
                            <div className="flex items-center justify-between gap-5">
                              <div className="flex items-center gap-2">
                                <span
                                  className="size-2.5 rounded-full"
                                  style={{
                                    backgroundColor: COLORS.discounted,
                                  }}
                                />

                                <span>Discounted</span>
                              </div>

                              <span className="font-medium tabular-nums">
                                {data.discountedSold} (
                                {data.discountedRate.toFixed(1)}%)
                              </span>
                            </div>

                            {/* Leftover */}
                            <div className="flex items-center justify-between gap-5">
                              <div className="flex items-center gap-2">
                                <span
                                  className="size-2.5 rounded-full"
                                  style={{
                                    backgroundColor: COLORS.leftover,
                                  }}
                                />

                                <span>Leftover</span>
                              </div>

                              <span className="font-medium tabular-nums">
                                {data.leftover} ({data.leftoverRate.toFixed(1)}
                                %)
                              </span>
                            </div>
                          </div>

                          {/* Sell-through */}
                          <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs">
                            <span>Sell-through</span>

                            <span className="font-semibold text-emerald-600">
                              {data.sellThroughRate.toFixed(1)}%
                            </span>
                          </div>

                          {/* Data coverage */}
                          <p className="text-muted-foreground mt-2 text-xs">
                            {data.validProducts} of {data.totalProducts}{" "}
                            products
                          </p>
                        </div>
                      );
                    }}
                  />

                  {/* Regular sales */}
                  <Bar
                    dataKey={isPercentage ? "regularRate" : "regularSold"}
                    name="Regular Sales"
                    stackId="sales"
                    fill={COLORS.regular}
                    maxBarSize={32}
                    animationDuration={500}
                  />

                  {/* Discounted sales */}
                  <Bar
                    dataKey={isPercentage ? "discountedRate" : "discountedSold"}
                    name="Discounted Sales"
                    stackId="sales"
                    fill={COLORS.discounted}
                    maxBarSize={32}
                    animationDuration={500}
                  />

                  {/* Leftovers */}
                  <Bar
                    dataKey={isPercentage ? "leftoverRate" : "leftover"}
                    name="Leftover"
                    stackId="sales"
                    fill={COLORS.leftover}
                    maxBarSize={32}
                    radius={[0, 5, 5, 0]}
                    animationDuration={500}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Custom legend */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {LEGEND_ITEMS.map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <span
                  className="size-3 rounded-full"
                  style={{
                    backgroundColor: item.color,
                  }}
                />

                <span className="text-muted-foreground text-xs">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* Empty state */
        <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="bg-muted rounded-full p-5">
            <ChartNoAxesColumn className="text-muted-foreground size-8" />
          </div>

          <p className="text-sm font-medium">No category data available</p>

          <p className="text-muted-foreground max-w-64 text-xs">
            Complete morning, before-discount, and leftover counts to compare
            categories.
          </p>
        </div>
      )}

      {/* Data coverage */}
      <div className="text-muted-foreground mt-5 text-xs">
        Based on {validProductCount} of {totalProductCount} products
      </div>
    </div>
  );
}
