import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { syncMissingWeather } from "@/lib/weather";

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

  try {
    const result = await syncMissingWeather(7);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Weather sync failed:", error);

    return NextResponse.json(
      { error: "Failed to sync weather data" },
      { status: 500 },
    );
  }
}
