"use client";

import { Activity, Boxes, CircleDollarSign, ClipboardList, Store } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, EmptyState, PageHeader, PlatformBadge, StatCard, StatusBadge } from "@/components/ui";
import { formatDate, formatMoney, PLATFORM_LABEL } from "@/lib/utils";

interface DashboardData {
  summary: {
    stores: number;
    activeStores: number;
    products: number;
    orders: number;
    gmv: number;
    avgOrderValue: number;
    pendingOrders: number;
    lowStockProducts: number;
    successRate: number;
  };
  trend: { date: string; orders: number; gmv: number }[];
  platformStats: { platform: string; orders: number; gmv: number }[];
  recentOrders: {
    id: string;
    customer: string;
    productTitle: string;
    amount: number;
    status: string;
    platform: string;
    storeName: string;
    createdAt: number;
  }[];
  recentLogs: { id: string; platform: string; action: string; status: string; message: string; createdAt: number }[];
}

const PIE_COLORS = ["#4f46e5", "#f59e0b", "#10b981"];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, []);

  if (!data) {
    return (
      <div className="p-8">
        <PageHeader title="数据看板" description="多平台店铺经营数据总览" />
        <div className="py-24 text-center text-sm text-slate-400">正在加载数据…</div>
      </div>
    );
  }

  const { summary } = data;

  return (
    <div className="animate-fade-in p-6 lg:p-8">
      <PageHeader
        title="数据看板"
        description="汇总 TikTok Shop、Amazon 与独立站的店铺、商品和订单经营数据"
        action={
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
            实时数据 · {summary.activeStores} 家店铺在线
          </span>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="总 GMV" value={formatMoney(summary.gmv)} hint={`客单价 ${formatMoney(summary.avgOrderValue)}`} icon={CircleDollarSign} tone="emerald" />
        <StatCard label="订单总数" value={summary.orders} hint={`${summary.pendingOrders} 笔待发货`} icon={ClipboardList} tone="indigo" />
        <StatCard label="在售商品" value={summary.products} hint={`${summary.lowStockProducts} 件低库存预警`} icon={Boxes} tone="amber" />
        <StatCard label="授权店铺" value={summary.stores} hint={`同步成功率 ${summary.successRate}%`} icon={Store} tone="sky" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-slate-900">近 7 日订单趋势</h2>
              <p className="mt-0.5 text-xs text-slate-400">按日聚合的有效订单数量</p>
            </div>
            <Activity size={16} className="text-slate-400" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="orderFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                <Area type="monotone" dataKey="orders" name="订单数" stroke="#4f46e5" strokeWidth={2} fill="url(#orderFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-medium text-slate-900">平台 GMV 占比</h2>
          <p className="mt-0.5 text-xs text-slate-400">按店铺所属平台统计</p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.platformStats} dataKey="gmv" nameKey="platform" innerRadius={48} outerRadius={70} paddingAngle={3} stroke="none">
                  {data.platformStats.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatMoney(Number(v))} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {data.platformStats.map((p, i) => (
              <div key={p.platform} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i] }} />
                  {PLATFORM_LABEL[p.platform]}
                </span>
                <span className="font-medium text-slate-900">{formatMoney(p.gmv)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-medium text-slate-900">最新订单</h2>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-5 py-2.5 font-medium">客户</th>
                <th className="px-3 py-2.5 font-medium">商品</th>
                <th className="px-3 py-2.5 font-medium">金额</th>
                <th className="px-3 py-2.5 font-medium">状态</th>
                <th className="px-5 py-2.5 font-medium">时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentOrders.length === 0 && <tr><td colSpan={5}><EmptyState text="暂无订单" /></td></tr>}
              {data.recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-800">{order.customer}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{order.storeName}</div>
                  </td>
                  <td className="max-w-[180px] truncate px-3 py-3 text-slate-600">{order.productTitle}</td>
                  <td className="px-3 py-3 font-medium text-slate-900">{formatMoney(order.amount)}</td>
                  <td className="px-3 py-3"><StatusBadge status={order.status} /></td>
                  <td className="px-5 py-3 text-xs text-slate-400">{formatDate(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-medium text-slate-900">同步动态</h2>
          <div className="space-y-4">
            {data.recentLogs.map((log) => (
              <div key={log.id} className="flex gap-3">
                <div className="mt-1 flex h-2 w-2 shrink-0 items-center justify-center">
                  <span className={`h-2 w-2 rounded-full ${log.status === "success" ? "bg-emerald-500" : log.status === "warning" ? "bg-amber-500" : "bg-rose-500"}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <PlatformBadge platform={log.platform} />
                    <span className="text-[11px] text-slate-400">{formatDate(log.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{log.message}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
