import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/const";
import type { DailyReport } from "@/types";

export function useDailyReportQuery({date, userId, enabled}: {
  date: string;
  userId: number;
  enabled: boolean;
}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.report.all, userId, date],
    enabled,
    retry: false,
    gcTime: 0,
    placeholderData: () => undefined,
    queryFn: async ({signal}): Promise<DailyReport> => {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch("/api/report?" + new URLSearchParams({date}), {
        signal, cache: "no-store",
        headers: {Authorization: "Bearer " + token},
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "Unable to load report.");
      }
      return response.json();
    },
  });
}
