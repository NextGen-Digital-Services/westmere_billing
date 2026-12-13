"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  Users,
  Package,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function MobileBottomNav({ onOpenMore }: { onOpenMore: () => void }) {
  const pathname = usePathname();

  const items = [
    { label: "Dashboard", href: "/app", icon: LayoutDashboard },
    { label: "POS", href: "/app/pos", icon: Receipt },
    { label: "Customers", href: "/app/customers", icon: Users },
    { label: "Products", href: "/app/products", icon: Package },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2DACB] h-16 grid grid-cols-5 no-print">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/app"
            ? pathname === "/app"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-[11px] font-medium",
              active ? "text-[#0B1F3A] bg-[#F7F0DE]" : "text-[#5B6472]"
            )}
          >
            <Icon className={cn("w-4 h-4", active && "text-[#C9A24B]")} />
            <span>{item.label}</span>
          </Link>
        );
      })}
      <button
        type="button"
        onClick={onOpenMore}
        className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#5B6472] cursor-pointer"
      >
        <Menu className="w-4 h-4" />
        <span>More</span>
      </button>
    </nav>
  );
}
