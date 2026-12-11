import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { syncLogs } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";
  const platform = searchParams.get("platform") || "";
  const limit = Math.min(200, Math.max(1, Number(searchParams.get("limit") || 100)));

  const db = await getDb();
  const conditions = [];
  if (status) conditions.push(eq(syncLogs.status, status));
  if (platform) conditions.push(eq(syncLogs.platform, platform));
  const where = conditions.length ? and(...conditions) : undefined;

  const data = await db
    .select()
    .from(syncLogs)
    .where(where)
    .orderBy(desc(syncLogs.createdAt))
    .limit(limit);

  return NextResponse.json({
    data,
    stats: {
      total: data.length,
      success: data.filter((l) => l.status === "success").length,
      warning: data.filter((l) => l.status === "warning").length,
      failed: data.filter((l) => l.status === "failed").length,
      avgDuration: data.length ? Math.round(data.reduce((s, l) => s + l.durationMs, 0) / data.length) : 0,
    },
  });
}
