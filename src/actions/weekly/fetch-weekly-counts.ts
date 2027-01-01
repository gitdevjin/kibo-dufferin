import type { WeeklyCounts } from "@/types";

export async function fetchWeeklyCounts(
  startDate: string,
): Promise<WeeklyCounts> {
  const token = localStorage.getItem("token");

  if (!token) throw new Error("Token Missing");

  const params = new URLSearchParams({
    startDate,
  });

  const res = await fetch(`/api/weekly?${params.toString()}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);

    throw new Error(error?.error ?? "Failed to fetch weekly counts");
  }

  return res.json();
}
