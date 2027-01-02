"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { Product, DailyCount, CountMode } from "@/types";

type DailyCountListProps = {
  products: Product[];
  dailyCounts: DailyCount[];
  mode: CountMode;
  selectedProductId: number | null;
  onSelect: (productId: number) => void;
};

const COUNT_FIELDS = {
  morning: "receivedQty",
  beforeDiscount: "beforeDiscountQty",
  leftover: "leftoverQty",
} as const;

const MODE_STYLES = {
  morning: {
    bar: "bg-emerald-500",
    category:
      "bg-emerald-100 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-950",
    heading: "text-emerald-700 dark:text-emerald-300",
    badge:
      "bg-emerald-200 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200",
    row: "bg-emerald-50 shadow-[inset_4px_0_0_#10b981] hover:bg-emerald-50 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/40",
    marker: "bg-emerald-500 text-emerald-950",
    text: "text-emerald-600 dark:text-emerald-400",
    arrow: "text-emerald-500",
  },
  beforeDiscount: {
    bar: "bg-amber-500",
    category:
      "bg-amber-100 hover:bg-amber-100 dark:bg-amber-950 dark:hover:bg-amber-950",
    heading: "text-amber-700 dark:text-amber-300",
    badge: "bg-amber-200 text-amber-700 dark:bg-amber-900 dark:text-amber-200",
    row: "bg-amber-50 shadow-[inset_4px_0_0_#f59e0b] hover:bg-amber-50 dark:bg-amber-950/40 dark:hover:bg-amber-950/40",
    marker: "bg-amber-500 text-amber-950",
    text: "text-amber-800 dark:text-amber-400",
    arrow: "text-amber-500",
  },
  leftover: {
    bar: "bg-blue-500",
    category:
      "bg-blue-100 hover:bg-blue-100 dark:bg-blue-950 dark:hover:bg-blue-950",
    heading: "text-blue-700 dark:text-blue-300",
    badge: "bg-blue-200 text-blue-700 dark:bg-blue-900 dark:text-blue-200",
    row: "bg-blue-50 shadow-[inset_4px_0_0_#3b82f6] hover:bg-blue-50 dark:bg-blue-950/40 dark:hover:bg-blue-950/40",
    marker: "bg-blue-500 text-white",
    text: "text-blue-600 dark:text-blue-400",
    arrow: "text-blue-500",
  },
} as const;

function getCategory(product: Product) {
  return product.category || "Uncategorized";
}

export default function DailyCountList({
  products,
  dailyCounts,
  mode,
  selectedProductId,
  onSelect,
}: DailyCountListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  const previousSelectedId = useRef<number | null>(null);

  const previousCompletedCategories = useRef<Set<string>>(new Set());

  const theme = MODE_STYLES[mode];
  const field = COUNT_FIELDS[mode];

  // Create a lookup map for daily counts
  const countMap = useMemo(() => {
    return new Map(dailyCounts.map((count) => [count.productId, count]));
  }, [dailyCounts]);

  // Group products by category
  const groupedProducts = useMemo(() => {
    const groups = new Map<string, Product[]>();

    for (const product of products) {
      const category = getCategory(product);

      if (!groups.has(category)) {
        groups.set(category, []);
      }

      groups.get(category)!.push(product);
    }

    return Array.from(groups.entries()).map(([category, items]) => {
      const completed = items.filter((product) => {
        const qty = countMap.get(product.id)?.[field];

        return qty !== null && qty !== undefined;
      }).length;

      return {
        category,
        products: items,
        completed,
        total: items.length,
        isCompleted: completed === items.length,
      };
    });
  }, [products, countMap, field]);

  // Currently selected category
  const selectedCategory = useMemo(() => {
    const product = products.find(
      (product) => product.id === selectedProductId,
    );

    return product ? getCategory(product) : null;
  }, [products, selectedProductId]);

  // Initially expand the first category
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    () => {
      if (!products.length) return new Set();

      return new Set([getCategory(products[0])]);
    },
  );

  // Overall progress
  const completedCount = groupedProducts.reduce(
    (total, group) => total + group.completed,
    0,
  );

  const progress = products.length
    ? Math.round((completedCount / products.length) * 100)
    : 0;

  // Expand or collapse a category
  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);

      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }

      return next;
    });
  };

  // Expand all categories
  const expandAll = () => {
    setExpandedCategories(
      new Set(groupedProducts.map((group) => group.category)),
    );
  };

  // Collapse all categories
  const collapseAll = () => {
    setExpandedCategories(new Set());
  };

  // Automatically expand the selected product's category
  useEffect(() => {
    if (previousSelectedId.current === selectedProductId) return;

    previousSelectedId.current = selectedProductId;

    if (!selectedCategory) return;

    setExpandedCategories((prev) => {
      if (prev.has(selectedCategory)) return prev;

      const next = new Set(prev);
      next.add(selectedCategory);

      return next;
    });
  }, [selectedProductId, selectedCategory]);

  // Automatically collapse newly completed categories
  useEffect(() => {
    const completedCategories = new Set(
      groupedProducts
        .filter((group) => group.isCompleted)
        .map((group) => group.category),
    );

    const newlyCompleted = Array.from(completedCategories).filter(
      (category) =>
        !previousCompletedCategories.current.has(category) &&
        category !== selectedCategory,
    );

    previousCompletedCategories.current = completedCategories;

    if (!newlyCompleted.length) return;

    setExpandedCategories((prev) => {
      const next = new Set(prev);

      for (const category of newlyCompleted) {
        next.delete(category);
      }

      return next;
    });
  }, [groupedProducts, selectedCategory]);

  // Keep the selected product visible
  const isSelectedCategoryExpanded = selectedCategory
    ? expandedCategories.has(selectedCategory)
    : false;

  useEffect(() => {
    if (!isSelectedCategoryExpanded) return;

    const frame = requestAnimationFrame(() => {
      const container = listRef.current;
      const selected = selectedRef.current;

      if (!container || !selected) return;

      const containerRect = container.getBoundingClientRect();
      const selectedRect = selected.getBoundingClientRect();

      const offset =
        selectedRect.top -
        containerRect.top -
        container.clientHeight / 2 +
        selected.offsetHeight / 2;

      container.scrollTo({
        top: container.scrollTop + offset,
        behavior: "smooth",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [selectedProductId, isSelectedCategoryExpanded]);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-2 md:gap-3">
      {/* Overall progress */}
      <div className="flex shrink-0 flex-col gap-1.5 md:gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <p className="text-muted-foreground text-xs md:text-sm">
              <span className="text-foreground font-semibold">
                {completedCount}
              </span>{" "}
              of {products.length} counted
            </p>

            <span
              className={cn(
                "text-xs font-semibold md:text-sm",
                progress === 100 && products.length > 0 && "text-emerald-600",
              )}
            >
              {progress}%
            </span>
          </div>

          {/* Expand / Collapse controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={expandAll}
              onMouseDown={(e) => e.preventDefault()}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors"
              aria-label="Expand all categories"
              title="Expand all"
            >
              <ChevronsUpDown className="size-4" />
              <span className="hidden lg:inline">Expand All</span>
            </button>

            <button
              type="button"
              onClick={collapseAll}
              onMouseDown={(e) => e.preventDefault()}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors"
              aria-label="Collapse all categories"
              title="Collapse all"
            >
              <ChevronsDownUp className="size-4" />
              <span className="hidden lg:inline">Collapse All</span>
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div
          role="progressbar"
          aria-label="Counting progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="bg-muted h-1.5 overflow-hidden rounded-full md:h-2"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              theme.bar,
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Scrollable category list */}
      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl border"
      >
        {groupedProducts.map((group) => {
          const isExpanded = expandedCategories.has(group.category);

          const isActiveCategory = selectedCategory === group.category;

          return (
            <div key={group.category} className="border-b last:border-b-0">
              {/* Category header */}
              <button
                type="button"
                onClick={() => toggleCategory(group.category)}
                onMouseDown={(e) => e.preventDefault()}
                aria-expanded={isExpanded}
                className={cn(
                  "sticky top-0 z-10 flex w-full cursor-pointer items-center justify-between",
                  "gap-3 px-3 py-2.5 text-left md:px-5 md:py-3.5",
                  "bg-muted transition-colors",
                  "hover:bg-accent",
                  isExpanded && "border-b",
                  isActiveCategory && theme.category,
                )}
              >
                {/* Category name */}
                <div className="flex min-w-0 items-center gap-2">
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 transition-transform duration-200 md:size-5",
                      !isExpanded && "-rotate-90",
                    )}
                  />

                  <span
                    className={cn(
                      "truncate text-sm font-semibold md:text-base",
                      isActiveCategory && theme.heading,
                    )}
                  >
                    {group.category === "HotFood" ? "Hot Food" : group.category}
                  </span>
                </div>

                {/* Category progress */}
                <div className="flex shrink-0 items-center gap-2">
                  {group.isCompleted && (
                    <Check className="size-4 text-emerald-600" />
                  )}

                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums",
                      group.isCompleted
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300"
                        : isActiveCategory
                          ? theme.badge
                          : "bg-background text-muted-foreground",
                    )}
                  >
                    {group.completed} / {group.total}
                  </span>
                </div>
              </button>

              {/* Category products */}
              {isExpanded && (
                <div>
                  {group.products.map((product, index) => {
                    const count = countMap.get(product.id);

                    const qty = count?.[field] ?? null;

                    const isSelected = selectedProductId === product.id;

                    const isCounted = qty !== null;

                    return (
                      <button
                        key={product.id}
                        ref={isSelected ? selectedRef : null}
                        type="button"
                        onClick={() => onSelect(product.id)}
                        onMouseDown={(e) => e.preventDefault()}
                        aria-pressed={isSelected}
                        className={cn(
                          "flex w-full cursor-pointer items-center",
                          "gap-2 border-b px-3 py-2 text-left",
                          "transition-colors last:border-b-0",
                          "md:gap-4 md:px-5 md:py-3.5",
                          "hover:bg-muted/50",
                          isSelected && theme.row,
                        )}
                      >
                        {/* Product index / completion */}
                        <div
                          className={cn(
                            "flex size-7 shrink-0 items-center justify-center",
                            "rounded-full text-xs font-medium",
                            "md:size-9 md:text-sm",
                            isSelected
                              ? theme.marker
                              : isCounted
                                ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400"
                                : "bg-muted text-muted-foreground",
                          )}
                        >
                          {isCounted && !isSelected ? (
                            <Check className="size-4" />
                          ) : (
                            index + 1
                          )}
                        </div>

                        {/* Product name */}
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <p
                            className={cn(
                              "truncate text-sm font-medium md:text-lg",
                              !product.isActive && "text-muted-foreground",
                              isSelected && cn("font-semibold", theme.text),
                            )}
                          >
                            {product.name}
                          </p>

                          {!product.isActive && (
                            <span className="bg-muted text-muted-foreground shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-medium">
                              Inactive
                            </span>
                          )}
                        </div>

                        {/* Quantity */}
                        <span
                          className={cn(
                            "min-w-8 text-right text-lg font-semibold tabular-nums",
                            "md:min-w-12 md:text-2xl",
                            isSelected
                              ? theme.text
                              : isCounted
                                ? "text-foreground"
                                : "text-muted-foreground/40",
                          )}
                        >
                          {qty ?? "—"}
                        </span>

                        {/* Selection indicator */}
                        <ChevronRight
                          className={cn(
                            "size-4 shrink-0 md:size-5",
                            isSelected ? theme.arrow : "invisible",
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Empty state */}
        {products.length === 0 && (
          <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
            No active products found.
          </div>
        )}
      </div>
    </div>
  );
}
