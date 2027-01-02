import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { torontoToday, validDate } from "@/lib/statistics-overview";
import type { UpsertDailyCountInput } from "@/types";

const dailyCountSelect = {
  id: true, date: true, productId: true,
  receivedQty: true, beforeDiscountQty: true, leftoverQty: true,
  createdAt: true, updatedAt: true,
} as const;

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(req: NextRequest) {
  const { error } = await requireAuth(req);
  if (error) return error;

  const date = req.nextUrl.searchParams.get("date") ?? "";
  if (!validDate(date)) return json({ error: "Invalid date" }, 400);

  const counts = await prisma.dailyCount.findMany({
    where: { date: new Date(date) },
    select: dailyCountSelect,
  });
  return json(counts.map(count => ({ ...count, date })));
}

export async function PUT(req: NextRequest) {
  const { user, error } = await requireAuth(req);
  if (error) return error;
  if (!user) return json({ error: "Unauthorized" }, 401);

  const body: UpsertDailyCountInput | null = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "Invalid request" }, 400);
  const { productId, date, mode, qty } = body;
  if (!Number.isInteger(productId) || productId <= 0 || productId > 2147483647)
    return json({ error: "Invalid product ID" }, 400);
  if (typeof date !== "string" || !validDate(date))
    return json({ error: "Invalid date" }, 400);
  if (!["morning", "beforeDiscount", "leftover"].includes(mode))
    return json({ error: "Invalid count mode" }, 400);
  if (!Number.isInteger(qty) || qty < 0 || qty > 2147483647)
    return json({ error: "Invalid quantity" }, 400);

  const today = torontoToday();
  if (date > today) return json({ error: "Cannot edit future records" }, 400);
  if (date < today && user.role !== "MANAGER")
    return json({ error: "Only managers can edit past dates." }, 403);

  const targetDate = new Date(date);
  const data = {
    morning: { receivedQty: qty },
    beforeDiscount: { beforeDiscountQty: qty },
    leftover: { leftoverQty: qty },
  }[mode];

  try {
    return await prisma.$transaction(async tx => {
      const closed = await tx.storeClosure.findUnique({
        where: { date: targetDate }, select: { id: true },
      });
      if (closed) return json({ error: "Store closed on this date." }, 409);

      const product = await tx.product.findUnique({
        where: { id: productId }, select: { costPrice: true, sellingPrice: true },
      });
      if (!product) return json({ error: "Product not found" }, 404);

      const count = await tx.dailyCount.upsert({
        where: { date_productId: { date: targetDate, productId } },
        create: {
          date: targetDate, productId,
          costPrice: date === today ? product.costPrice : null,
          sellingPrice: date === today ? product.sellingPrice : null,
          ...data,
        },
        update: data,
        select: dailyCountSelect,
      });
      return json({ ...count, date });
    }, { isolationLevel: "Serializable" });
  } catch (err) {
    if (err instanceof Error && err.message.includes("STORE_CLOSED"))
      return json({ error: "Store closed on this date." }, 409);
    if (err && typeof err === "object" && "code" in err && err.code === "P2034")
      return json({ error: "Another update occurred. Check the date and retry." }, 409);
    console.error("Failed to save daily count", err);
    return json({ error: "Unable to save count." }, 500);
  }
}
