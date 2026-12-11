import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { syncLogs, stores } from "@/db/schema";
import { getAdapter } from "@/lib/platforms";
import { PLATFORM_LABEL } from "@/lib/utils";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  platform: z.enum(["tiktok", "amazon", "independent"]),
  authCode: z.string().min(6, "授权码至少 6 位"),
  name: z.string().min(2, "店铺名称至少 2 个字符").optional(),
});

export async function GET() {
  const db = await getDb();
  const data = await db.select().from(stores);
  return NextResponse.json({
    data,
    counts: {
      all: data.length,
      active: data.filter((s) => s.status === "active").length,
      error: data.filter((s) => s.status === "error").length,
    },
  });
}

/** 模拟 OAuth 授权建店：调用平台适配器换取 token，再落库 */
export async function POST(request: Request) {
  try {
    const body = createSchema.parse(await request.json());
    const adapter = getAdapter(body.platform);
    const auth = await adapter.authorize(body.authCode);

    const db = await getDb();
    const id = `st_${Date.now().toString(36)}`;
    await db.insert(stores).values({
      id,
      platform: body.platform,
      name: body.name || auth.shopName,
      shopId: auth.shopId,
      region: "美国",
      status: "active",
      tokenMasked: `****${auth.accessToken.slice(-4)}`,
      lastSyncAt: new Date(),
      createdAt: new Date(),
    });
    await db.insert(syncLogs).values({
      id: `log_${Date.now().toString(36)}`,
      platform: body.platform,
      action: "auth",
      status: "success",
      message: `${PLATFORM_LABEL[body.platform]} 店铺授权成功：${auth.shopId}`,
      durationMs: 320,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true, data: { id, shopId: auth.shopId } }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, message: error.issues[0].message }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "授权失败";
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
