"use client";

import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Menu,
  ScrollText,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "数据看板", icon: LayoutDashboard },
  { href: "/stores", label: "店铺授权", icon: Store },
  { href: "/products", label: "商品同步", icon: Boxes },
  { href: "/orders", label: "订单管理", icon: ClipboardList },
  { href: "/content", label: "内容工厂", icon: Sparkles },
  { href: "/logs", label: "同步日志", icon: ScrollText },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const content = (
    <div className="flex h-full w-60 flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-sm font-semibold text-white">
          CB
        </div>
        <div>
          <div className="text-sm font-medium text-white">CrossBorder Hub</div>
          <div className="text-[11px] text-slate-500">跨境电商运营中台</div>
        </div>
        <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="关闭菜单">
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                active ? "bg-indigo-500/15 text-indigo-300" : "hover:bg-slate-800 hover:text-white",
              )}
            >
              <Icon size={17} strokeWidth={1.8} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="rounded-lg bg-slate-800/60 p-3">
          <div className="mb-1 flex items-center gap-2 text-xs text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
            系统运行正常
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Node.js · Next.js · libSQL
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        className="fixed left-4 top-4 z-50 rounded-lg bg-slate-900 p-2 text-white lg:hidden"
        onClick={() => setOpen(true)}
        aria-label="打开菜单"
      >
        <Menu size={18} />
      </button>
      <aside className="hidden shrink-0 lg:block">{content}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0">{content}</div>
        </div>
      )}
    </>
  );
}
