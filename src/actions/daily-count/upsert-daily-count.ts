import type { DailyCount, UpsertDailyCountInput } from "@/types";

export async function upsertDailyCount(
  data: UpsertDailyCountInput,
  managerPassword?: string,
): Promise<DailyCount> {
  const token = localStorage.getItem("token");

  if (!token) throw new Error("Token Missing");

  const res = await fetch("/api/daily-count", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(managerPassword && {
        "x-manager-password": managerPassword,
      }),
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);

    throw new Error(error?.error ?? "Failed to save daily count");
  }

  return res.json();
}
