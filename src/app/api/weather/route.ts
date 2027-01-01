import { NextRequest, NextResponse } from "next/server";
import { fetchWeather, syncDailyWeather } from "@/lib/weather";
import { verifyToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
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

  try {
    const weather = await fetchWeather(date);

    if (!weather) {
      return NextResponse.json(
        { message: "No weather data available" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ...weather,
      date,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to fetch weather data" },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");

  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    verifyToken(auth.slice(7));
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const date = body?.date;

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

  try {
    const weather = await syncDailyWeather(date);

    if (!weather) {
      return NextResponse.json(
        { message: "Weather data unavailable" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ...weather,
      date,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to sync weather data" },
      { status: 500 },
    );
  }
}
