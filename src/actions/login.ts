"use server";

import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;

export async function login(name: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { name },
    select: {
      id: true,
      name: true,
      password: true,
      role: true,
    },
  });

  if (!user || user.password !== password) {
    throw new Error("Invalid credentials");
  }

  const token = jwt.sign(
    {
      userId: user.id,
      name: user.name,
    },
    JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: "30d",
    },
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
    },
  };
}
