import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireManager } from "@/lib/auth";
import { CATEGORIES } from "@/lib/const";
import { torontoToday, validDate } from "@/lib/statistics-overview";
import {
  calculateDailyReport, calculateReportSummary, calculateCategorySummaries,
  type ProductReport,
} from "@/lib/daily-report";

export async function GET(req: NextRequest) {
  try {
    const { error } = await requireManager(req);
    if (error) return error;

    const date = req.nextUrl.searchParams.get("date") ?? "";
    const today = torontoToday();
    if (!validDate(date) || date > today) {
      return NextResponse.json({error:"Choose a valid date no later than today."},{status:400});
    }
    const targetDate = new Date(date);
    const [products, weather] = await Promise.all([
      prisma.product.findMany({
        where: { OR: [{isActive:true}, {dailyCounts:{some:{date:targetDate}}}] },
        select: {
          id:true, name:true, category:true, displayOrder:true,
          dailyCounts:{
            where:{date:targetDate},
            select:{
              receivedQty:true, beforeDiscountQty:true, leftoverQty:true,
              costPrice:true, sellingPrice:true,
            },
          },
        },
      }),
      prisma.dailyWeather.findUnique({where:{date:targetDate}}),
    ]);
    const order = new Map<string,number>(CATEGORIES.map((c,i)=>[c,i]));
    products.sort((a,b) =>
      (order.get(a.category) ?? CATEGORIES.length) - (order.get(b.category) ?? CATEGORIES.length) ||
      a.category.localeCompare(b.category) || a.displayOrder - b.displayOrder ||
      a.name.localeCompare(b.name) || a.id - b.id
    );
    const rows: ProductReport[] = products.map(p => {
      const count = p.dailyCounts[0];
      return {
        productId:p.id, name:p.name, category:p.category || "Uncategorized", displayOrder:p.displayOrder,
        ...calculateDailyReport({
          receivedQty:count?.receivedQty ?? null,
          beforeDiscountQty:count?.beforeDiscountQty ?? null,
          leftoverQty:count?.leftoverQty ?? null,
          costPrice:count?.costPrice?.toNumber() ?? null,
          sellingPrice:count?.sellingPrice?.toNumber() ?? null,
        }),
      };
    });
    return NextResponse.json({
      date, weather:weather ? {...weather,date:weather.date.toISOString().slice(0,10)} : null,
      summary:calculateReportSummary(rows), categories:calculateCategorySummaries(rows),
      coverage:date === today ? "active-and-recorded" : "recorded-only",
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch {
    return NextResponse.json({error:"Failed to generate daily report"},{status:500});
  }
}
