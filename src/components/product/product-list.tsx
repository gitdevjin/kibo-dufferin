"use client";

import { useMemo, useState } from "react";
import { useProductsQuery } from "@/hooks/queries/use-product-query";
import { useProductModalActions } from "@/store/product-editor-modal-store";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Search,
  X,
  Barcode,
  Pencil,
} from "lucide-react";

const CATEGORIES = [
  "Sushi",
  "HotFood",
  "Kimbap",
  "Desserts",
  "Temaki",
  "Salads & Bowls",
  "Onigiri",
] as const;

type Category = (typeof CATEGORIES)[number];
type CategoryFilter = Category | "All";

type SortField =
  | "displayOrder"
  | "name"
  | "category"
  | "costPrice"
  | "sellingPrice";

type SortDirection = "asc" | "desc";

type SortOption = {
  label: string;
  field: SortField;
  direction: SortDirection;
};

const SORT_OPTIONS: SortOption[] = [
  {
    label: "Display Order",
    field: "displayOrder",
    direction: "asc",
  },
  {
    label: "Display Order (Reverse)",
    field: "displayOrder",
    direction: "desc",
  },
  {
    label: "Name A–Z",
    field: "name",
    direction: "asc",
  },
  {
    label: "Name Z–A",
    field: "name",
    direction: "desc",
  },
  {
    label: "Category A–Z",
    field: "category",
    direction: "asc",
  },
  {
    label: "Category Z–A",
    field: "category",
    direction: "desc",
  },
  {
    label: "Cost: Lowest first",
    field: "costPrice",
    direction: "asc",
  },
  {
    label: "Cost: Highest first",
    field: "costPrice",
    direction: "desc",
  },
  {
    label: "Price: Lowest first",
    field: "sellingPrice",
    direction: "asc",
  },
  {
    label: "Price: Highest first",
    field: "sellingPrice",
    direction: "desc",
  },
];

function SortIcon({
  active,
  direction,
}: {
  active: boolean;
  direction: SortDirection;
}) {
  if (!active) {
    return <ArrowUpDown className="ml-1 inline size-4 opacity-40" />;
  }

  return direction === "asc" ? (
    <ArrowUp className="ml-1 inline size-4" />
  ) : (
    <ArrowDown className="ml-1 inline size-4" />
  );
}

function SearchBox({
  value,
  onChange,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />

      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search product, category or barcode..."
        className="px-9"
        aria-label="Search products"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer"
          aria-label="Clear search"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

export default function ProductList() {
  const { data: products, isPending, error } = useProductsQuery();

  const { openEdit } = useProductModalActions();

  const [sortField, setSortField] = useState<SortField>("displayOrder");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const [showAll, setShowAll] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");

  const [searchQuery, setSearchQuery] = useState("");

  // Sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Search
  const searchTerms = useMemo(
    () => searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [searchQuery],
  );

  // Filter by category and search terms
  const matchedProducts = useMemo(() => {
    if (!products) return [];

    return products.filter((product) => {
      if (categoryFilter !== "All" && product.category !== categoryFilter) {
        return false;
      }

      const haystack = [product.name, product.category, product.barcode ?? ""]
        .join(" ")
        .toLowerCase();

      return searchTerms.every((term) => haystack.includes(term));
    });
  }, [products, categoryFilter, searchTerms]);

  // Count archived products
  const archivedCount = useMemo(
    () => matchedProducts.filter((product) => !product.isActive).length,
    [matchedProducts],
  );

  // Filter archived products and sort
  const sortedProducts = useMemo(() => {
    const result = matchedProducts.filter(
      (product) => showAll || product.isActive,
    );

    return result.sort((a, b) => {
      const valueA = a[sortField];
      const valueB = b[sortField];

      let comparison: number;

      if (typeof valueA === "number" && typeof valueB === "number") {
        comparison = valueA - valueB;
      } else {
        comparison = String(valueA).localeCompare(String(valueB));
      }

      if (comparison === 0) {
        return a.name.localeCompare(b.name) || a.id - b.id;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [matchedProducts, showAll, sortField, sortDirection]);

  if (isPending) {
    return <div>Loading products...</div>;
  }

  if (error) {
    return <div>Failed to load products.</div>;
  }

  const emptyMessage = searchQuery.trim()
    ? `No products match "${searchQuery.trim()}".`
    : "No products found.";

  // Reusable sortable table header
  const renderSortHeader = (label: string, field: SortField) => (
    <TableHead
      aria-sort={
        sortField === field
          ? sortDirection === "asc"
            ? "ascending"
            : "descending"
          : undefined
      }
    >
      <button
        type="button"
        onClick={() => handleSort(field)}
        className="flex cursor-pointer items-center whitespace-nowrap"
      >
        {label}
        <SortIcon active={sortField === field} direction={sortDirection} />
      </button>
    </TableHead>
  );

  return (
    <div className="@container flex flex-col gap-4">
      {/* Search */}
      <SearchBox
        value={searchQuery}
        onChange={setSearchQuery}
        className="mx-auto w-full @2xl:max-w-md"
      />

      {/* Desktop category filters */}
      <div className="hidden flex-wrap items-center gap-2 @2xl:flex">
        <Button
          size="sm"
          variant={categoryFilter === "All" ? "default" : "outline"}
          onClick={() => setCategoryFilter("All")}
          className="cursor-pointer"
        >
          All
        </Button>

        {CATEGORIES.map((category) => (
          <Button
            key={category}
            size="sm"
            variant={categoryFilter === category ? "default" : "outline"}
            onClick={() => setCategoryFilter(category)}
            className="cursor-pointer"
          >
            {category}
          </Button>
        ))}
      </div>

      {/* Mobile category and sorting */}
      <div className="grid grid-cols-2 gap-2 @2xl:hidden">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
          className="bg-background min-w-0 rounded-md border px-3 py-2 text-sm"
          aria-label="Filter by category"
        >
          <option value="All">All categories</option>

          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={`${sortField}-${sortDirection}`}
          onChange={(e) => {
            const option = SORT_OPTIONS.find(
              (option) =>
                `${option.field}-${option.direction}` === e.target.value,
            );

            if (!option) return;

            setSortField(option.field);
            setSortDirection(option.direction);
          }}
          className="bg-background min-w-0 rounded-md border px-3 py-2 text-sm"
          aria-label="Sort products"
        >
          {SORT_OPTIONS.map((option) => (
            <option
              key={`${option.field}-${option.direction}`}
              value={`${option.field}-${option.direction}`}
            >
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Product count and archive toggle */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          <span className="text-foreground font-semibold">
            {sortedProducts.length}
          </span>{" "}
          products
        </p>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAll((prev) => !prev)}
          className="cursor-pointer"
        >
          {showAll ? (
            "Show Active Only"
          ) : (
            <>
              Show All
              {archivedCount > 0 && (
                <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs">
                  +{archivedCount} archived
                </span>
              )}
            </>
          )}
        </Button>
      </div>

      {/* Empty state */}
      {!sortedProducts.length && (
        <div className="text-muted-foreground rounded-lg border border-dashed py-16 text-center text-sm">
          {emptyMessage}
        </div>
      )}

      {/* Desktop table */}
      {sortedProducts.length > 0 && (
        <div className="hidden overflow-hidden rounded-lg border @2xl:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                {renderSortHeader("Order", "displayOrder")}
                {renderSortHeader("Product Name", "name")}
                {renderSortHeader("Category", "category")}
                <TableHead>Barcode</TableHead>
                {renderSortHeader("Cost", "costPrice")}
                {renderSortHeader("Selling Price", "sellingPrice")}
                <TableHead className="text-center">Edit</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {sortedProducts.map((product) => (
                <TableRow
                  key={product.id}
                  onClick={() => openEdit(product)}
                  className={`hover:bg-muted/50 cursor-pointer ${
                    !product.isActive ? "opacity-50" : ""
                  }`}
                >
                  {/* Display order */}
                  <TableCell className="text-muted-foreground tabular-nums">
                    {product.displayOrder}
                  </TableCell>

                  {/* Product name */}
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span
                        className="max-w-64 truncate font-medium"
                        title={product.name}
                      >
                        {product.name}
                      </span>

                      {!product.isActive && (
                        <span className="text-muted-foreground rounded border px-1.5 py-0.5 text-xs">
                          Archived
                        </span>
                      )}
                    </div>

                    {product.comment && (
                      <p
                        className="text-muted-foreground mt-1 max-w-64 truncate text-xs"
                        title={product.comment}
                      >
                        {product.comment}
                      </p>
                    )}
                  </TableCell>

                  {/* Category */}
                  <TableCell>
                    <span className="bg-muted rounded-md px-2 py-1 text-xs">
                      {product.category || "Uncategorized"}
                    </span>
                  </TableCell>

                  {/* Barcode */}
                  <TableCell className="text-muted-foreground font-mono text-sm">
                    {product.barcode || "—"}
                  </TableCell>

                  {/* Prices */}
                  <TableCell className="tabular-nums">
                    ${product.costPrice.toFixed(2)}
                  </TableCell>

                  <TableCell className="font-medium tabular-nums">
                    ${product.sellingPrice.toFixed(2)}
                  </TableCell>

                  {/* Edit */}
                  <TableCell className="text-center">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="cursor-pointer"
                      aria-label={`Edit ${product.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(product);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Mobile cards */}
      <div className="flex flex-col gap-3 @2xl:hidden">
        {sortedProducts.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => openEdit(product)}
            className={`bg-card hover:bg-muted/50 flex w-full cursor-pointer flex-col gap-3 rounded-xl border p-4 text-left transition-colors ${
              !product.isActive ? "opacity-50" : ""
            }`}
          >
            {/* Product information */}
            <div className="flex w-full items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
                    #{product.displayOrder}
                  </span>

                  <span className="text-muted-foreground text-xs">
                    {product.category || "Uncategorized"}
                  </span>

                  {!product.isActive && (
                    <span className="rounded border px-1.5 py-0.5 text-xs">
                      Archived
                    </span>
                  )}
                </div>

                <p className="mt-1.5 font-semibold break-words">
                  {product.name}
                </p>
              </div>

              <Pencil className="text-muted-foreground mt-1 size-4 shrink-0" />
            </div>

            {/* Barcode */}
            {product.barcode && (
              <div className="text-muted-foreground flex items-center gap-2 text-xs">
                <Barcode className="size-4" />
                <span className="font-mono">{product.barcode}</span>
              </div>
            )}

            {/* Prices */}
            <div className="grid w-full grid-cols-2 gap-4 border-t pt-3">
              <div>
                <p className="text-muted-foreground text-xs">Cost Price</p>
                <p className="mt-0.5 font-medium tabular-nums">
                  ${product.costPrice.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-muted-foreground text-xs">Selling Price</p>
                <p className="mt-0.5 font-semibold tabular-nums">
                  ${product.sellingPrice.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Comment */}
            {product.comment && (
              <p className="text-muted-foreground line-clamp-2 text-xs">
                {product.comment}
              </p>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
