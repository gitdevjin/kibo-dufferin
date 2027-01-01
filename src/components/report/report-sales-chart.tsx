"use client";

import { useMemo } from "react";
import { PieChart, Pie, ResponsiveContainer, Tooltip } from "recharts";

import { ChartPie } from "lucide-react";
import type { DailyReport } from "@/types";

type ReportSalesChartProps = {
  report: DailyReport;
};

const COLORS = {
  regular: "#10b981",
  discounted: "#f59e0b",
  leftover: "#ef4444",
};

export default function ReportSalesChart({ report }: ReportSalesChartProps) {
  const sales = useMemo(() => {
    const products = report.categories.flatMap((category) => category.products);

    // Include only products with all three valid counts
    const validProducts = products.filter(
      (product) =>
        product.receivedQty !== null &&
        product.beforeDiscountQty !== null &&
        product.leftoverQty !== null &&
        !product.hasDiscrepancy,
    );

    const totalReceived = validProducts.reduce(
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
      totalReceived > 0 ? (value / totalReceived) * 100 : 0;

    const chartData = [
      {
        name: "Regular Sales",
        value: regularSold,
        percentage: getPercentage(regularSold),
        fill: COLORS.regular,
      },
      {
        name: "Discounted Sales",
        value: discountedSold,
        percentage: getPercentage(discountedSold),
        fill: COLORS.discounted,
      },
      {
        name: "Leftover",
        value: leftover,
        percentage: getPercentage(leftover),
        fill: COLORS.leftover,
      },
    ];

    return {
      chartData,
      totalReceived,
      regularSold,
      discountedSold,
      leftover,
      validProducts: validProducts.length,
      totalProducts: products.length,
    };
  }, [report.categories]);

  const isPartial = sales.validProducts < sales.totalProducts;

  const totalSold = sales.regularSold + sales.discountedSold;

  const discountDependency =
    totalSold > 0 ? (sales.discountedSold / totalSold) * 100 : null;

  return (
    <div className="bg-card flex h-full min-w-0 flex-col rounded-2xl border p-5 shadow-sm md:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ChartPie className="size-5" />

            <h3 className="text-base font-semibold md:text-lg">
              Sales Distribution
            </h3>
          </div>

          <p className="text-muted-foreground mt-1 text-xs md:text-sm">
            Breakdown of received quantities
          </p>
        </div>

        {isPartial && (
          <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-400">
            Partial
          </span>
        )}
      </div>

      {sales.totalReceived > 0 ? (
        <>
          {/* Donut chart */}
          <div className="relative mx-auto h-64 w-full min-w-0 md:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sales.chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="65%"
                  outerRadius="88%"
                  paddingAngle={2}
                  cornerRadius={5}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  animationDuration={600}
                />

                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;

                    const data = payload[0].payload;

                    return (
                      <div className="bg-popover text-popover-foreground rounded-xl border px-4 py-3 shadow-lg">
                        <div className="flex items-center gap-2">
                          <span
                            className="size-2.5 rounded-full"
                            style={{
                              backgroundColor: data.fill,
                            }}
                          />

                          <span className="text-sm font-medium">
                            {data.name}
                          </span>
                        </div>

                        <p className="mt-1 text-lg font-bold tabular-nums">
                          {data.value.toLocaleString()}
                        </p>

                        <p className="text-muted-foreground text-xs">
                          {data.percentage.toFixed(1)}% of received quantity
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center label */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold tracking-tight tabular-nums md:text-4xl">
                {sales.totalReceived.toLocaleString()}
              </span>

              <span className="text-muted-foreground mt-1 text-xs md:text-sm">
                Received
              </span>
            </div>
          </div>

          {/* Custom legend */}
          <div className="flex flex-col gap-4">
            {sales.chartData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{
                      backgroundColor: item.fill,
                    }}
                  />

                  <span className="text-muted-foreground text-sm">
                    {item.name}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold tabular-nums">
                    {item.value.toLocaleString()}
                  </span>

                  <span className="text-muted-foreground w-16 text-right text-sm tabular-nums">
                    {item.percentage.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Discount dependency */}
          <div className="mt-5 border-t pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground text-sm">
                Discounted share of sales
              </span>

              <span className="font-semibold tabular-nums">
                {discountDependency !== null
                  ? `${discountDependency.toFixed(1)}%`
                  : "—"}
              </span>
            </div>

            <div className="bg-muted mt-3 h-2 overflow-hidden rounded-full">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-500"
                style={{
                  width: `${discountDependency ?? 0}%`,
                }}
              />
            </div>
          </div>
        </>
      ) : (
        /* Empty state */
        <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="bg-muted rounded-full p-5">
            <ChartPie className="text-muted-foreground size-8" />
          </div>

          <p className="text-sm font-medium">No sales distribution available</p>

          <p className="text-muted-foreground max-w-64 text-xs">
            This chart requires morning, before-discount, and leftover counts.
          </p>
        </div>
      )}

      {/* Data coverage */}
      <div className="text-muted-foreground mt-4 text-xs">
        Based on {sales.validProducts} of {sales.totalProducts} products
      </div>
    </div>
  );
}
