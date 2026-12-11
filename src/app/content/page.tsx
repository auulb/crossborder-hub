"use client";

import { Check, Clipboard, Sparkles, WandSparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, EmptyState, PageHeader, PlatformBadge, Select, StatusBadge, Toast } from "@/components/ui";
import { formatDate } from "@/lib/utils";

interface ContentItem {
  id: string;
  productTitle: string;
  platform: string;
  contentType: string;
  content: string;
  status: string;
  createdAt: number;
}

const PRES_PRODUCTS = [
  "Foldable Storage Box Set of 3",
  "Bamboo Kitchen Organizer Rack",
  "Memory Foam Neck Pillow",
  "LED Motion Sensor Night Light",
  "Multi-purpose Cleaning Brush Kit",
];

export default function ContentPage() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [productTitle, setProductTitle] = useState(PRES_PRODUCTS[0]);
  const [platform, setPlatform] = useState("tiktok");
  const [contentType, setContentType] = useState("短视频脚本");
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/content").then((r) => r.json()).then((d) => setItems(d.data ?? []));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  async function generate() {
    setGenerating(true);
    try {
      const res = await fetch("/api/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productTitle, platform, contentType }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      setToast("AI 文案生成成功");
      load();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "生成失败");
    } finally {
      setGenerating(false);
    }
  }

  async function publish(item: ContentItem) {
    const res = await fetch("/api/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id }),
    });
    if (res.ok) {
      setToast("已标记为发布");
      load();
    }
  }

  async function copy(item: ContentItem) {
    await navigator.clipboard.writeText(item.content);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <div className="animate-fade-in p-6 lg:p-8">
      <PageHeader title="内容工厂" description="基于商品信息批量生成社媒短视频脚本、图文笔记与广告文案" />

      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <WandSparkles size={16} />
            </div>
            <div>
              <h2 className="text-sm font-medium text-slate-900">AI 内容生成</h2>
              <p className="text-[11px] text-slate-400">结构化模板模拟 LLM 输出</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">商品名称</label>
              <input
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRES_PRODUCTS.slice(0, 3).map((p) => (
                  <button
                    key={p}
                    onClick={() => setProductTitle(p)}
                    className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    {p.split(" ").slice(0, 2).join(" ")}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">发布平台</label>
              <Select
                value={platform}
                onChange={setPlatform}
                options={[
                  { value: "tiktok", label: "TikTok" },
                  { value: "instagram", label: "Instagram" },
                  { value: "facebook", label: "Facebook" },
                ]}
                className="w-full"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">内容类型</label>
              <Select
                value={contentType}
                onChange={setContentType}
                options={[
                  { value: "短视频脚本", label: "短视频脚本" },
                  { value: "图文笔记", label: "图文笔记" },
                  { value: "广告文案", label: "广告文案" },
                ]}
                className="w-full"
              />
            </div>

            <Button onClick={generate} disabled={generating || productTitle.length < 2} className="w-full">
              <Sparkles size={15} /> {generating ? "生成中…" : "生成内容"}
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          {items.length === 0 && <Card><EmptyState text="还没有内容，先生成一条试试" /></Card>}
          {items.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-slate-900">{item.productTitle}</h3>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <PlatformBadge platform={item.platform} />
                    <span className="text-[11px] text-slate-400">{item.contentType}</span>
                    <span className="text-[11px] text-slate-400">· {formatDate(item.createdAt)}</span>
                  </div>
                </div>
              </div>
              <div className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                {item.content}
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <Button variant="secondary" className="px-2.5 py-1.5 text-xs" onClick={() => copy(item)}>
                  {copiedId === item.id ? <><Check size={13} /> 已复制</> : <><Clipboard size={13} /> 复制</>}
                </Button>
                {item.status === "draft" && (
                  <Button variant="secondary" className="px-2.5 py-1.5 text-xs" onClick={() => publish(item)}>标记发布</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
      <Toast message={toast} />
    </div>
  );
}
