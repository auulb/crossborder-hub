import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { contentItems, syncLogs } from "@/db/schema";
import { generateContent } from "@/lib/ai";

export const dynamic = "force-dynamic";

const schema = z.object({
  productTitle: z.string().min(2, "请选择或输入商品名称"),
  platform: z.enum(["tiktok", "instagram", "facebook"]),
  contentType: z.enum(["短视频脚本", "图文笔记", "广告文案"]),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const content = generateContent(body);

    const db = await getDb();
    const id = `cnt_${Date.now().toString(36)}`;
    await db.insert(contentItems).values({
      id,
      productTitle: body.productTitle,
      platform: body.platform,
      contentType: body.contentType,
      content,
      status: "draft",
      createdAt: new Date(),
    });
    await db.insert(syncLogs).values({
      id: `log_${Date.now().toString(36)}`,
      platform: body.platform === "tiktok" ? "tiktok" : "independent",
      action: "content",
      status: "success",
      message: `AI 生成${body.contentType}：${body.productTitle.slice(0, 20)}`,
      durationMs: 180,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true, data: { id, content } }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, message: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ success: false, message: "生成失败" }, { status: 500 });
  }
}
