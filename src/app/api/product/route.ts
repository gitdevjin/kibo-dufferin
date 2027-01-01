import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import type { CreateProductInput, UpdateProductInput } from "@/types";

function authenticate(req: NextRequest) {
  const auth = req.headers.get("authorization");

  if (!auth?.startsWith("Bearer ")) return false;

  try {
    verifyToken(auth.slice(7));
    return true;
  } catch {
    return false;
  }
}

function serializeProduct<
  T extends {
    costPrice: { toNumber(): number };
    sellingPrice: { toNumber(): number };
  },
>(product: T) {
  return {
    ...product,
    costPrice: product.costPrice.toNumber(),
    sellingPrice: product.sellingPrice.toNumber(),
  };
}

// Create product
export async function POST(req: NextRequest) {
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const {
    barcode,
    name,
    category,
    costPrice,
    sellingPrice,
    comment,
    displayOrder,
  }: CreateProductInput = await req.json();

  if (!name?.trim()) {
    return NextResponse.json(
      { error: "Missing product name" },
      { status: 400 },
    );
  }

  const product = await prisma.product.create({
    data: {
      name: name.trim(),
      barcode: barcode?.trim() || null,
      category: category ?? "",
      costPrice: costPrice ?? 0,
      sellingPrice: sellingPrice ?? 0,
      comment: comment ?? "",
      displayOrder: displayOrder ?? 0,
    },
  });

  return NextResponse.json(serializeProduct(product), { status: 201 });
}

// Get products
export async function GET(req: NextRequest) {
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const products = await prisma.product.findMany({
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }, { id: "asc" }],
  });

  return NextResponse.json(products.map(serializeProduct));
}

// Update product
export async function PATCH(req: NextRequest) {
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const {
    id,
    barcode,
    name,
    category,
    costPrice,
    sellingPrice,
    comment,
    displayOrder,
    isActive,
  }: UpdateProductInput & { id: number } = await req.json();

  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }

  if (name !== undefined && !name.trim()) {
    return NextResponse.json(
      { error: "Product name cannot be empty" },
      { status: 400 },
    );
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      name: name?.trim(),
      barcode: barcode === undefined ? undefined : barcode?.trim() || null,
      category,
      costPrice,
      sellingPrice,
      comment,
      displayOrder,
      isActive,
    },
  });

  return NextResponse.json(serializeProduct(product));
}
