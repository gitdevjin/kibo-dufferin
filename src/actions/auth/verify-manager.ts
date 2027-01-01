export async function verifyManager(
  password: string,
): Promise<{ success: boolean }> {
  const token = localStorage.getItem("token");

  if (!token) throw new Error("Token Missing");

  const res = await fetch("/api/auth/verify-manager", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(error?.error ?? "Failed to verify manager");
  }

  return res.json();
}
