import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { contentItems } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await getDb();
  const data = await db.select().from(contentItems).orderBy(desc(contentItems.createdAt));
  return NextResponse.json({ data });
}

/** 标记内容已发布 */
export async function PATCH(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string };
    if (!id) return NextResponse.json({ success: false, message: "缺少 id" }, { status: 400 });
    const db = await getDb();
    await db.update(contentItems).set({ status: "published" }).where(eq(contentItems.id, id));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "操作失败" }, { status: 400 });
  }
}
