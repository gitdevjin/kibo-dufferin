import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CATEGORIES } from "@/lib/const";

import {
  calculateDailyReport,
  calculateReportSummary,
  calculateCategorySummaries,
} from "@/lib/daily-report";

import type { ProductReport } from "@/lib/daily-report";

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

export async function GET(req: NextRequest) {
  // Verify login
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Verify manager password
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

  // Validate date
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

  const today = getToday();

  if (date > today) {
    return NextResponse.json(
      { error: "Cannot generate future reports" },
      { status: 400 },
    );
  }

  try {
    // Retrieve products, daily counts and weather
    const [products, weather] = await Promise.all([
      prisma.product.findMany({
        where: {
          OR: [
            {
              isActive: true,
            },
            {
              dailyCounts: {
                some: {
                  date: targetDate,
                },
              },
            },
          ],
        },
        select: {
          id: true,
          name: true,
          category: true,
          displayOrder: true,

          dailyCounts: {
            where: {
              date: targetDate,
            },
            select: {
              receivedQty: true,
              beforeDiscountQty: true,
              leftoverQty: true,
              costPrice: true,
              sellingPrice: true,
            },
          },
        },
      }),

      prisma.dailyWeather.findUnique({
        where: {
          date: targetDate,
        },
      }),
    ]);

    // Category display order
    const categoryOrder = new Map<string, number>(
      CATEGORIES.map((category, index) => [category, index]),
    );

    // Sort products
    products.sort((a, b) => {
      const categoryA = categoryOrder.get(a.category) ?? CATEGORIES.length;

      const categoryB = categoryOrder.get(b.category) ?? CATEGORIES.length;

      return (
        categoryA - categoryB ||
        a.category.localeCompare(b.category) ||
        a.displayOrder - b.displayOrder ||
        a.name.localeCompare(b.name) ||
        a.id - b.id
      );
    });

    // Calculate individual product reports
    const productReports: ProductReport[] = products.map((product) => {
      const count = product.dailyCounts[0];

      const report = calculateDailyReport({
        receivedQty: count?.receivedQty ?? null,

        beforeDiscountQty: count?.beforeDiscountQty ?? null,

        leftoverQty: count?.leftoverQty ?? null,

        costPrice: count?.costPrice?.toNumber() ?? null,

        sellingPrice: count?.sellingPrice?.toNumber() ?? null,
      });

      return {
        productId: product.id,
        name: product.name,
        category: product.category || "Uncategorized",
        displayOrder: product.displayOrder,
        ...report,
      };
    });

    // Overall daily summary
    const summary = calculateReportSummary(productReports);

    // Category summaries
    const categories = calculateCategorySummaries(productReports);

    // Return complete daily report
    return NextResponse.json(
      {
        date,

        weather: weather
          ? {
              ...weather,
              date: weather.date.toISOString().slice(0, 10),
            }
          : null,

        summary,

        categories,

        coverage: date === today ? "active-and-recorded" : "recorded-only",
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("Failed to generate daily report:", error);

    return NextResponse.json(
      { error: "Failed to generate daily report" },
      { status: 500 },
    );
  }
}
