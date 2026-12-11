import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { products, stores } from "@/db/schema";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  status: z.enum(["active", "paused", "error"]).optional(),
  name: z.string().min(2).optional(),
});

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = updateSchema.parse(await request.json());
    const db = await getDb();
    await db
      .update(stores)
      .set({ ...body, lastSyncAt: new Date() })
      .where(eq(stores.id, id));
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ success: false, message: "更新失败" }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const db = await getDb();
  await db.delete(products).where(eq(products.storeId, id));
  await db.delete(stores).where(eq(stores.id, id));
  return NextResponse.json({ success: true });
}
