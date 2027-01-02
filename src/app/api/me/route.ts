import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const { user, error } = await requireAuth(req);

    if (error) return error;

    return NextResponse.json(user, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Failed to fetch session:", error);

    return NextResponse.json(
      { error: "Failed to fetch session" },
      { status: 500 },
    );
  }
}
