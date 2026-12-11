import { AmazonAdapter, IndependentAdapter, TikTokAdapter } from "./mock";
import type { Platform, PlatformAdapter } from "./types";

export * from "./types";

const adapters: Record<Platform, PlatformAdapter> = {
  tiktok: new TikTokAdapter(),
  amazon: new AmazonAdapter(),
  independent: new IndependentAdapter(),
};

export function getAdapter(platform: string): PlatformAdapter {
  const key = platform as Platform;
  const adapter = adapters[key];
  if (!adapter) throw new Error(`不支持的平台：${platform}`);
  return adapter;
}

export const PLATFORM_META: Record<Platform, { label: string; short: string; color: string }> = {
  tiktok: { label: "TikTok Shop", short: "TT", color: "#111827" },
  amazon: { label: "Amazon", short: "AMZ", color: "#ff9900" },
  independent: { label: "独立站", short: "WEB", color: "#7c3aed" },
};
