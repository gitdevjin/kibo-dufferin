import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET!;

type TokenPayload = {
  userId: number;
  name: string;
};

// Verify JWT
export function verifyToken(token: string): TokenPayload {
  const payload = jwt.verify(token, JWT_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof payload === "string" ||
    !Number.isInteger(payload.userId) ||
    typeof payload.name !== "string"
  ) {
    throw new Error("Invalid token");
  }

  return {
    userId: payload.userId,
    name: payload.name,
  };
}

// Authenticate user
export async function authenticate(req: NextRequest) {
  const auth = req.headers.get("authorization");

  if (!auth?.startsWith("Bearer ")) {
    return null;
  }

  let payload: TokenPayload;

  try {
    payload = verifyToken(auth.slice(7));
  } catch {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      id: payload.userId,
    },
    select: {
      id: true,
      name: true,
      role: true,
    },
  });

  return user;
}

// Require authenticated user
export async function requireAuth(req: NextRequest) {
  const user = await authenticate(req);

  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return {
    user,
    error: null,
  };
}

// Require manager permission
export async function requireManager(req: NextRequest) {
  const { user, error } = await requireAuth(req);

  if (error) {
    return {
      user: null,
      error,
    };
  }

  if (!user || user.role !== "MANAGER") {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Manager permission required" },
        { status: 403 },
      ),
    };
  }

  return {
    user,
    error: null,
  };
}
