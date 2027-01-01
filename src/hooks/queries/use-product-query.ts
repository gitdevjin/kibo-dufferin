"use client";

import { fetchProducts } from "@/actions/product/fetch-products";
import { QUERY_KEYS } from "@/lib/const";
import { useQuery } from "@tanstack/react-query";

export function useProductsQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.product.all,
    queryFn: fetchProducts,
  });
}
