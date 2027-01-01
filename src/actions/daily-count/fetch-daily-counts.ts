import type { DailyCount } from "@/types";

export async function fetchDailyCounts(date: string): Promise<DailyCount[]> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token Missing");

  const params = new URLSearchParams({ date });

  const res = await fetch(`/api/daily-count?${params.toString()}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(error?.error ?? "Failed to fetch daily counts");
  }

  return res.json();
}
