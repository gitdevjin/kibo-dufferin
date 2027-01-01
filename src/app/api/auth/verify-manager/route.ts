import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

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

  if (typeof body?.password !== "string" || !body.password) {
    return NextResponse.json(
      { error: "Password is required" },
      { status: 400 },
    );
  }

  if (body.password !== process.env.MANAGER_PASSWORD) {
    return NextResponse.json(
      { error: "Incorrect manager password" },
      { status: 403 },
    );
  }

  return NextResponse.json({ success: true });
}
