"use client";

import { ChevronLeft, ChevronRight, RefreshCw, Search, Truck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, EmptyState, Modal, PageHeader, PlatformBadge, Select, StatusBadge, Toast } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/utils";

interface Row {
  order: {
    id: string;
    platformOrderId: string;
    customer: string;
    productTitle: string;
    amount: number;
    currency: string;
    status: string;
    logisticsCompany: string | null;
    trackingNo: string | null;
    country: string;
    createdAt: number;
  };
  storeName: string | null;
  platform: string | null;
}

export default function OrdersPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [shipTarget, setShipTarget] = useState<Row | null>(null);
  const [company, setCompany] = useState("DHL Express");
  const [trackingNo, setTrackingNo] = useState("");

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (keyword) params.set("q", keyword);
    if (status) params.set("status", status);
    fetch(`/api/orders?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.data ?? []);
        setTotal(d.total ?? 0);
        setPageCount(d.pageCount ?? 1);
      });
  }, [page, keyword, status]);

  useEffect(() => {
    const timer = setTimeout(load, 180);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  async function syncOrders() {
    setSyncing(true);
    try {
      const res = await fetch("/api/orders", { method: "POST" });
      const result = await res.json();
      setToast(`订单同步完成：新增 ${result.created} 笔`);
      load();
    } catch {
      setToast("订单同步失败");
    } finally {
      setSyncing(false);
    }
  }

  async function submitShip() {
    if (!shipTarget) return;
    try {
      const res = await fetch(`/api/orders/${shipTarget.order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ship", logisticsCompany: company, trackingNo }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      setToast(result.message);
      setShipTarget(null);
      setTrackingNo("");
      load();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "发货失败");
    }
  }

  return (
    <div className="animate-fade-in p-6 lg:p-8">
      <PageHeader
        title="订单管理"
        description="聚合多平台订单，支持状态流转与物流单号回传"
        action={<Button onClick={syncOrders} disabled={syncing}><RefreshCw size={15} className={syncing ? "animate-spin" : ""} /> {syncing ? "同步中…" : "同步订单"}</Button>}
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
              placeholder="搜索客户姓名"
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
            />
          </div>
          <Select
            value={status}
            onChange={(v) => { setStatus(v); setPage(1); }}
            options={[
              { value: "", label: "全部状态" },
              { value: "pending", label: "待发货" },
              { value: "shipped", label: "已发货" },
              { value: "completed", label: "已完成" },
              { value: "cancelled", label: "已取消" },
            ]}
          />
          <span className="text-xs text-slate-400">共 {total} 笔订单</span>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">订单 / 客户</th>
              <th className="px-3 py-3 font-medium">商品</th>
              <th className="px-3 py-3 font-medium">店铺</th>
              <th className="px-3 py-3 font-medium">金额</th>
              <th className="px-3 py-3 font-medium">物流</th>
              <th className="px-3 py-3 font-medium">状态</th>
              <th className="px-5 py-3 font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td colSpan={7}><EmptyState text="没有匹配的订单" /></td></tr>}
            {rows.map(({ order: o, storeName, platform }) => (
              <tr key={o.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3">
                  <div className="font-medium text-slate-800">{o.customer}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400">{o.platformOrderId} · {o.country}</div>
                </td>
                <td className="max-w-[190px] truncate px-3 py-3 text-slate-600">{o.productTitle}</td>
                <td className="px-3 py-3">
                  <div className="text-xs text-slate-700">{storeName ?? "—"}</div>
                  {platform && <div className="mt-1"><PlatformBadge platform={platform} /></div>}
                </td>
                <td className="px-3 py-3 font-medium text-slate-900">{formatMoney(o.amount, o.currency)}</td>
                <td className="px-3 py-3">
                  {o.trackingNo ? (
                    <>
                      <div className="text-xs text-slate-700">{o.logisticsCompany}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-400">{o.trackingNo}</div>
                    </>
                  ) : <span className="text-xs text-slate-400">—</span>}
                </td>
                <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                <td className="px-5 py-3">
                  <Button
                    variant="secondary"
                    className="px-2.5 py-1.5 text-xs"
                    disabled={o.status === "shipped" || o.status === "completed" || o.status === "cancelled"}
                    onClick={() => setShipTarget({ order: o, storeName, platform })}
                  >
                    <Truck size={13} /> 发货
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <span>第 {page} / {pageCount} 页</span>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /> 上一页</Button>
          <Button variant="secondary" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>下一页 <ChevronRight size={14} /></Button>
        </div>
      </div>

      {shipTarget && (
        <Modal title="订单发货" onClose={() => setShipTarget(null)}>
          <div className="mb-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <div>订单号：<span className="font-mono">{shipTarget.order.platformOrderId}</span></div>
            <div className="mt-1">客户：{shipTarget.order.customer} · {formatMoney(shipTarget.order.amount)}</div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">物流公司</label>
              <Select
                value={company}
                onChange={setCompany}
                options={[
                  { value: "DHL Express", label: "DHL Express" },
                  { value: "FedEx IP", label: "FedEx IP" },
                  { value: "UPS", label: "UPS" },
                  { value: "云途物流", label: "云途物流" },
                  { value: "4PX 递四方", label: "4PX 递四方" },
                ]}
                className="w-full"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">运单号</label>
              <input
                value={trackingNo}
                onChange={(e) => setTrackingNo(e.target.value)}
                placeholder="请输入运单号"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setShipTarget(null)}>取消</Button>
              <Button onClick={submitShip} disabled={trackingNo.length < 6}>确认发货</Button>
            </div>
          </div>
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
