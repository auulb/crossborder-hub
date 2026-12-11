import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { orders, stores } from "@/db/schema";
import { getAdapter } from "@/lib/platforms";
import { PLATFORM_LABEL } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const shipSchema = z.object({
  action: z.literal("ship"),
  logisticsCompany: z.string().min(1, "请选择物流公司"),
  trackingNo: z.string().min(6, "运单号至少 6 位"),
});

/** 发货：先调用平台物流接口，成功后更新本地订单状态 */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = shipSchema.parse(await request.json());
    const db = await getDb();

    const rows = await db
      .select({ order: orders, store: stores })
      .from(orders)
      .leftJoin(stores, eq(orders.storeId, stores.id))
      .where(eq(orders.id, id))
      .limit(1);

    if (!rows.length) return NextResponse.json({ success: false, message: "订单不存在" }, { status: 404 });
    const { order, store } = rows[0];
    if (order.status === "shipped" || order.status === "completed") {
      return NextResponse.json({ success: false, message: "该订单已发货" }, { status: 400 });
    }

    if (store) {
      const adapter = getAdapter(store.platform);
      await adapter.shipOrder(order.platformOrderId, body.logisticsCompany, body.trackingNo);
    }

    await db
      .update(orders)
      .set({
        status: "shipped",
        logisticsCompany: body.logisticsCompany,
        trackingNo: body.trackingNo,
      })
      .where(eq(orders.id, id));

    return NextResponse.json({
      success: true,
      message: `已通过 ${store ? PLATFORM_LABEL[store.platform] : "平台"} 物流接口发货`,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ success: false, message: "发货失败，请稍后重试" }, { status: 500 });
  }
}
