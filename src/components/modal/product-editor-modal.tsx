"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useProductEditorModalStore } from "@/store/product-editor-modal-store";
import { useCreateProduct } from "@/hooks/mutations/product/use-create-product";
import { useUpdateProduct } from "@/hooks/mutations/product/use-update-product";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

const CATEGORIES = [
  "Sushi",
  "HotFood",
  "Kimbap",
  "Desserts",
  "Temaki",
  "Salads & Bowls",
  "Onigiri",
] as const;

export default function ProductEditorModal() {
  const store = useProductEditorModalStore();

  const [barcode, setBarcode] = useState("");
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [displayOrder, setDisplayOrder] = useState("");
  const [comment, setComment] = useState("");
  const [isActive, setIsActive] = useState(true);

  const { mutate: createProduct, isPending: isCreating } = useCreateProduct({
    onSuccess: () => {
      store.actions.close();
      toast.success("Product created successfully");
    },
    onError: (error) => {
      toast.error(error.message, { position: "top-center" });
    },
  });

  const { mutate: updateProduct, isPending: isUpdating } = useUpdateProduct({
    onSuccess: () => {
      store.actions.close();
      toast.success("Product updated successfully");
    },
    onError: (error) => {
      toast.error(error.message, { position: "top-center" });
    },
  });

  // Populate fields when editing
  useEffect(() => {
    if (!store.isOpen) return;

    if (store.type === "Edit") {
      setBarcode(store.barcode ?? "");
      setCategory(store.category);
      setName(store.name);
      setCostPrice(store.costPrice.toString());
      setSellingPrice(store.sellingPrice.toString());
      setDisplayOrder(store.displayOrder.toString());
      setComment(store.comment);
      setIsActive(store.isActive);
    } else {
      setBarcode("");
      setCategory("");
      setName("");
      setCostPrice("");
      setSellingPrice("");
      setDisplayOrder("");
      setComment("");
      setIsActive(true);
    }
  }, [store]);

  const isPending = isCreating || isUpdating;

  const handleSave = () => {
    if (!name.trim()) {
      toast.error("Product name is required", {
        position: "top-center",
      });
      return;
    }

    const pricePattern = /^\d{1,8}(\.\d{1,2})?$/;

    if (costPrice.trim() && !pricePattern.test(costPrice.trim())) {
      toast.error("Invalid cost price", {
        position: "top-center",
      });
      return;
    }

    if (sellingPrice.trim() && !pricePattern.test(sellingPrice.trim())) {
      toast.error("Invalid selling price", {
        position: "top-center",
      });
      return;
    }

    if (
      displayOrder.trim() &&
      (!/^\d+$/.test(displayOrder.trim()) || Number(displayOrder) > 2147483647)
    ) {
      toast.error("Display order must be a non-negative integer", {
        position: "top-center",
      });
      return;
    }

    const data = {
      barcode: barcode.trim() || null,
      name: name.trim(),
      category,
      costPrice: Number(costPrice),
      sellingPrice: Number(sellingPrice),
      displayOrder: Number(displayOrder),
      comment: comment.trim(),
    };

    if (store.type === "Create") {
      createProduct(data);
    } else if (store.type === "Edit") {
      updateProduct({
        id: store.productId,
        ...data,
        isActive,
      });
    }
  };

  return (
    <Dialog
      open={store.isOpen}
      onOpenChange={(open) => {
        if (!open && !isPending) store.actions.close();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
      >
        <DialogTitle className="text-center font-bold">
          {store.type} Product
        </DialogTitle>

        <div className="flex flex-col gap-4">
          {/* Product Name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="product-name">
              Product Name
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="product-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Salmon Sushi"
            />
          </div>

          {/* Barcode */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              type="text"
              inputMode="numeric"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Enter barcode (optional)"
            />
          </div>

          {/* Category */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="category" className="w-full">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Cost Price & Selling Price */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cost-price">Cost Price ($)</Label>
              <Input
                id="cost-price"
                inputMode="decimal"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="0.00"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="selling-price">Selling Price ($)</Label>
              <Input
                id="selling-price"
                inputMode="decimal"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Display Order */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="display-order">Display Order</Label>
            <Input
              id="display-order"
              inputMode="numeric"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              placeholder="0"
            />
            <p className="text-muted-foreground text-xs">
              Products with lower numbers appear first when counting.
            </p>
          </div>

          {/* Comment */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="comment">Comment</Label>
            <textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="bg-secondary min-h-20 resize-none rounded-lg p-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Add a comment..."
            />
          </div>

          {/* Active toggle — Edit mode only */}
          {store.type === "Edit" && (
            <div className="flex items-center justify-between rounded-lg border px-4 py-3">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="is-active" className="text-sm font-medium">
                  {isActive ? "Active" : "Archived"}
                </Label>
                <p className="text-muted-foreground text-xs">
                  {isActive
                    ? "Included in daily counting"
                    : "Excluded from daily counting"}
                </p>
              </div>

              <Switch
                id="is-active"
                checked={isActive}
                onCheckedChange={setIsActive}
                className="cursor-pointer"
              />
            </div>
          )}

          <Button
            onClick={handleSave}
            disabled={isPending}
            className="cursor-pointer"
          >
            {isPending
              ? "Saving..."
              : store.type === "Create"
                ? "Create Product"
                : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
