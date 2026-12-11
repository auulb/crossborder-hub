"use client";

import { KeyRound, Pause, Play, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Modal, PageHeader, PlatformBadge, Select, StatusBadge, Toast } from "@/components/ui";
import { formatDate, timeAgo } from "@/lib/utils";

interface StoreItem {
  id: string;
  platform: string;
  name: string;
  shopId: string;
  region: string;
  status: string;
  tokenMasked: string;
  lastSyncAt: number | null;
  createdAt: number;
}

export default function StoresPage() {
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState("tiktok");
  const [authCode, setAuthCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/stores")
      .then((r) => r.json())
      .then((d) => setStores(d.data ?? []));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  async function authorize() {
    setBusy(true);
    try {
      const res = await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, authCode, name: name || undefined }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      setOpen(false);
      setAuthCode("");
      setName("");
      setToast("店铺授权成功");
      load();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "授权失败");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(store: StoreItem) {
    const next = store.status === "active" ? "paused" : "active";
    const res = await fetch(`/api/stores/${store.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      setToast(next === "active" ? "店铺已启用" : "店铺已暂停");
      load();
    }
  }

  return (
    <div className="animate-fade-in p-6 lg:p-8">
      <PageHeader
        title="店铺授权"
        description="统一管理 TikTok Shop、Amazon 与独立站的 OAuth 授权凭证"
        action={<Button onClick={() => setOpen(true)}><Plus size={15} /> 授权新店铺</Button>}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {stores.map((store) => (
          <Card key={store.id} className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                  {store.platform === "tiktok" ? "TT" : store.platform === "amazon" ? "AZ" : "WEB"}
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-900">{store.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{store.shopId}</div>
                </div>
              </div>
              <StatusBadge status={store.status} />
            </div>

            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">平台</span>
                <PlatformBadge platform={store.platform} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">站点区域</span>
                <span className="text-slate-700">{store.region}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">凭证</span>
                <span className="flex items-center gap-1 font-mono text-slate-600">
                  <KeyRound size={11} /> {store.tokenMasked}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">最近同步</span>
                <span className="text-slate-700">{timeAgo(store.lastSyncAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">授权时间</span>
                <span className="text-slate-700">{formatDate(store.createdAt)}</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => toggleStatus(store)}>
                {store.status === "active" ? <><Pause size={14} /> 暂停</> : <><Play size={14} /> 启用</>}
              </Button>
              <Button variant="ghost" onClick={() => setToast("Token 刷新成功（模拟）")}>
                <RefreshCw size={14} /> 刷新 Token
              </Button>
            </div>
          </Card>
        ))}

        <button
          onClick={() => setOpen(true)}
          className="flex min-h-[280px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/50 text-sm text-slate-400 transition-colors hover:border-indigo-400 hover:text-indigo-500"
        >
          <span className="flex flex-col items-center gap-2">
            <Plus size={22} />
            授权新店铺
          </span>
        </button>
      </div>

      {open && (
        <Modal title="授权新店铺" onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-700">
              <ShieldCheck size={16} className="mt-0.5 shrink-0" />
              演示环境通过平台适配器模拟 OAuth 授权流程，输入任意 6 位以上授权码即可完成。
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">目标平台</label>
              <Select
                value={platform}
                onChange={setPlatform}
                options={[
                  { value: "tiktok", label: "TikTok Shop" },
                  { value: "amazon", label: "Amazon SP-API" },
                  { value: "independent", label: "独立站 (Shopify)" },
                ]}
                className="w-full"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">授权码 (Authorization Code)</label>
              <input
                value={authCode}
                onChange={(e) => setAuthCode(e.target.value)}
                placeholder="例如：auth_8f92ad"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">店铺名称（可选）</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="留空则自动生成"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>取消</Button>
              <Button onClick={authorize} disabled={busy}>{busy ? "授权中…" : "确认授权"}</Button>
            </div>
          </div>
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
