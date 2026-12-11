import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { products, stores, syncLogs } from "@/db/schema";
import { getAdapter } from "@/lib/platforms";
import { PlatformApiError } from "@/lib/platforms/types";
import { PLATFORM_LABEL } from "@/lib/utils";

export const dynamic = "force-dynamic";

const schema = z.object({ storeId: z.string().optional() });

/** 商品同步：拉平台数据 → 按 platformProductId 幂等 upsert → 记录日志 */
export async function POST(request: Request) {
  const startedAt = Date.now();
  let platform = "unknown";

  try {
    const body = schema.parse(await request.json().catch(() => ({})));
    const db = await getDb();
    const allStores = await db.select().from(stores);
    const targets = body.storeId ? allStores.filter((s) => s.id === body.storeId) : allStores.filter((s) => s.status === "active");

    if (!targets.length) {
      return NextResponse.json({ success: false, message: "没有可同步的店铺" }, { status: 400 });
    }

    let created = 0;
    let updated = 0;

    for (const store of targets) {
      platform = store.platform;
      const adapter = getAdapter(store.platform);
      try {
        const result = await adapter.fetchProducts({
          appKey: process.env.TIKTOK_APP_KEY || "mock-app-key",
          appSecret: process.env.TIKTOK_APP_SECRET || "mock-app-secret",
          shopId: store.shopId,
          region: store.region,
        });

        for (const item of result.data) {
          const existing = await db
            .select({ id: products.id })
            .from(products)
            .where(and(eq(products.storeId, store.id), eq(products.platformProductId, item.platformProductId)))
            .limit(1);

          if (existing.length) {
            await db
              .update(products)
              .set({ ...item, updatedAt: new Date() })
              .where(eq(products.id, existing[0].id));
            updated += 1;
          } else {
            await db.insert(products).values({
              id: `prd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
              storeId: store.id,
              ...item,
              updatedAt: new Date(),
            });
            created += 1;
          }
        }

        await db
          .update(stores)
          .set({ lastSyncAt: new Date(), status: "active" })
          .where(eq(stores.id, store.id));

        await db.insert(syncLogs).values({
          id: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          platform: store.platform,
          action: "product_sync",
          status: "success",
          message: `${PLATFORM_LABEL[store.platform]} 同步完成：新增 ${created} 条，更新 ${updated} 条`,
          durationMs: Date.now() - startedAt,
          createdAt: new Date(),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "未知错误";
        const isRetryable = error instanceof PlatformApiError ? error.retryable : true;
        await db.insert(syncLogs).values({
          id: `log_${Date.now().toString(36)}`,
          platform: store.platform,
          action: "product_sync",
          status: isRetryable ? "warning" : "failed",
          message: `${store.name} 同步失败：${message}`,
          durationMs: Date.now() - startedAt,
          createdAt: new Date(),
        });
      }
    }

    return NextResponse.json({ success: true, created, updated, durationMs: Date.now() - startedAt });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ success: false, message: "同步失败" }, { status: 500 });
  }
}
