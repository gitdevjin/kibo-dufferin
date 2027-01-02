import type { User } from "@/types";

export async function fetchMe(): Promise<User | null> {
  const token = localStorage.getItem("token");

  if (!token) return null;

  const res = await fetch("/api/me", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (res.status === 401) {
    localStorage.removeItem("token");
    return null;
  }

  if (!res.ok) {
    throw new Error("Failed to fetch session");
  }

  return res.json();
}
