import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CATEGORIES } from "@/lib/const";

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

export async function GET(req: NextRequest) {
  // Verify authentication
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Retrieve starting date
  const startDate = req.nextUrl.searchParams.get("startDate");

  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return NextResponse.json({ error: "Invalid start date" }, { status: 400 });
  }

  const start = new Date(`${startDate}T00:00:00Z`);

  if (
    Number.isNaN(start.getTime()) ||
    start.toISOString().slice(0, 10) !== startDate
  ) {
    return NextResponse.json({ error: "Invalid start date" }, { status: 400 });
  }

  // Week must start on Monday
  if (start.getUTCDay() !== 1) {
    return NextResponse.json(
      { error: "Start date must be a Monday" },
      { status: 400 },
    );
  }

  // Calculate Sunday
  const end = new Date(start);

  end.setUTCDate(end.getUTCDate() + 6);

  try {
    const [products, weather] = await Promise.all([
      // Fetch products and their weekly counts
      prisma.product.findMany({
        where: {
          OR: [
            {
              isActive: true,
            },
            {
              dailyCounts: {
                some: {
                  date: {
                    gte: start,
                    lte: end,
                  },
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
          isActive: true,

          dailyCounts: {
            where: {
              date: {
                gte: start,
                lte: end,
              },
            },

            select: {
              date: true,
              receivedQty: true,
              beforeDiscountQty: true,
              leftoverQty: true,
            },

            orderBy: {
              date: "asc",
            },
          },
        },
      }),

      // Fetch weekly weather
      prisma.dailyWeather.findMany({
        where: {
          date: {
            gte: start,
            lte: end,
          },
        },

        select: {
          date: true,
          temperatureMax: true,
          temperatureMin: true,
          temperatureMean: true,
          precipitation: true,
          snowfall: true,
        },

        orderBy: {
          date: "asc",
        },
      }),
    ]);

    // Category order
    const categoryOrder = new Map<string, number>(
      CATEGORIES.map((category, index) => [category, index]),
    );

    // Sort by category, display order and name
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

    return NextResponse.json({
      startDate: start.toISOString().slice(0, 10),

      endDate: end.toISOString().slice(0, 10),

      products: products.map((product) => ({
        ...product,

        category: product.category || "Uncategorized",

        dailyCounts: product.dailyCounts.map((count) => ({
          ...count,
          date: count.date.toISOString().slice(0, 10),
        })),
      })),

      weather: weather.map((day) => ({
        ...day,
        date: day.date.toISOString().slice(0, 10),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch weekly counts:", error);

    return NextResponse.json(
      { error: "Failed to fetch weekly counts" },
      { status: 500 },
    );
  }
}
