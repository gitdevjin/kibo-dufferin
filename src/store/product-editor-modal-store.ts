"use client";

import { create } from "zustand";
import { devtools, combine } from "zustand/middleware";
import type { Product } from "@/types";

type EditMode = Omit<Product, "id"> & {
  isOpen: true;
  type: "Edit";
  productId: number;
};

type CreateMode = {
  isOpen: true;
  type: "Create";
};

type OpenState = CreateMode | EditMode;

type CloseState = {
  isOpen: false;
  type: "None";
};

type State = OpenState | CloseState;

const initialState = {
  isOpen: false,
  type: "None",
} as State;

const productEditorModalStore = create(
  devtools(
    combine(initialState, (set) => ({
      actions: {
        openCreate: () => {
          set({ isOpen: true, type: "Create" });
        },

        openEdit: (product: Product) => {
          const { id, ...rest } = product;

          set({
            isOpen: true,
            type: "Edit",
            productId: id,
            ...rest,
          });
        },

        close: () => {
          set({ isOpen: false, type: "None" } as CloseState);
        },
      },
    })),
    {
      name: "ProductEditorModalStore",
    },
  ),
);

export const useProductModalEditorState = () => {
  const isOpen = productEditorModalStore((store) => store.isOpen);
  const type = productEditorModalStore((store) => store.type);

  return { isOpen, type };
};

export const useProductModalActions = () => {
  return productEditorModalStore((store) => store.actions);
};

export const useProductEditorModalStore = () => {
  const store = productEditorModalStore();

  return store as typeof store & State;
};
