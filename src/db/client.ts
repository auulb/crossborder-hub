import { createClient, type Client } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";

const globalForClient = globalThis as unknown as { __crossborderClient?: Client };

/**
 * 数据库客户端工厂：
 * 1. 配置了 Turso → 使用免费云数据库（生产推荐）
 * 2. 否则使用本地 SQLite 文件（开发零成本）
 * 3. Vercel 环境未配置 Turso → 自动降级为内存库，保证演示可运行
 */
export function getClient(): Client {
  if (globalForClient.__crossborderClient) return globalForClient.__crossborderClient;

  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const configuredUrl = process.env.DATABASE_URL?.trim() || "file:./data/crossborder.db";
  const isServerless = Boolean(process.env.VERCEL);
  const usingLocalFile = !tursoUrl && configuredUrl.startsWith("file:");

  let url = tursoUrl || configuredUrl;

  if (usingLocalFile) {
    if (isServerless) {
      url = "file::memory:";
    } else {
      const filePath = configuredUrl.replace(/^file:/, "");
      const absolutePath = isAbsolute(filePath) ? filePath : resolve(process.cwd(), filePath);
      mkdirSync(dirname(absolutePath), { recursive: true });
      url = `file:${absolutePath}`;
    }
  }

  const client = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
  });

  globalForClient.__crossborderClient = client;
  return client;
}

export function isMemoryMode(): boolean {
  return Boolean(process.env.VERCEL) && !process.env.TURSO_DATABASE_URL;
}
