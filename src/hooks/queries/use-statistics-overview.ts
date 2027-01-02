import { useQuery } from "@tanstack/react-query";
import type { Overview } from "@/lib/statistics-overview";

export function useStatisticsOverview(start: string, end: string, userId: number) {
  return useQuery({
    queryKey: ["statistics-overview", userId, start, end],
    gcTime: 0,
    retry: false,
    placeholderData: () => undefined,
    queryFn: async ({ signal }): Promise<Overview> => {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please sign in again.");
      const params = new URLSearchParams({ start, end });
      const response = await fetch("/api/statistics/overview?" + params, {
        signal, cache: "no-store",
        headers: { Authorization: "Bearer " + token },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "Could not load statistics.");
      }
      return response.json();
    },
  });
}
