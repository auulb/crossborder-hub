import { and, desc, eq, like } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders, stores, syncLogs } from "@/db/schema";
import { getAdapter } from "@/lib/platforms";
import { PLATFORM_LABEL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";
  const storeId = searchParams.get("storeId") || "";
  const keyword = searchParams.get("q") || "";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || 12)));

  const db = await getDb();
  const conditions = [];
  if (status) conditions.push(eq(orders.status, status));
  if (storeId) conditions.push(eq(orders.storeId, storeId));
  if (keyword) conditions.push(like(orders.customer, `%${keyword}%`));
  const where = conditions.length ? and(...conditions) : undefined;

  const all = await db
    .select({ order: orders, storeName: stores.name, platform: stores.platform })
    .from(orders)
    .leftJoin(stores, eq(orders.storeId, stores.id))
    .where(where)
    .orderBy(desc(orders.createdAt));

  return NextResponse.json({
    data: all.slice((page - 1) * pageSize, page * pageSize),
    total: all.length,
    page,
    pageSize,
    pageCount: Math.ceil(all.length / pageSize),
  });
}

/** 订单同步：对接平台订单 API，幂等写入本地订单表 */
export async function POST() {
  const db = await getDb();
  const allStores = await db.select().from(stores);
  const targets = allStores.filter((s) => s.status === "active");
  let created = 0;

  for (const store of targets) {
    try {
      const adapter = getAdapter(store.platform);
      const result = await adapter.fetchOrders({
        appKey: "mock-app-key",
        appSecret: "mock-app-secret",
        shopId: store.shopId,
        region: store.region,
      });

      for (const item of result.data) {
        const exists = await db
          .select({ id: orders.id })
          .from(orders)
          .where(eq(orders.platformOrderId, item.platformOrderId))
          .limit(1);
        if (exists.length) continue;

        await db.insert(orders).values({
          id: `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          storeId: store.id,
          ...item,
          createdAt: new Date(item.purchasedAt),
        });
        created += 1;
      }

      await db.insert(syncLogs).values({
        id: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        platform: store.platform,
        action: "order_sync",
        status: "success",
        message: `${PLATFORM_LABEL[store.platform]} 订单同步完成：新增 ${result.total} 笔`,
        durationMs: result.durationMs,
        createdAt: new Date(),
      });
    } catch {
      await db.insert(syncLogs).values({
        id: `log_${Date.now().toString(36)}`,
        platform: store.platform,
        action: "order_sync",
        status: "warning",
        message: `${store.name} 订单同步失败，将在下次重试`,
        durationMs: 0,
        createdAt: new Date(),
      });
    }
  }

  return NextResponse.json({ success: true, created });
}
