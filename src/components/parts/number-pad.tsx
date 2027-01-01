"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Delete, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type NumberPadProps = {
  value: string;
  onChange: (value: string) => void;
  onNext: () => void;
  productName: string;
  currentQty: number | null;
  disabled?: boolean;
  isLast?: boolean;
};

export default function NumberPad({
  value,
  onChange,
  onNext,
  productName,
  currentQty,
  disabled = false,
  isLast = false,
}: NumberPadProps) {
  const handleNumber = (num: string) => {
    if (disabled || value.length >= 4) return;

    onChange(value === "0" ? num : value + num);
  };

  const handleBackspace = () => {
    if (disabled) return;

    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled) return;

    onChange("");
  };

  // Physical keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) {
        return;
      }

      const target = e.target;

      if (
        target instanceof HTMLElement &&
        (target.matches("input, textarea, select") || target.isContentEditable)
      ) {
        return;
      }

      // Prevent keyboard input while a dialog is open
      if (document.querySelector('[role="dialog"]')) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();

        if (value.length >= 4) return;

        onChange(value === "0" ? e.key : value + e.key);
        return;
      }

      if (e.key === "Backspace") {
        e.preventDefault();
        onChange(value.slice(0, -1));
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        onChange("");
        return;
      }

      if (e.key === "Enter") {
        if (
          target instanceof HTMLButtonElement &&
          target.matches(":focus-visible") &&
          !target.closest("[data-number-pad]")
        ) {
          return;
        }

        e.preventDefault();

        if (!e.repeat) onNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [value, disabled, onChange, onNext]);

  const buttonClass = cn(
    "h-full min-h-0 w-full min-w-0",
    "cursor-pointer touch-manipulation select-none",
    "rounded-lg border text-xl font-semibold",
    "transition-colors active:bg-muted",
    "md:rounded-xl md:text-3xl",
  );

  return (
    <div
      data-number-pad
      className="flex min-h-0 w-full flex-col gap-2 md:h-full md:gap-4"
    >
      {/* Product and quantity display */}
      <div className="bg-muted/50 flex shrink-0 items-center justify-between gap-3 rounded-xl border px-4 py-2 md:min-h-28 md:px-6 md:py-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="truncate text-sm font-semibold md:text-xl">
            {productName}
          </span>

          <span className="text-muted-foreground shrink-0 text-xs md:text-sm">
            Current: {currentQty ?? "—"}
          </span>
        </div>

        <div
          className={cn(
            "shrink-0 text-3xl font-semibold tabular-nums md:text-5xl",
            value === "" && "text-muted-foreground/40",
          )}
        >
          {value === "" ? "—" : value}
        </div>
      </div>

      {/* Number grid */}
      <div
        className={cn(
          "grid shrink-0 grid-cols-3 gap-1.5",
          "grid-rows-[repeat(4,44px)]",
          "md:min-h-[252px] md:flex-1 md:gap-3",
          "md:grid-rows-[repeat(4,minmax(54px,1fr))]",
        )}
      >
        {["7", "8", "9", "4", "5", "6", "1", "2", "3"].map((num) => (
          <Button
            key={num}
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => handleNumber(num)}
            className={buttonClass}
          >
            {num}
          </Button>
        ))}

        {/* Clear */}
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          onClick={handleClear}
          className={cn(buttonClass, "text-destructive")}
        >
          C
        </Button>

        {/* Zero */}
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => handleNumber("0")}
          className={buttonClass}
        >
          0
        </Button>

        {/* Backspace */}
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          onClick={handleBackspace}
          aria-label="Backspace"
          className={buttonClass}
        >
          <Delete className="size-5 md:size-8" />
        </Button>
      </div>

      {/* Next button */}
      <Button
        type="button"
        disabled={disabled}
        onClick={onNext}
        className="h-12 w-full shrink-0 cursor-pointer touch-manipulation rounded-xl text-lg font-semibold md:h-16 md:text-xl"
      >
        {isLast ? "Finish" : "Next"}
        <CornerDownLeft className="size-5" />
      </Button>

      {/* Keyboard shortcuts */}
      <div className="text-muted-foreground hidden shrink-0 items-center justify-center gap-4 text-xs lg:flex">
        <span>
          <kbd className="rounded border px-1.5 py-0.5">Enter</kbd> Next
        </span>

        <span>
          <kbd className="rounded border px-1.5 py-0.5">Esc</kbd> Clear
        </span>
      </div>
    </div>
  );
}
