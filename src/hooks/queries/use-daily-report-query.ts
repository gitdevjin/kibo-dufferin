"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchDailyReport } from "@/actions/report/fetch-daily-report";
import { QUERY_KEYS } from "@/lib/const";

type DailyReportQueryParams = {
  date: string;
  managerPassword: string;
};

export function useDailyReportQuery({
  date,
  managerPassword,
}: DailyReportQueryParams) {
  return useQuery({
    queryKey: QUERY_KEYS.report.byDate(date),

    queryFn: ({ signal }) =>
      fetchDailyReport({
        date,
        managerPassword,
        signal,
      }),

    enabled: !!date && !!managerPassword,

    staleTime: 1000 * 60 * 5,

    gcTime: 0,

    retry: false,

    refetchOnWindowFocus: false,
  });
}
