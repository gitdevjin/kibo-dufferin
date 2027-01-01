import type { Product } from "@/types";

export async function fetchProducts(): Promise<Product[]> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Token Missing");

  const res = await fetch("/api/product", {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error("Failed to fetch products");

  return res.json();
}
