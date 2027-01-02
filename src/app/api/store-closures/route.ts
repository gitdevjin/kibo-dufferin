import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireManager } from "@/lib/auth";
import { validDate, dayMs } from "@/lib/statistics-overview";

function json(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(req: NextRequest) {
  const { error: denied } = await requireAuth(req);
  if (denied) return denied;
  const start = req.nextUrl.searchParams.get("start") ?? "";
  const end = req.nextUrl.searchParams.get("end") ?? start;
  if (!validDate(start) || !validDate(end) || end < start ||
    Date.parse(end) - Date.parse(start) >= 366 * dayMs)
    return json({error:"Invalid date range."},400);
  try {
    const rows = await prisma.storeClosure.findMany({
      where:{date:{gte:new Date(start), lte:new Date(end)}},orderBy:{date:"asc"},
      select:{id:true,date:true,reason:true},
    });
    return json(rows.map(r => ({...r,date:r.date.toISOString().slice(0,10)})));
  } catch { return json({error:"Could not check the store calendar."},500); }
}

async function change(req: NextRequest, reopen: boolean) {
  const { error: denied } = await requireManager(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  if (typeof body?.date !== "string" || !validDate(body.date))
    return json({error:"Invalid date."},400);
  const date = new Date(body.date);
  try {
    if (reopen) {
      if (!Number.isSafeInteger(body.id)) return json({error:"Closure ID required."},400);
      const result = await prisma.storeClosure.deleteMany({where:{id:body.id,date}});
      return result.count ? json({ok:true}) : json({error:"Calendar changed. Refresh and try again."},409);
    }
    const reason = body.reason ?? "";
    if (typeof reason !== "string" || reason.length > 120)
      return json({error:"Reason must be at most 120 characters."},400);
    return await prisma.$transaction(async tx => {
      if (await tx.dailyCount.findFirst({where:{date},select:{id:true}}))
        return json({error:"Counts already exist for this date. No changes made."},409);
      await tx.storeClosure.create({data:{date,reason:reason.trim()}});
      return json({ok:true},201);
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2034")
      return json({error:"Another update occurred. Refresh the calendar and retry."},409);
    if (error instanceof Error && /COUNT_EXISTS|unique constraint|P2002/i.test(error.message))
      return json({error:"This date already has counts or a closure."},409);
    return json({error:"Could not change the calendar. Refresh and check the date."},500);
  }
}

export const POST = (req: NextRequest) => change(req,false);
export const DELETE = (req: NextRequest) => change(req,true);
