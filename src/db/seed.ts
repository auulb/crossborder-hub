import type { Client } from "@libsql/client";
import type { InStatement } from "@libsql/client";

/** 稳定伪随机，保证每次生成的演示数据一致 */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261211);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const now = Date.now();
const minutes = (n: number) => n * 60_000;
const days = (n: number) => n * 86_400_000;

const STORES = [
  { id: "st_tiktok_us", platform: "tiktok", name: "TikTok Shop 美国家居优选", shopId: "TT-US-882130", region: "美国", status: "active" },
  { id: "st_tiktok_uk", platform: "tiktok", name: "TikTok Shop 英国好物", shopId: "TT-UK-447102", region: "英国", status: "active" },
  { id: "st_tiktok_sg", platform: "tiktok", name: "TikTok Shop 东南亚家居", shopId: "TT-SG-229815", region: "新加坡", status: "paused" },
  { id: "st_amazon_us", platform: "amazon", name: "Amazon US · HomeCraft", shopId: "AMZ-US-771204", region: "美国", status: "active" },
  { id: "st_amazon_uk", platform: "amazon", name: "Amazon UK · CozyLiving", shopId: "AMZ-UK-330951", region: "英国", status: "active" },
  { id: "st_amazon_de", platform: "amazon", name: "Amazon DE · HomeBase", shopId: "AMZ-DE-662044", region: "德国", status: "error" },
  { id: "st_ind_shopify", platform: "independent", name: "Shopify 独立站 · HomeVista", shopId: "SHOP-HV-1024", region: "全球", status: "active" },
  { id: "st_ind_shoplazza", platform: "independent", name: "Shoplazza 独立站 · CozyHome", shopId: "SHOP-CH-2048", region: "全球", status: "active" },
];

const PRODUCTS = [
  ["可折叠收纳箱 三件套", "Storage", "家居收纳"],
  ["竹制厨房置物架", "Kitchen", "厨房用品"],
  ["硅胶隔热手套 一对", "Kitchen", "厨房用品"],
  ["LED 感应夜灯 4 只装", "Lighting", "家居装饰"],
  ["记忆棉护颈枕", "Bedding", "床上用品"],
  ["北欧风亚麻抱枕套", "Bedding", "床上用品"],
  ["多功能清洁刷套装", "Cleaning", "清洁工具"],
  ["真空压缩收纳袋 8 件", "Storage", "家居收纳"],
  ["不锈钢保温杯 500ml", "Kitchen", "厨房用品"],
  ["无线电动拖把", "Cleaning", "清洁工具"],
  ["墙面免打孔挂钩 10 只", "Storage", "家居收纳"],
  ["香薰蜡烛礼盒 3 支", "Decor", "家居装饰"],
  ["实木托盘 中号", "Decor", "家居装饰"],
  ["宠物毛刷 自清洁", "Cleaning", "清洁工具"],
  ["折叠晾衣架 落地款", "Storage", "家居收纳"],
  ["加厚珊瑚绒毯 150x200", "Bedding", "床上用品"],
  ["智能温湿度计", "Decor", "家居装饰"],
  ["抽屉式收纳盒 大号", "Storage", "家居收纳"],
  ["陶瓷马克杯 情侣款", "Kitchen", "厨房用品"],
  ["可充电桌面小风扇", "Decor", "家居装饰"],
  ["浴室防滑垫 60x90", "Cleaning", "清洁工具"],
  ["布艺杂志收纳篮", "Storage", "家居收纳"],
  ["人体工学腰靠垫", "Bedding", "床上用品"],
  ["迷你破壁机 便携款", "Kitchen", "厨房用品"],
];

const CUSTOMERS = [
  "Emily Carter", "James Wilson", " Olivia Brown", "Noah Davis", "Ava Martinez",
  "Liam Taylor", "Sophia Anderson", "Ethan Thomas", "Mia Johnson", "Lucas White",
  "Chloe Harris", "Henry Clark", "Grace Lewis", "Daniel Walker", "Zoe Hall",
];

const COUNTRIES = ["美国", "英国", "德国", "法国", "加拿大", "澳大利亚", "日本", "新加坡"];
const LOGISTICS = ["DHL Express", "FedEx IP", "UPS", "云途物流", "燕文航空", "4PX 递四方"];
const LOG_ACTIONS = ["product_sync", "order_sync", "auth", "content"];

/** 灌入演示数据：仅在空库时执行，已存在数据则跳过 */
export async function seedDatabase(client: Client, force = false) {
  const existing = await client.execute("SELECT COUNT(*) AS count FROM stores");
  const count = Number(existing.rows[0]?.count ?? 0);
  if (count > 0 && !force) return;

  const statements: InStatement[] = [];

  if (force) {
    for (const table of ["stores", "products", "orders", "sync_logs", "content_items"]) {
      statements.push(`DELETE FROM ${table}`);
    }
  }

  for (const s of STORES) {
    statements.push({
      sql: `INSERT INTO stores (id, platform, name, shop_id, region, status, token_masked, last_sync_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        s.id, s.platform, s.name, s.shopId, s.region, s.status,
        `****${s.shopId.slice(-4)}`,
        now - minutes(Math.floor(rand() * 240) + 5),
        now - days(30 + Math.floor(rand() * 150)),
      ],
    });
  }

  PRODUCTS.forEach(([title, categoryEn, categoryZh], index) => {
    const store = STORES[Math.floor(rand() * STORES.length)];
    const platformPrefix = store.platform === "tiktok" ? "TT" : store.platform === "amazon" ? "B0" : "SP";
    statements.push({
      sql: `INSERT INTO products (id, store_id, platform_product_id, title, sku, category, price, currency, stock, status, image_url, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        `prd_${String(index + 1).padStart(3, "0")}`,
        store.id,
        `${platformPrefix}${String(10000000 + Math.floor(rand() * 89999999))}`,
        `${title} ${categoryEn}`,
        `HB-${String(index + 1).padStart(3, "0")}`,
        categoryZh,
        Math.round((9.9 + rand() * 80) * 100) / 100,
        store.platform === "amazon" && store.region === "德国" ? "EUR" : "USD",
        Math.floor(rand() * 480),
        rand() < 0.08 ? "draft" : rand() < 0.08 ? "out_of_stock" : "active",
        null,
        now - minutes(Math.floor(rand() * 20160)),
      ],
    });
  });

  for (let i = 0; i < 48; i++) {
    const store = STORES[Math.floor(rand() * STORES.length)];
    const product = PRODUCTS[Math.floor(rand() * PRODUCTS.length)];
    const statusRoll = rand();
    const status = statusRoll < 0.55 ? "completed" : statusRoll < 0.8 ? "shipped" : statusRoll < 0.94 ? "pending" : "cancelled";
    const logistics = status === "shipped" || status === "completed" ? pick(LOGISTICS) : null;
    statements.push({
      sql: `INSERT INTO orders (id, store_id, platform_order_id, customer, product_title, amount, currency, status, logistics_company, tracking_no, country, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        `ord_${String(i + 1).padStart(3, "0")}`,
        store.id,
        `#${String(230000 + Math.floor(rand() * 99999))}`,
        pick(CUSTOMERS),
        product[0],
        Math.round((12 + rand() * 95) * 100) / 100,
        "USD",
        status,
        logistics,
        logistics ? `${logistics.slice(0, 2).toUpperCase()}${String(100000000 + Math.floor(rand() * 899999999))}` : null,
        pick(COUNTRIES),
        now - Math.floor(rand() * 14 * 86_400_000),
      ],
    });
  }

  const logMessages: Record<string, string[]> = {
    product_sync: ["成功同步 24 条商品数据", "商品库存更新完成，共 12 条变更", "增量同步完成，无新增商品"],
    order_sync: ["拉取近 24 小时订单 18 笔", "订单状态批量更新成功", "发现 2 笔异常订单，已标记待处理"],
    auth: ["Access Token 刷新成功", "店铺授权校验通过", "授权凭证即将过期，已自动续期"],
    content: ["AI 生成短视频脚本 3 条", "图文笔记批量发布成功", "文案合规校验通过"],
  };

  for (let i = 0; i < 24; i++) {
    const action = pick(LOG_ACTIONS);
    const statusRoll = rand();
    statements.push({
      sql: `INSERT INTO sync_logs (id, platform, action, status, message, duration_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        `log_${String(i + 1).padStart(3, "0")}`,
        pick(STORES).platform,
        action,
        statusRoll < 0.83 ? "success" : statusRoll < 0.94 ? "warning" : "failed",
        pick(logMessages[action]),
        Math.floor(180 + rand() * 3200),
        now - Math.floor(rand() * 48 * 3_600_000),
      ],
    });
  }

  const contentTemplates = [
    ["可折叠收纳箱 三件套", "tiktok", "短视频脚本", "开头 3 秒：一堆杂物散落桌面 → 镜头一转，全部装进收纳箱。口播：'还在为桌面乱糟糟发愁？这套可折叠收纳箱一秒搞定。' 中段展示折叠、承重、叠加三个卖点，结尾引导购物车。"],
    ["竹制厨房置物架", "instagram", "图文笔记", "标题：My kitchen counter finally has space 🌿\n正文：这个竹制置物架真的拯救了我的小厨房！调料瓶、砧板整整齐齐，颜值还超高。用 #HomeVista 折扣码立减 15%。"],
    ["记忆棉护颈枕", "tiktok", "广告文案", "睡醒脖子还是酸？你可能只差一个对的枕头。记忆棉慢回弹，贴合颈椎曲线，侧睡仰睡都舒服。现在下单第二件半价，点击小黄车。"],
    ["LED 感应夜灯 4 只装", "facebook", "图文笔记", "夜里起夜开灯太刺眼？这款感应夜灯人来即亮、人走即灭，柔和暖光不扰眠。四只装覆盖走廊、厨房、卧室、卫生间，USB 充电超省心。"],
    ["多功能清洁刷套装", "tiktok", "短视频脚本", "开头：脏乱的瓷砖缝隙特写。口播：'别再用牙刷刷缝了！' 展示五种刷头替换、一键拆卸、不伤表面。结尾对比图 + '一套搞定全屋清洁'。"],
    ["香薰蜡烛礼盒 3 支", "instagram", "广告文案", "把家的味道交给这三支香薰蜡烛：雪松、白茶、无花果。天然大豆蜡，燃烧 45 小时。礼盒装送人自用都体面，限时包邮中。"],
  ];

  contentTemplates.forEach(([title, platform, type, content], index) => {
    statements.push({
      sql: `INSERT INTO content_items (id, product_title, platform, content_type, content, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        `cnt_${String(index + 1).padStart(3, "0")}`,
        title, platform, type, content,
        index < 3 ? "published" : "draft",
        now - Math.floor(rand() * 72 * 3_600_000),
      ],
    });
  });

  if (statements.length) await client.batch(statements, "write");
}

// 支持 `npm run db:seed` 独立执行，强制重置演示数据
if (process.argv[1]?.replace(/\\/g, "/").endsWith("/src/db/seed.ts")) {
  const { getClient } = await import("./client");
  await seedDatabase(getClient(), true);
  console.log("[seed] 演示数据已重置完成");
}
