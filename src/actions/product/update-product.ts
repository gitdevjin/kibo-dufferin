import type { Product, UpdateProductInput } from "@/types";

export async function updateProduct(
  data: UpdateProductInput & { id: number },
): Promise<Product> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token Missing");

  const res = await fetch("/api/product", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(error?.error ?? "Failed to update product");
  }

  return res.json();
}
