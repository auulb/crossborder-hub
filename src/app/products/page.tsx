"use client";

import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, EmptyState, PageHeader, PlatformBadge, Select, StatusBadge, Toast } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/utils";

interface Row {
  product: {
    id: string;
    title: string;
    sku: string;
    category: string;
    price: number;
    currency: string;
    stock: number;
    status: string;
    platformProductId: string;
    updatedAt: number;
  };
  storeName: string | null;
  platform: string | null;
}

export default function ProductsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [storeId, setStoreId] = useState("");
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (keyword) params.set("q", keyword);
    if (status) params.set("status", status);
    if (storeId) params.set("storeId", storeId);
    fetch(`/api/products?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.data ?? []);
        setTotal(d.total ?? 0);
        setPageCount(d.pageCount ?? 1);
      });
  }, [page, keyword, status, storeId]);

  useEffect(() => {
    const timer = setTimeout(load, 180);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    fetch("/api/stores").then((r) => r.json()).then((d) => setStores(d.data ?? []));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  async function sync() {
    setSyncing(true);
    try {
      const res = await fetch("/api/products/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(storeId ? { storeId } : {}),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      setToast(`同步完成：新增 ${result.created} 条，更新 ${result.updated} 条`);
      load();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "同步失败");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="animate-fade-in p-6 lg:p-8">
      <PageHeader
        title="商品同步"
        description="从各平台拉取商品数据，统一 SKU 与库存管理"
        action={<Button onClick={sync} disabled={syncing}><RefreshCw size={15} className={syncing ? "animate-spin" : ""} /> {syncing ? "同步中…" : "同步商品"}</Button>}
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
              placeholder="搜索商品名称或 SKU"
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
            />
          </div>
          <Select
            value={storeId}
            onChange={(v) => { setStoreId(v); setPage(1); }}
            options={[{ value: "", label: "全部店铺" }, ...stores.map((s) => ({ value: s.id, label: s.name }))]}
          />
          <Select
            value={status}
            onChange={(v) => { setStatus(v); setPage(1); }}
            options={[
              { value: "", label: "全部状态" },
              { value: "active", label: "在售" },
              { value: "draft", label: "草稿" },
              { value: "out_of_stock", label: "缺货" },
            ]}
          />
          <span className="text-xs text-slate-400">共 {total} 件商品</span>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">商品</th>
              <th className="px-3 py-3 font-medium">SKU / 平台 ID</th>
              <th className="px-3 py-3 font-medium">店铺</th>
              <th className="px-3 py-3 font-medium">价格</th>
              <th className="px-3 py-3 font-medium">库存</th>
              <th className="px-3 py-3 font-medium">状态</th>
              <th className="px-5 py-3 font-medium">更新时间</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td colSpan={7}><EmptyState text="没有匹配的商品，试试调整筛选条件或点击同步商品" /></td></tr>}
            {rows.map(({ product: p, storeName, platform }) => (
              <tr key={p.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3">
                  <div className="font-medium text-slate-800">{p.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{p.category}</div>
                </td>
                <td className="px-3 py-3">
                  <div className="font-mono text-xs text-slate-600">{p.sku}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{p.platformProductId}</div>
                </td>
                <td className="px-3 py-3">
                  <div className="text-xs text-slate-700">{storeName ?? "—"}</div>
                  {platform && <div className="mt-1"><PlatformBadge platform={platform} /></div>}
                </td>
                <td className="px-3 py-3 font-medium text-slate-900">{formatMoney(p.price, p.currency)}</td>
                <td className="px-3 py-3">
                  <span className={p.stock < 30 ? "font-medium text-rose-600" : "text-slate-700"}>{p.stock}</span>
                </td>
                <td className="px-3 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-5 py-3 text-xs text-slate-400">{formatDate(p.updatedAt)}</td>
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
      <Toast message={toast} />
    </div>
  );
}
