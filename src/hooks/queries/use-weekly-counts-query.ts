"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchWeeklyCounts } from "@/actions/weekly/fetch-weekly-counts";
import { QUERY_KEYS } from "@/lib/const";

export function useWeeklyCountsQuery(startDate: string) {
  return useQuery({
    queryKey: QUERY_KEYS.weekly.byWeek(startDate),

    queryFn: () => fetchWeeklyCounts(startDate),

    enabled: !!startDate,

    staleTime: 1000 * 60 * 5,

    retry: false,
  });
}
