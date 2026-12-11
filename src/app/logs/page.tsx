"use client";

import { Activity, AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Card, EmptyState, PageHeader, PlatformBadge, Select, StatCard, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

interface LogItem {
  id: string;
  platform: string;
  action: string;
  status: string;
  message: string;
  durationMs: number;
  createdAt: number;
}

const ACTION_LABEL: Record<string, string> = {
  product_sync: "商品同步",
  order_sync: "订单同步",
  auth: "店铺授权",
  content: "内容生成",
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [stats, setStats] = useState({ total: 0, success: 0, warning: 0, failed: 0, avgDuration: 0 });
  const [platform, setPlatform] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (platform) params.set("platform", platform);
    if (status) params.set("status", status);
    fetch(`/api/logs?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setLogs(d.data ?? []);
        setStats(d.stats ?? { total: 0, success: 0, warning: 0, failed: 0, avgDuration: 0 });
      });
  }, [platform, status]);

  useEffect(load, [load]);

  return (
    <div className="animate-fade-in p-6 lg:p-8">
      <PageHeader title="同步日志" description="追踪平台 API 调用、同步任务与异常告警" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="日志记录" value={stats.total} icon={Activity} tone="indigo" />
        <StatCard label="成功任务" value={stats.success} icon={CheckCircle2} tone="emerald" />
        <StatCard label="告警 / 失败" value={stats.warning + stats.failed} icon={AlertTriangle} tone="amber" />
        <StatCard label="平均耗时" value={`${stats.avgDuration} ms`} icon={Clock3} tone="sky" />
      </div>

      <Card className="mt-5 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={platform}
            onChange={setPlatform}
            options={[
              { value: "", label: "全部平台" },
              { value: "tiktok", label: "TikTok Shop" },
              { value: "amazon", label: "Amazon" },
              { value: "independent", label: "独立站" },
            ]}
          />
          <Select
            value={status}
            onChange={setStatus}
            options={[
              { value: "", label: "全部结果" },
              { value: "success", label: "成功" },
              { value: "warning", label: "警告" },
              { value: "failed", label: "失败" },
            ]}
          />
          <span className="ml-auto text-xs text-slate-400">最多显示 100 条</span>
        </div>
      </Card>

      <Card className="mt-4 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">时间</th>
              <th className="px-3 py-3 font-medium">平台</th>
              <th className="px-3 py-3 font-medium">任务类型</th>
              <th className="px-3 py-3 font-medium">日志内容</th>
              <th className="px-3 py-3 font-medium">耗时</th>
              <th className="px-5 py-3 font-medium">结果</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 && <tr><td colSpan={6}><EmptyState text="没有匹配的日志" /></td></tr>}
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/60">
                <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">{formatDate(log.createdAt)}</td>
                <td className="px-3 py-3"><PlatformBadge platform={log.platform} /></td>
                <td className="px-3 py-3 text-xs text-slate-600">{ACTION_LABEL[log.action] ?? log.action}</td>
                <td className="px-3 py-3 text-slate-700">{log.message}</td>
                <td className="px-3 py-3 font-mono text-xs text-slate-500">{log.durationMs} ms</td>
                <td className="px-5 py-3"><StatusBadge status={log.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
