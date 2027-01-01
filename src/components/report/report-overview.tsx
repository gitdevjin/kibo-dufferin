"use client";

import { useMemo } from "react";
import {
  Package,
  ShoppingCart,
  PackageMinus,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { DailyReport } from "@/types";

type ReportOverviewProps = {
  report: DailyReport;
};

type OverviewCardProps = {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
  progressClassName: string;
  progress: number;
  isPartial?: boolean;
};

function OverviewCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
  progressClassName,
  progress,
  isPartial = false,
}: OverviewCardProps) {
  return (
    <div className="bg-card flex min-w-0 flex-col justify-between gap-4 rounded-2xl border p-4 shadow-sm md:p-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs font-medium md:text-sm">
          {title}
        </p>

        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl md:size-11",
            iconClassName,
          )}
        >
          <Icon className="size-4.5 md:size-5" />
        </div>
      </div>

      {/* Value */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-2xl font-bold tracking-tight tabular-nums md:text-4xl">
          {value}
        </p>

        {isPartial && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-400">
            Partial
          </span>
        )}
      </div>

      {/* Progress */}
      <div className="flex flex-col gap-2">
        <div className="bg-muted h-1.5 overflow-hidden rounded-full">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              progressClassName,
            )}
            style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
            }}
          />
        </div>

        <p className="text-muted-foreground text-xs">{description}</p>
      </div>
    </div>
  );
}

export default function ReportOverview({ report }: ReportOverviewProps) {
  const overview = useMemo(() => {
    const products = report.categories.flatMap((category) => category.products);

    const totalProducts = products.length;

    // Products with morning counts
    const receivedProducts = products.filter(
      (product) => product.receivedQty !== null,
    );

    // Products with leftover counts
    const leftoverProducts = products.filter(
      (product) => product.leftoverQty !== null,
    );

    // Products with valid morning and leftover counts
    const soldProducts = products.filter(
      (product) =>
        product.receivedQty !== null &&
        product.leftoverQty !== null &&
        product.totalSold !== null &&
        product.totalSold >= 0,
    );

    // Total received
    const totalReceived = receivedProducts.reduce(
      (sum, product) => sum + (product.receivedQty ?? 0),
      0,
    );

    // Total leftovers
    const totalLeftover = leftoverProducts.reduce(
      (sum, product) => sum + (product.leftoverQty ?? 0),
      0,
    );

    // Total estimated sold
    const totalSold = soldProducts.reduce(
      (sum, product) => sum + (product.totalSold ?? 0),
      0,
    );

    // Received quantities from the same products
    // used to calculate estimated sales
    const matchedReceived = soldProducts.reduce(
      (sum, product) => sum + (product.receivedQty ?? 0),
      0,
    );

    // Sell-through rate
    const sellThroughRate =
      matchedReceived > 0 ? (totalSold / matchedReceived) * 100 : null;

    // Leftover rate
    const leftoverRate =
      sellThroughRate !== null ? 100 - sellThroughRate : null;

    // Counting progress
    const getProgress = (count: number) =>
      totalProducts > 0 ? (count / totalProducts) * 100 : 0;

    return {
      totalProducts,

      totalReceived,
      totalSold,
      totalLeftover,

      receivedCount: receivedProducts.length,
      soldCount: soldProducts.length,
      leftoverCount: leftoverProducts.length,

      receivedProgress: getProgress(receivedProducts.length),
      soldProgress: getProgress(soldProducts.length),
      leftoverProgress: getProgress(leftoverProducts.length),

      sellThroughRate,
      leftoverRate,
    };
  }, [report.categories]);

  return (
    <section className="flex flex-col gap-4">
      {/* Section title */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Overview
        </h2>

        <span className="text-muted-foreground text-xs md:text-sm">
          {overview.totalProducts} products
        </span>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {/* Received */}
        <OverviewCard
          title="Received"
          value={
            overview.receivedCount > 0
              ? overview.totalReceived.toLocaleString()
              : "—"
          }
          description={`${overview.receivedCount} / ${overview.totalProducts} recorded`}
          icon={Package}
          iconClassName="bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400"
          progressClassName="bg-blue-500"
          progress={overview.receivedProgress}
          isPartial={
            overview.receivedCount > 0 &&
            overview.receivedCount < overview.totalProducts
          }
        />

        {/* Estimated sold */}
        <OverviewCard
          title="Estimated Sold"
          value={
            overview.soldCount > 0 ? overview.totalSold.toLocaleString() : "—"
          }
          description={`${overview.soldCount} / ${overview.totalProducts} calculated`}
          icon={ShoppingCart}
          iconClassName="bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400"
          progressClassName="bg-emerald-500"
          progress={overview.soldProgress}
          isPartial={
            overview.soldCount > 0 &&
            overview.soldCount < overview.totalProducts
          }
        />

        {/* Leftover */}
        <OverviewCard
          title="Leftover"
          value={
            overview.leftoverCount > 0
              ? overview.totalLeftover.toLocaleString()
              : "—"
          }
          description={`${overview.leftoverCount} / ${overview.totalProducts} recorded`}
          icon={PackageMinus}
          iconClassName="bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-400"
          progressClassName="bg-orange-500"
          progress={overview.leftoverProgress}
          isPartial={
            overview.leftoverCount > 0 &&
            overview.leftoverCount < overview.totalProducts
          }
        />

        {/* Sell-through rate */}
        <OverviewCard
          title="Sell-through Rate"
          value={
            overview.sellThroughRate !== null
              ? `${overview.sellThroughRate.toFixed(1)}%`
              : "—"
          }
          description={
            overview.leftoverRate !== null
              ? `${overview.leftoverRate.toFixed(1)}% remaining`
              : "Awaiting counts"
          }
          icon={TrendingUp}
          iconClassName="bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400"
          progressClassName="bg-violet-500"
          progress={overview.sellThroughRate ?? 0}
          isPartial={
            overview.sellThroughRate !== null &&
            overview.soldCount < overview.totalProducts
          }
        />
      </div>
    </section>
  );
}
