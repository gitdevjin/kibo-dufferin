"use client";

import { fetchDailyCounts } from "@/actions/daily-count/fetch-daily-counts";
import { QUERY_KEYS } from "@/lib/const";
import { useQuery } from "@tanstack/react-query";

export function useDailyCountsQuery(date: string) {
  return useQuery({
    queryKey: QUERY_KEYS.dailyCount.byDate(date),
    queryFn: () => fetchDailyCounts(date),
    enabled: !!date,
    staleTime: 1000 * 60 * 5,
  });
}
