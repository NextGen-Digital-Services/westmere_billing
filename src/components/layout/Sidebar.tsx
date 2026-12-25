"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, LogOut, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useAuth } from "@/lib/hooks/useAuth";
import { authService } from "@/lib/services/authService";
import { SIDEBAR_NAV_ITEMS } from "./navConfig";

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { company, user, can } = useAuth();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "Billing & POS": true,
    "Customers CRM": true,
    "WhatsApp CRM": true,
  });

  const visibleItems = SIDEBAR_NAV_ITEMS.filter((item) =>
    item.children ? item.children.some((c) => can(c.module, "view")) : can(item.module, "view")
  );

  const navBody = (
    <div className="h-full flex flex-col bg-[#0B1F3A] text-white w-64 select-none">
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {company?.logoBase64 ? (
            <img src={company.logoBase64} alt={company.name} className="w-9 h-9 rounded object-cover bg-white shrink-0 border border-[#C9A24B]" />
          ) : (
            <div className="w-9 h-9 rounded bg-[#C9A24B] text-[#0B1F3A] font-serif font-bold text-base flex items-center justify-center shrink-0">
              {company?.name?.slice(0, 2).toUpperCase() || "WS"}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{company?.name ?? "Workspace"}</p>
            <p className="text-[11px] text-[#C9A24B] truncate">{company?.city}, {company?.state}</p>
          </div>
        </div>
        <button type="button" onClick={onCloseMobile} className="lg:hidden p-1 text-white/70 hover:text-white cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          if (!item.children && item.href) {
            const active = item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
            return (
              <Link key={item.label} href={item.href} onClick={onCloseMobile} className={cn("flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors", active ? "bg-[#C9A24B] text-[#0B1F3A] font-semibold" : "text-white/80 hover:bg-white/10 hover:text-white")}>
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          }

          const children = item.children?.filter((c) => can(c.module, "view")) ?? [];
          const hasActive = children.some((c) => pathname === c.href || (c.href !== "/app" && pathname.startsWith(c.href + "/")));
          const isOpen = openGroups[item.label] || hasActive;

          return (
            <div key={item.label} className="pt-0.5">
              <button type="button" onClick={() => setOpenGroups((p) => ({ ...p, [item.label]: !p[item.label] }))} className={cn("w-full flex items-center justify-between px-3 py-2 rounded-md text-[13px] font-medium cursor-pointer", hasActive ? "text-[#C9A24B] bg-white/5" : "text-white/80 hover:bg-white/10 hover:text-white")}>
                <span className="flex items-center gap-2.5 truncate"><Icon className="w-4 h-4 shrink-0" /><span className="truncate">{item.label}</span></span>
                {isOpen ? <ChevronDown className="w-3.5 h-3.5 opacity-70" /> : <ChevronRight className="w-3.5 h-3.5 opacity-70" />}
              </button>
              {isOpen && (
                <div className="mt-0.5 ml-4 pl-3 border-l border-white/15 space-y-0.5">
                  {children.map((child) => (
                    <Link key={child.href} href={child.href} onClick={onCloseMobile} className={cn("block px-2.5 py-1.5 rounded text-xs", pathname === child.href ? "bg-[#C9A24B] text-[#0B1F3A] font-semibold" : "text-white/70 hover:text-white hover:bg-white/10")}>
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 bg-[#08172C] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold truncate">{user?.name}</p>
          <p className="text-[11px] text-[#C9A24B] truncate">{user?.roleName}</p>
        </div>
        <button type="button" onClick={() => { authService.logout(); router.push("/login"); }} title="Sign out" className="p-2 rounded-md text-white/75 hover:text-white hover:bg-white/10 cursor-pointer">
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{navBody}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="relative z-10 h-full">{navBody}</div>
          <div className="flex-1 bg-black/50" onClick={onCloseMobile} aria-hidden="true" />
        </div>
      )}
    </>
  );
}
