import type { DailyReport } from "@/types";

type FetchDailyReportParams = {
  date: string;
  managerPassword: string;
  signal?: AbortSignal;
};

export async function fetchDailyReport({
  date,
  managerPassword,
  signal,
}: FetchDailyReportParams): Promise<DailyReport> {
  const token = localStorage.getItem("token");

  if (!token) throw new Error("Token Missing");

  const params = new URLSearchParams({ date });

  const res = await fetch(`/api/report?${params.toString()}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "x-manager-password": managerPassword,
    },
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);

    throw new Error(error?.error ?? "Failed to fetch daily report");
  }

  return res.json();
}
