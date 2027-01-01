export type WeatherSyncResult = {
  checked: number;
  existing: number;
  synced: number;
  unavailable: number;
  failed: number;
};

export async function syncWeather(): Promise<WeatherSyncResult> {
  const token = localStorage.getItem("token");

  if (!token) throw new Error("Token Missing");

  const res = await fetch("/api/weather/sync", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);

    throw new Error(error?.error ?? "Failed to sync weather");
  }

  return res.json();
}
