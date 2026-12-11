import type { Client } from "@libsql/client";
import { seedDatabase } from "./seed";

const SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS stores (
    id TEXT PRIMARY KEY,
    platform TEXT NOT NULL,
    name TEXT NOT NULL,
    shop_id TEXT NOT NULL,
    region TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    token_masked TEXT,
    last_sync_at INTEGER,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    platform_product_id TEXT NOT NULL,
    title TEXT NOT NULL,
    sku TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    stock INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    image_url TEXT,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    platform_order_id TEXT NOT NULL,
    customer TEXT NOT NULL,
    product_title TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'pending',
    logistics_company TEXT,
    tracking_no TEXT,
    country TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sync_logs (
    id TEXT PRIMARY KEY,
    platform TEXT NOT NULL,
    action TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT NOT NULL,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS content_items (
    id TEXT PRIMARY KEY,
    product_title TEXT NOT NULL,
    platform TEXT NOT NULL,
    content_type TEXT NOT NULL,
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_store ON orders(store_id)`,
  `CREATE INDEX IF NOT EXISTS idx_logs_created ON sync_logs(created_at)`,
];

const globalForReady = globalThis as unknown as { __crossborderReady?: Promise<void> };

/** 幂等初始化：建表 + 灌入演示数据，进程内只执行一次 */
export function ensureReady(client: Client): Promise<void> {
  if (globalForReady.__crossborderReady) return globalForReady.__crossborderReady;

  globalForReady.__crossborderReady = (async () => {
    for (const sql of SCHEMA_SQL) {
      await client.execute(sql);
    }
    await seedDatabase(client);
  })().catch((error) => {
    globalForReady.__crossborderReady = undefined;
    throw error;
  });

  return globalForReady.__crossborderReady;
}
