"use client";

import React from "react";
import Link from "next/link";
import { Bell, Menu, Plus, Search, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useDemoStore } from "@/lib/store/demoStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function Topbar({
  onOpenMobileMenu,
  onOpenSearch,
}: {
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
}) {
  const { company, can, plan } = useAuth();
  const notifications = useDemoStore((s) => s.notifications);
  const unreadCount = notifications.filter(
    (n) => n.companyId === company?.id && !n.isRead
  ).length;

  return (
    <header className="h-14 bg-white border-b border-[#E2DACB] px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-md text-[#0B1F3A] hover:bg-[#F5F1E8] cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-md bg-[#F5F1E8] border border-[#DFD6C5] text-xs text-[#5B6472] hover:border-[#C9A24B] w-64 md:w-80 justify-between cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            Search customers, products, bills...
          </span>
          <kbd className="px-1.5 py-0.5 bg-white border border-[#D4CAB7] rounded text-[10px] font-semibold text-[#0B1F3A]">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-2.5">
        <Badge tone="gold" className="hidden md:inline-flex gap-1">
          <ShieldAlert className="w-3 h-3" />
          Demo Mode
        </Badge>
        {plan && (
          <Badge tone="neutral" className="hidden sm:inline-flex">
            {plan.name} Plan
          </Badge>
        )}

        <button
          type="button"
          onClick={onOpenSearch}
          className="sm:hidden p-2 rounded-md text-[#0B1F3A] hover:bg-[#F5F1E8] cursor-pointer"
          aria-label="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {can("pos", "create") && (
          <Link href="/app/pos">
            <Button variant="gold" size="sm" className="hidden sm:inline-flex">
              <Plus className="w-3.5 h-3.5" />
              New Bill (F2)
            </Button>
          </Link>
        )}

        <Link
          href="/app/notifications"
          className="relative p-2 rounded-md text-[#0B1F3A] hover:bg-[#F5F1E8]"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
