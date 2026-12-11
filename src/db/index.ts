import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { ensureReady } from "./bootstrap";
import { getClient } from "./client";
import * as schema from "./schema";

type Database = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __crossborderDb?: Database };

/** 获取已完成初始化（建表 + 种子数据）的数据库实例 */
export async function getDb(): Promise<Database> {
  const client = getClient();
  await ensureReady(client);

  if (!globalForDb.__crossborderDb) {
    globalForDb.__crossborderDb = drizzle(client, { schema });
  }
  return globalForDb.__crossborderDb;
}

export * from "./schema";
