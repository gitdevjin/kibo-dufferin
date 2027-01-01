import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import type { UpsertDailyCountInput } from "@/types";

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

function getToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

const dailyCountSelect = {
  id: true,
  date: true,
  productId: true,
  receivedQty: true,
  beforeDiscountQty: true,
  leftoverQty: true,
  createdAt: true,
  updatedAt: true,
} as const;

// Get daily counts
export async function GET(req: NextRequest) {
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const date = req.nextUrl.searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  const targetDate = new Date(date);

  if (
    Number.isNaN(targetDate.getTime()) ||
    targetDate.toISOString().slice(0, 10) !== date
  ) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  const dailyCounts = await prisma.dailyCount.findMany({
    where: {
      date: targetDate,
    },
    select: dailyCountSelect,
  });

  return NextResponse.json(
    dailyCounts.map((count) => ({
      ...count,
      date: count.date.toISOString().slice(0, 10),
    })),
  );
}

// Create or update daily count
export async function PUT(req: NextRequest) {
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { productId, date, mode, qty }: UpsertDailyCountInput =
    await req.json();

  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  const targetDate = new Date(date);

  if (
    Number.isNaN(targetDate.getTime()) ||
    targetDate.toISOString().slice(0, 10) !== date
  ) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  if (!["morning", "beforeDiscount", "leftover"].includes(mode)) {
    return NextResponse.json({ error: "Invalid count mode" }, { status: 400 });
  }

  if (!Number.isInteger(qty) || qty < 0) {
    return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
  }

  // Get today's date in Toronto
  const today = getToday();

  // Prevent editing future records
  if (date > today) {
    return NextResponse.json(
      { error: "Cannot edit future records" },
      { status: 400 },
    );
  }

  // Require manager password for historical records
  if (date < today) {
    const managerPassword = req.headers.get("x-manager-password");

    if (
      !process.env.MANAGER_PASSWORD ||
      managerPassword !== process.env.MANAGER_PASSWORD
    ) {
      return NextResponse.json(
        { error: "Manager authorization required" },
        { status: 403 },
      );
    }
  }

  // Select the appropriate quantity field
  const data = {
    morning: { receivedQty: qty },
    beforeDiscount: { beforeDiscountQty: qty },
    leftover: { leftoverQty: qty },
  }[mode];

  // Create or update daily count
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      costPrice: true,
      sellingPrice: true,
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  // Save quantity and preserve historical prices
  const dailyCount = await prisma.dailyCount.upsert({
    where: {
      date_productId: {
        date: targetDate,
        productId,
      },
    },
    create: {
      date: targetDate,
      productId,
      costPrice: date === today ? product.costPrice : null,
      sellingPrice: date === today ? product.sellingPrice : null,
      ...data,
    },
    update: data,
    select: dailyCountSelect,
  });

  return NextResponse.json({
    ...dailyCount,
    date: dailyCount.date.toISOString().slice(0, 10),
  });
}
