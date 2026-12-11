import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(amount: number, currency = "USD") {
  const symbol = currency === "EUR" ? "€" : currency === "CNY" ? "¥" : "$";
  return `${symbol}${amount.toFixed(2)}`;
}

export function formatDate(value: number | string | Date | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function timeAgo(value: number | string | Date | null | undefined) {
  if (!value) return "从未";
  const time = value instanceof Date ? value.getTime() : typeof value === "number" ? value : new Date(value).getTime();
  if (Number.isNaN(time)) return "从未";
  const diff = Date.now() - time;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return `${Math.floor(hours / 24)} 天前`;
}

export const PLATFORM_LABEL: Record<string, string> = {
  tiktok: "TikTok Shop",
  amazon: "Amazon",
  independent: "独立站",
};

export const STATUS_LABEL: Record<string, string> = {
  active: "正常",
  paused: "已暂停",
  error: "异常",
  pending: "待发货",
  shipped: "已发货",
  completed: "已完成",
  cancelled: "已取消",
  draft: "草稿",
  out_of_stock: "缺货",
  success: "成功",
  failed: "失败",
  warning: "警告",
  published: "已发布",
};

export function statusTone(status: string): "success" | "warning" | "danger" | "info" {
  if (["active", "completed", "success", "published"].includes(status)) return "success";
  if (["pending", "draft", "warning", "paused"].includes(status)) return "warning";
  if (["error", "failed", "cancelled", "out_of_stock"].includes(status)) return "danger";
  return "info";
}
