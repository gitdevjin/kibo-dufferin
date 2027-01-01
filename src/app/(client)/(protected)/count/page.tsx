"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsMutating } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronUp,
  Delete,
  ChevronLeft,
  ChevronRight,
  Lock,
  LockOpen,
  Check,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DailyCountList from "@/components/parts/daily-count-list";
import NumberPad from "@/components/parts/number-pad";
import VerifyManagerDialog from "@/components/parts/verify-manager-dialog";
import { useProductsQuery } from "@/hooks/queries/use-product-query";
import { useDailyCountsQuery } from "@/hooks/queries/use-daily-counts-query";
import { useUpsertDailyCount } from "@/hooks/mutations/daily-count/use-upsert-daily-count";
import { CATEGORIES } from "@/lib/const";
import { cn } from "@/lib/utils";
import type { CountMode, UpsertDailyCountInput } from "@/types";
import { useSyncWeather } from "@/hooks/mutations/weather/use-sync-weather";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const COUNT_MODES: {
  label: string;
  value: CountMode;
}[] = [
  { label: "Morning", value: "morning" },
  { label: "Before Discount", value: "beforeDiscount" },
  { label: "Leftover", value: "leftover" },
];

const COUNT_FIELDS = {
  morning: "receivedQty",
  beforeDiscount: "beforeDiscountQty",
  leftover: "leftoverQty",
} as const;

// Get today's date in Toronto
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

// Navigate between dates
function changeDate(date: string, amount: number) {
  const target = new Date(`${date}T00:00:00Z`);

  target.setUTCDate(target.getUTCDate() + amount);

  return target.toISOString().slice(0, 10);
}

export default function DailyCountPage() {
  useSyncWeather();
  const [compact, setCompact] = useState(false);
  const [padHidden, setPadHidden] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 47.999rem)");
    const sync = () => setCompact(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  // Counting state
  const [date, setDate] = useState(getToday);
  const [mode, setMode] = useState<CountMode>("morning");

  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null,
  );

  const [inputValue, setInputValue] = useState("");
  const [isFinished, setIsFinished] = useState(false);

  // Manager verification
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);

  const [unlockedDate, setUnlockedDate] = useState<string | null>(null);

  const [showInactive, setShowInactive] = useState(false);

  const managerPasswordRef = useRef<{
    date: string;
    password: string;
  } | null>(null);

  // Failed saves
  const [failedSaves, setFailedSaves] = useState<
    Record<string, UpsertDailyCountInput>
  >({});

  const latestSave = useRef(new Map<string, number>());

  // Date and editing permissions
  const today = getToday();

  const isHistorical = date < today;

  const isHistoryEditing = isHistorical && unlockedDate === date;

  const isReadOnly = date > today || (isHistorical && !isHistoryEditing);

  // Fetch products
  const {
    data: products,
    isPending: isProductsPending,
    error: productsError,
  } = useProductsQuery();

  // Fetch daily counts
  const {
    data: dailyCounts,
    isPending: isCountsPending,
    error: countsError,
  } = useDailyCountsQuery(date);

  // Save daily counts
  const { mutateAsync: saveCount } = useUpsertDailyCount((targetDate) => {
    const authorization = managerPasswordRef.current;

    if (authorization?.date !== targetDate) {
      return undefined;
    }

    return authorization.password;
  });

  // Track background saving requests
  const savingCount = useIsMutating({
    mutationKey: ["upsertDailyCount"],
  });

  // Filter and sort products by category and display order
  const visibleProducts = useMemo(() => {
    if (!products) return [];

    const recordedIds = new Set(
      dailyCounts?.map((count) => count.productId) ?? [],
    );

    const categoryOrder = new Map<string, number>(
      CATEGORIES.map((category, index) => [category, index]),
    );

    return products
      .filter(
        (product) =>
          showInactive || product.isActive || recordedIds.has(product.id),
      )
      .sort((a, b) => {
        const categoryA = categoryOrder.get(a.category) ?? CATEGORIES.length;

        const categoryB = categoryOrder.get(b.category) ?? CATEGORIES.length;

        return (
          categoryA - categoryB ||
          a.category.localeCompare(b.category) ||
          a.displayOrder - b.displayOrder ||
          a.name.localeCompare(b.name) ||
          a.id - b.id
        );
      });
  }, [products, dailyCounts, showInactive]);

  // Selected product
  const selectedIndex = visibleProducts.findIndex(
    (product) => product.id === selectedProductId,
  );

  const selectedProduct = visibleProducts[selectedIndex];

  const isLast =
    selectedIndex >= 0 && selectedIndex === visibleProducts.length - 1;

  // Existing quantity
  const existingCount = dailyCounts?.find(
    (count) => count.productId === selectedProductId,
  );

  const existingQty = existingCount?.[COUNT_FIELDS[mode]] ?? null;

  // Automatically select the first product
  useEffect(() => {
    if (visibleProducts.length > 0 && selectedIndex === -1 && !isFinished) {
      setSelectedProductId(visibleProducts[0].id);
      setInputValue("");
    }
  }, [visibleProducts, selectedIndex, isFinished]);

  // Prevent accidental loss of unsaved input
  const canLeaveInput = () => {
    if (inputValue === "") return true;

    return window.confirm("Discard the current input?");
  };

  // Unlock historical editing
  const handleUnlock = (password: string) => {
    managerPasswordRef.current = {
      date,
      password,
    };

    setUnlockedDate(date);
    setInputValue("");
    setIsFinished(false);
    setIsVerifyOpen(false);
  };

  // Lock historical editing
  const handleLock = () => {
    if (savingCount > 0) return;
    if (!canLeaveInput()) return;

    managerPasswordRef.current = null;

    setUnlockedDate(null);
    setInputValue("");
    setIsFinished(false);
  };

  // Select a product manually
  const handleSelectProduct = (productId: number) => {
    setPadHidden(false);
    if (productId === selectedProductId) return;

    if (!canLeaveInput()) return;

    setSelectedProductId(productId);
    setInputValue("");
    setIsFinished(false);
  };

  // Switch counting mode
  const handleModeChange = (nextMode: CountMode) => {
    if (mode === nextMode) return;

    if (!canLeaveInput()) return;

    setMode(nextMode);
    setInputValue("");
    setIsFinished(false);
    setSelectedProductId(visibleProducts[0]?.id ?? null);
  };

  // Switch date
  const handleDateChange = (nextDate: string) => {
    if (!nextDate || nextDate > today || nextDate === date) {
      return;
    }

    if (isHistoryEditing && savingCount > 0) return;

    if (!canLeaveInput()) return;

    // Automatically clear manager authorization
    managerPasswordRef.current = null;

    setUnlockedDate(null);
    setIsVerifyOpen(false);
    setDate(nextDate);
    setSelectedProductId(null);
    setInputValue("");
    setIsFinished(false);
  };

  // Save quantity in the background
  const submitCount = (data: UpsertDailyCountInput) => {
    const key = `${data.date}-${data.productId}-${data.mode}`;

    const version = (latestSave.current.get(key) ?? 0) + 1;

    latestSave.current.set(key, version);

    void saveCount(data)
      .then(() => {
        if (latestSave.current.get(key) !== version) return;

        setFailedSaves((prev) => {
          const next = { ...prev };

          delete next[key];

          return next;
        });
      })
      .catch(() => {
        if (latestSave.current.get(key) !== version) return;

        setFailedSaves((prev) => ({
          ...prev,
          [key]: data,
        }));
      });
  };

  // Save and move to the next product
  const handleNext = () => {
    if (
      !selectedProduct ||
      isReadOnly ||
      isVerifyOpen ||
      isCountsPending ||
      date > getToday()
    ) {
      return;
    }

    // Empty input skips the product
    if (inputValue !== "") {
      submitCount({
        productId: selectedProduct.id,
        date,
        mode,
        qty: Number(inputValue),
      });
    }

    setInputValue("");

    // Finish counting
    if (isLast) {
      setSelectedProductId(null);
      setIsFinished(true);
      return;
    }

    // Select next product
    setSelectedProductId(visibleProducts[selectedIndex + 1].id);
  };

  // Loading
  if (isProductsPending || isCountsPending) {
    return (
      <div className="text-muted-foreground flex h-64 items-center justify-center gap-2">
        <Loader2 className="size-5 animate-spin" />
        Loading daily counts...
      </div>
    );
  }

  // Error
  if (productsError || countsError) {
    return (
      <div className="text-destructive py-10 text-center">
        Failed to load daily counts.
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col",
        "h-[calc(100dvh-5rem)]",
        "gap-1 overflow-y-auto px-2 py-1",
        "md:gap-4 md:p-4",
      )}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="hidden md:block">
          <h1 className="text-2xl font-bold tracking-tight">Daily Count</h1>

          <p className="text-muted-foreground text-sm">
            {visibleProducts.length} products
          </p>
        </div>

        {/* Date navigation */}
        <div className="flex w-full items-center justify-center gap-2 md:w-auto">
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={isHistoryEditing && savingCount > 0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleDateChange(changeDate(date, -1))}
            className="shrink-0 cursor-pointer"
            aria-label="Previous day"
          >
            <ChevronLeft className="size-4" />
          </Button>

          <Input
            type="date"
            value={date}
            max={today}
            disabled={isHistoryEditing && savingCount > 0}
            onChange={(e) => handleDateChange(e.target.value)}
            className="min-w-0 flex-1 text-sm md:w-44 md:flex-none"
          />

          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={date >= today || (isHistoryEditing && savingCount > 0)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleDateChange(changeDate(date, 1))}
            className="shrink-0 cursor-pointer"
            aria-label="Next day"
          >
            <ChevronRight className="size-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={date === today || (isHistoryEditing && savingCount > 0)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleDateChange(today)}
            className="shrink-0 cursor-pointer"
          >
            Today
          </Button>
        </div>
      </div>

      {/* Counting mode tabs and visibility controls */}
      <div className="flex shrink-0 items-center gap-1 md:gap-4">
        {/* Counting modes */}
        <div className="bg-muted grid min-w-0 flex-1 grid-cols-[1fr_1.25fr_1fr] gap-0.5 rounded-xl p-1 md:grid-cols-3 md:gap-1">
          {COUNT_MODES.map((item) => (
            <button
              key={item.value}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleModeChange(item.value)}
              aria-label={item.label}
              aria-pressed={mode === item.value}
              className={cn(
                "cursor-pointer rounded-lg px-1 py-1",
                "text-xs font-medium transition-all",
                "md:px-3 md:py-2 md:text-base",
                mode === item.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="md:hidden">
                {item.value === "beforeDiscount" ? "Before Disc." : item.label}
              </span>
              <span className="hidden md:inline">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Show inactive products */}
        <div className="flex shrink-0 flex-col items-center justify-center gap-0.5 px-1 md:flex-row md:gap-4 md:rounded-xl md:border md:px-4 md:py-2">
          <Label
            htmlFor="show-inactive"
            className="cursor-pointer whitespace-nowrap text-[10px] font-medium md:text-sm"
          >
            Show Inactive
          </Label>

          <Switch
            id="show-inactive"
            checked={showInactive}
            onCheckedChange={(checked) => {
              if (!canLeaveInput()) return;

              setShowInactive(checked);
              setInputValue("");
              setIsFinished(false);
            }}
            className="cursor-pointer data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-slate-300"
          />
        </div>
      </div>
      {/* Historical editing controls */}
      {isHistorical && (
        <div
          className={cn(
            "flex shrink-0 items-center justify-between gap-2 rounded-xl border px-3 py-2 md:px-4 md:py-3",
            isHistoryEditing
              ? "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-300"
              : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300",
          )}
        >
          <div className="flex items-center gap-2">
            {isHistoryEditing ? (
              <LockOpen className="size-4 shrink-0" />
            ) : (
              <Lock className="size-4 shrink-0" />
            )}

            <div>
              <p className="text-xs font-semibold md:text-sm">
                {isHistoryEditing ? "Editing enabled" : "Read-only mode"}
              </p>

              <p className="hidden text-xs md:block">
                {isHistoryEditing
                  ? `You are editing records for ${date}.`
                  : "Manager verification is required to edit historical records."}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isHistoryEditing && savingCount > 0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (isHistoryEditing) {
                handleLock();
              } else {
                setIsVerifyOpen(true);
              }
            }}
            className="bg-background text-foreground shrink-0 cursor-pointer"
          >
            {isHistoryEditing ? (
              <>
                <Lock className="size-4" />
                Lock Editing
              </>
            ) : (
              <>
                <LockOpen className="size-4" />
                Unlock Editing
              </>
            )}
          </Button>
        </div>
      )}

      {/* Failed saves */}
      {Object.values(failedSaves).map((failed) => (
        <div
          key={`${failed.date}-${failed.productId}-${failed.mode}`}
          className="flex shrink-0 items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <span>
            Failed to save{" "}
            {products?.find((p) => p.id === failed.productId)?.name} (
            {failed.qty}) — {failed.date}, {failed.mode}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={savingCount > 0 || failed.date !== date || isReadOnly}
            onClick={() => submitCount(failed)}
          >
            Retry
          </Button>
        </div>
      ))}

      {/* Main counting layout */}
      <div
        className={cn(
          "grid w-full min-w-0 flex-1 gap-1 md:gap-4",
          isReadOnly
            ? "min-h-48 grid-cols-1 grid-rows-1"
            : [
                compact && padHidden ? "min-h-[235px]" : "min-h-[375px]",
                "grid-cols-1",
                "grid-rows-[minmax(144px,1fr)_auto]",
                "md:min-h-[550px]",
                "md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
                "md:grid-rows-1",
              ],
        )}
      >
        {/* Product list */}
        <div className="min-h-0 min-w-0 overflow-hidden">
          <DailyCountList
            key={`${date}-${mode}`}
            products={visibleProducts}
            dailyCounts={dailyCounts ?? []}
            mode={mode}
            selectedProductId={selectedProductId}
            onSelect={handleSelectProduct}
          />
        </div>

        {/* Number pad */}
        {!isReadOnly && (
          <div
            className={cn(
              "flex min-h-0 min-w-0 flex-col gap-0.5",
              "border-t pt-0.5 md:pt-2",
              "md:gap-3 md:overflow-y-auto md:rounded-xl",
              "md:border md:p-4",
            )}
          >
            {selectedProduct && compact ? (
              <CompactPad
                name={selectedProduct.name}
                current={existingQty}
                value={inputValue}
                change={setInputValue}
                next={handleNext}
                last={isLast}
                hidden={padHidden}
                toggle={() => setPadHidden((v) => !v)}
                disabled={isVerifyOpen}
              />
            ) : selectedProduct ? (
              <NumberPad
                productName={selectedProduct.name}
                currentQty={existingQty}
                value={inputValue}
                onChange={setInputValue}
                onNext={handleNext}
                isLast={isLast}
                disabled={isVerifyOpen}
              />
            ) : (
              <div className="text-muted-foreground flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
                {isFinished && visibleProducts.length > 0 ? (
                  <>
                    <div className="rounded-full bg-emerald-100 p-3">
                      <Check className="size-7 text-emerald-600" />
                    </div>

                    <p className="text-foreground text-lg font-semibold">
                      End of product list
                    </p>

                    <p className="text-sm">
                      Select a product to review its count.
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleSelectProduct(visibleProducts[0].id)}
                    >
                      Back to first product
                    </Button>
                  </>
                ) : (
                  <p>No products available.</p>
                )}
              </div>
            )}

            {/* Saving status */}
            <div
              aria-live="polite"
              className="text-muted-foreground flex shrink-0 items-center justify-center gap-1.5 text-[11px] leading-4 md:text-xs"
            >
              {savingCount > 0 ? (
                <>
                  <Loader2 className="size-3 animate-spin" />
                  Saving {savingCount}...
                </>
              ) : Object.keys(failedSaves).length > 0 ? (
                <span className="text-destructive">
                  Some counts failed to save
                </span>
              ) : inputValue !== "" ? (
                <span>Press Next to save</span>
              ) : (
                <>
                  <Check className="size-3 text-emerald-500" />
                  All changes saved
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Manager verification dialog */}
      <VerifyManagerDialog
        open={isVerifyOpen}
        onOpenChange={setIsVerifyOpen}
        onSuccess={handleUnlock}
      />
    </div>
  );
}
type CompactPadProps = {
  name: string;
  current: number | null;
  value: string;
  change: (value: string) => void;
  next: () => void;
  last: boolean;
  hidden: boolean;
  toggle: () => void;
  disabled: boolean;
};

function CompactPad({
  name,
  current,
  value,
  change,
  next,
  last,
  hidden,
  toggle,
  disabled,
}: CompactPadProps) {
  const press = useCallback(
    (key: string) => {
      if (disabled || hidden) return;
      if (key === "C") return change("");
      if (key === "Backspace") return change(value.slice(0, -1));
      if (value.length < 4) change(value === "0" ? key : value + key);
    },
    [disabled, hidden, value, change],
  );

  useEffect(() => {
    if (hidden || disabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.isComposing ||
        document.querySelector('[role="dialog"]')
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.matches("input, textarea, select") || target.isContentEditable)
      )
        return;
      const key = event.key;
      if (key === "Enter") {
        if (
          target instanceof HTMLButtonElement &&
          target.matches(":focus-visible")
        )
          return;
        event.preventDefault();
        if (!event.repeat) next();
      } else if (
        /^[0-9]$/.test(key) ||
        key === "Backspace" ||
        key === "Escape"
      ) {
        event.preventDefault();
        press(key === "Escape" ? "C" : key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hidden, disabled, next, press]);

  return (
    <div data-number-pad>
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-expanded={!hidden}
        aria-label={hidden ? "Show keypad" : "Hide keypad"}
        className="flex h-10 w-full items-center gap-2 px-1 text-left"
      >
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
          {name}
        </span>
        <span className="text-muted-foreground text-xs">
          Current: {current ?? "—"}
        </span>
        <span className="min-w-10 text-right text-xl font-bold tabular-nums">
          {value || "—"}
        </span>
        {hidden ? (
          <ChevronUp className="size-5" />
        ) : (
          <ChevronDown className="size-5" />
        )}
      </button>
      {!hidden && (
        <div className="grid grid-cols-[repeat(4,minmax(0,1fr))_1.25fr] grid-rows-[repeat(3,44px)] gap-1">
          {[
            "7",
            "8",
            "9",
            "Backspace",
            "4",
            "5",
            "6",
            "C",
            "1",
            "2",
            "3",
            "0",
          ].map((key) => (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-label={key === "C" ? "Clear" : key}
              onClick={() => press(key)}
              className={cn(
                "flex touch-manipulation select-none items-center justify-center rounded-lg border text-xl font-semibold active:bg-muted",
                key === "C" && "bg-muted text-destructive",
                key === "Backspace" && "bg-muted",
              )}
            >
              {key === "Backspace" ? <Delete className="size-5" /> : key}
            </button>
          ))}
          <Button
            type="button"
            disabled={disabled}
            onClick={next}
            className="col-start-5 row-start-1 row-span-3 h-full w-full touch-manipulation rounded-lg px-1 text-sm"
          >
            {last ? "Finish" : "Next"}
          </Button>
        </div>
      )}
    </div>
  );
}
