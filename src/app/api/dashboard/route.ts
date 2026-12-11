import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders, products, stores, syncLogs } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await getDb();
  const [allStores, allProducts, allOrders, allLogs] = await Promise.all([
    db.select().from(stores),
    db.select().from(products),
    db.select().from(orders),
    db.select().from(syncLogs),
  ]);

  const validOrders = allOrders.filter((o) => o.status !== "cancelled");
  const gmv = validOrders.reduce((sum, o) => sum + o.amount, 0);
  const avgOrderValue = validOrders.length ? gmv / validOrders.length : 0;

  // 近 7 日订单趋势
  const trend = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - i));
    const nextDay = new Date(day.getTime() + 86_400_000);
    const dayOrders = validOrders.filter((o) => {
      const time = new Date(o.createdAt).getTime();
      return time >= day.getTime() && time < nextDay.getTime();
    });
    return {
      date: `${day.getMonth() + 1}/${day.getDate()}`,
      orders: dayOrders.length,
      gmv: Math.round(dayOrders.reduce((s, o) => s + o.amount, 0) * 100) / 100,
    };
  });

  // 各平台 GMV 占比
  const storeMap = new Map(allStores.map((s) => [s.id, s.platform]));
  const platformMap = new Map<string, { orders: number; gmv: number }>();
  for (const order of validOrders) {
    const platform = storeMap.get(order.storeId) ?? "unknown";
    const current = platformMap.get(platform) ?? { orders: 0, gmv: 0 };
    platformMap.set(platform, {
      orders: current.orders + 1,
      gmv: current.gmv + order.amount,
    });
  }
  const platformStats = ["tiktok", "amazon", "independent"].map((p) => ({
    platform: p,
    ...(platformMap.get(p) ?? { orders: 0, gmv: 0 }),
  }));

  return NextResponse.json({
    summary: {
      stores: allStores.length,
      activeStores: allStores.filter((s) => s.status === "active").length,
      products: allProducts.length,
      orders: validOrders.length,
      gmv: Math.round(gmv * 100) / 100,
      avgOrderValue: Math.round(avgOrderValue * 100) / 100,
      pendingOrders: allOrders.filter((o) => o.status === "pending").length,
      lowStockProducts: allProducts.filter((p) => p.stock < 30).length,
      successRate: allLogs.length
        ? Math.round((allLogs.filter((l) => l.status === "success").length / allLogs.length) * 100)
        : 0,
    },
    trend,
    platformStats,
    recentOrders: [...allOrders]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 6)
      .map((o) => ({ ...o, storeName: allStores.find((s) => s.id === o.storeId)?.name ?? "未知店铺" })),
    recentLogs: [...allLogs]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5),
  });
}
