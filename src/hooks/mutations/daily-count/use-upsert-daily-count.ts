"use client";

import { upsertDailyCount } from "@/actions/daily-count/upsert-daily-count";
import { QUERY_KEYS } from "@/lib/const";
import type { DailyCount, UpsertDailyCountInput } from "@/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useUpsertDailyCount(
  getManagerPassword?: (date: string) => string | undefined,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["upsertDailyCount"],

    mutationFn: (data: UpsertDailyCountInput) =>
      upsertDailyCount(data, getManagerPassword?.(data.date)),

    scope: {
      id: "daily-count",
    },

    onSuccess: (savedCount) => {
      queryClient.setQueryData<DailyCount[]>(
        QUERY_KEYS.dailyCount.byDate(savedCount.date),
        (old) => {
          if (!old) return [savedCount];

          const exists = old.some(
            (count) => count.productId === savedCount.productId,
          );

          if (exists) {
            return old.map((count) =>
              count.productId === savedCount.productId ? savedCount : count,
            );
          }

          return [...old, savedCount];
        },
      );
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.report.byDate(savedCount.date),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.weekly.all,
      });
    },

    onError: (error) => {
      toast.error(error.message, {
        position: "top-center",
      });
    },
  });
}
