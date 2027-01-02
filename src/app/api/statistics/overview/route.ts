import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireManager } from "@/lib/auth";
import { calculateDailyReport, calculateReportSummary, type ProductReport } from "@/lib/daily-report";
import { range, summarize, torontoToday, type Count } from "@/lib/statistics-overview";


function financial(rows: Count[]) {
  const reports: ProductReport[] = rows.map(({productId, name, category, displayOrder, ...input}) => ({
    productId, name, category, displayOrder,
    ...calculateDailyReport(input),
  }));
  return calculateReportSummary(reports);
}

export async function GET(req: NextRequest) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  const { error } = await requireManager(req);
  if (error) return error;

  const params = req.nextUrl.searchParams;
  const today = torontoToday();
  const window = range(params.get("start") ?? "", params.get("end") ?? "", today);
  if (!window) return fail("Choose 1–366 days ending no later than today.", 400);

  try {
    const select = { id: true, name: true, category: true, displayOrder: true } as const;
    const closures = new Set<string>((await prisma.storeClosure.findMany({
      where:{date:{gte:new Date(window.previousStart),lte:new Date(window.end)}},
      select:{date:true},
    })).map(row=>row.date.toISOString().slice(0,10)));
    const counts = await prisma.dailyCount.findMany({
      where: { date: { gte: new Date(window.previousStart), lte: new Date(window.end) } },
      select: {
        date: true, receivedQty: true, beforeDiscountQty: true, leftoverQty: true,
        costPrice: true, sellingPrice: true, product: { select },
      },
    });
    const byDate = new Map<string, Count[]>();
    for (const count of counts) {
      const date = count.date.toISOString().slice(0, 10);
      const rows = byDate.get(date) ?? [];
      const p = count.product;
      rows.push({
        productId: p.id, name: p.name, category: p.category || "Uncategorized",
        displayOrder: p.displayOrder, receivedQty: count.receivedQty,
        beforeDiscountQty: count.beforeDiscountQty, leftoverQty: count.leftoverQty,
        costPrice: count.costPrice?.toNumber() ?? null,
        sellingPrice: count.sellingPrice?.toNumber() ?? null,
      });
      byDate.set(date, rows);
    }
    if (window.end === today && !closures.has(today)) {
      const active = await prisma.product.findMany({ where: { isActive: true }, select });
      const rows = byDate.get(today) ?? [];
      const recorded = new Set(rows.map(r => r.productId));
      for (const p of active) {
        if (!recorded.has(p.id)) rows.push({
          productId: p.id, name: p.name, category: p.category || "Uncategorized",
          displayOrder: p.displayOrder, receivedQty: null, beforeDiscountQty: null,
          leftoverQty: null, costPrice: null, sellingPrice: null,
        });
      }
      byDate.set(today, rows);
    }
    const readings = await prisma.dailyWeather.findMany({
      where: { date: { gte: new Date(window.start), lte: new Date(window.end) } },
      select: { date: true, temperatureMean: true, precipitation: true, snowfall: true },
    });
    const weather = new Map(readings.map(({ date, ...reading }) =>
      [date.toISOString().slice(0, 10), reading] as const));
    const current = summarize(window.start, window.days, byDate, financial, weather, closures);
    const { start, end, days, metrics, covered, partial, excluded } =
      summarize(window.previousStart, window.days, byDate, financial, undefined, closures);
    return NextResponse.json({ current, previous: { start, end, days, metrics, covered, partial, excluded } },
      { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return fail("Unable to calculate statistics.", 500);
  }
}
