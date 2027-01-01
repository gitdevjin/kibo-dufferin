import type { CreateProductInput, Product } from "@/types";

export async function createProduct(
  data: CreateProductInput,
): Promise<Product> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token Missing");

  const res = await fetch("/api/product", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(error?.error ?? "Failed to create product");
  }

  return res.json();
}
