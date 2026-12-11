import { and, desc, eq, like, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { products, stores } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const storeId = searchParams.get("storeId") || "";
  const status = searchParams.get("status") || "";
  const keyword = searchParams.get("q") || "";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || 12)));

  const db = await getDb();
  const conditions = [];
  if (storeId) conditions.push(eq(products.storeId, storeId));
  if (status) conditions.push(eq(products.status, status));
  if (keyword) {
    const pattern = `%${keyword}%`;
    conditions.push(or(like(products.title, pattern), like(products.sku, pattern)));
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const all = await db
    .select({
      product: products,
      storeName: stores.name,
      platform: stores.platform,
    })
    .from(products)
    .leftJoin(stores, eq(products.storeId, stores.id))
    .where(where)
    .orderBy(desc(products.updatedAt));

  const total = all.length;
  return NextResponse.json({
    data: all.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  });
}
