import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** 店铺授权表：对应 JD 中的「店铺授权、对接 TikTok / 亚马逊 / 独立站接口」 */
export const stores = sqliteTable("stores", {
  id: text("id").primaryKey(),
  platform: text("platform").notNull(), // tiktok | amazon | independent
  name: text("name").notNull(),
  shopId: text("shop_id").notNull(),
  region: text("region").notNull(),
  status: text("status").notNull().default("active"), // active | paused | error
  tokenMasked: text("token_masked"),
  lastSyncAt: integer("last_sync_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

/** 商品表：对应 JD 中的「商品同步」 */
export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull(),
  platformProductId: text("platform_product_id").notNull(),
  title: text("title").notNull(),
  sku: text("sku").notNull(),
  category: text("category").notNull(),
  price: real("price").notNull(),
  currency: text("currency").notNull().default("USD"),
  stock: integer("stock").notNull().default(0),
  status: text("status").notNull().default("active"), // active | draft | out_of_stock
  imageUrl: text("image_url"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/** 订单表：对应 JD 中的「订单同步、物流接口」 */
export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull(),
  platformOrderId: text("platform_order_id").notNull(),
  customer: text("customer").notNull(),
  productTitle: text("product_title").notNull(),
  amount: real("amount").notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("pending"), // pending | shipped | completed | cancelled
  logisticsCompany: text("logistics_company"),
  trackingNo: text("tracking_no"),
  country: text("country").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

/** 同步日志：对应 JD 中的「故障排查、性能优化」 */
export const syncLogs = sqliteTable("sync_logs", {
  id: text("id").primaryKey(),
  platform: text("platform").notNull(),
  action: text("action").notNull(), // product_sync | order_sync | auth | content
  status: text("status").notNull(), // success | failed | warning
  message: text("message").notNull(),
  durationMs: integer("duration_ms").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

/** 社媒内容：对应 JD 中的「社媒自动化流程、AI 生成内容」 */
export const contentItems = sqliteTable("content_items", {
  id: text("id").primaryKey(),
  productTitle: text("product_title").notNull(),
  platform: text("platform").notNull(), // tiktok | instagram | facebook
  contentType: text("content_type").notNull(), // 短视频脚本 | 图文笔记 | 广告文案
  content: text("content").notNull(),
  status: text("status").notNull().default("draft"), // draft | published
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export type Store = typeof stores.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type SyncLog = typeof syncLogs.$inferSelect;
export type ContentItem = typeof contentItems.$inferSelect;
