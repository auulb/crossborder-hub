/**
 * 社媒内容生成器（AI 辅助编码场景）
 * 当前使用结构化模板模拟 LLM 输出；接入真实模型时只需替换 generate() 实现，
 * 例如调用 OpenAI / 通义千问 API，业务层无需改动。
 */

export type ContentPlatform = "tiktok" | "instagram" | "facebook";
export type ContentType = "短视频脚本" | "图文笔记" | "广告文案";

interface GenerateInput {
  productTitle: string;
  platform: ContentPlatform;
  contentType: ContentType;
  language?: "zh" | "en";
}

const hookTemplates = [
  "还在为{痛点}发愁？这个{产品}一秒解决。",
  "别再乱买了！{产品}才是真正的效率神器。",
  "3 秒告诉你，为什么海外博主都在用{产品}。",
];

const painPoints: Record<string, string> = {
  Storage: "桌面乱糟糟",
  Kitchen: "厨房台面不够用",
  Bedding: "睡醒脖子酸",
  Cleaning: "缝隙刷不干净",
  Lighting: "夜里开灯太刺眼",
  Decor: "家里没氛围感",
};

function detectCategory(title: string): string {
  const lower = title.toLowerCase();
  if (/storage|organizer|bag|basket/.test(lower)) return "Storage";
  if (/kitchen|tumbler|glove|mug/.test(lower)) return "Kitchen";
  if (/pillow|blanket|bedding/.test(lower)) return "Bedding";
  if (/clean|brush|mop|mat/.test(lower)) return "Cleaning";
  if (/light|lamp|candle/.test(lower)) return "Lighting";
  return "Decor";
}

export function generateContent(input: GenerateInput): string {
  const { productTitle, platform, contentType } = input;
  const category = detectCategory(productTitle);
  const pain = painPoints[category];
  const hook = hookTemplates[category.length % hookTemplates.length].replace("{痛点}", pain).replace("{产品}", productTitle);

  if (contentType === "短视频脚本") {
    return [
      `【开头 0-3 秒】镜头特写：${pain}。口播：「${hook}」`,
      `【中段 3-15 秒】展示 ${productTitle} 的材质、使用过程和前后对比；字幕强调 3 个核心卖点：易用、耐用、高颜值。`,
      `【结尾 15-20 秒】口播：「链接已放在${platform === "tiktok" ? "小黄车" : "主页"}，限时优惠别错过！」+ 引导关注。`,
    ].join("\n");
  }

  if (contentType === "图文笔记") {
    return [
      `标题：${productTitle} 真的救了我的日常 ✨`,
      ``,
      `正文：最近入手的 ${productTitle}，彻底解决了「${pain}」的问题。`,
      `✅ 设计简洁，放在家里任何角落都不违和`,
      `✅ 实用性拉满，每天都会用到`,
      `✅ 价格友好，性价比远超同类`,
      ``,
      `#家居好物 #HomeVista #${category} #好物分享`,
    ].join("\n");
  }

  return [
    `${productTitle} —— 为你的日常升级一点点。`,
    `${hook}`,
    `解决「${pain}」，用设计感和实用性兼顾的 ${productTitle}。限时活动中，立即下单享专属折扣。`,
  ].join("\n");
}
