"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";
import { adminService } from "@/lib/services/adminService";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "@/components/ui/skeleton";

const SA_NAV = [
  { label: "Platform Overview", href: "/super-admin", icon: LayoutDashboard },
  { label: "Companies & Privacy", href: "/super-admin/companies", icon: Building2 },
  { label: "Subscription Plans", href: "/super-admin/plans", icon: CreditCard },
  { label: "Support Tickets", href: "/super-admin/support", icon: LifeBuoy },
  { label: "Platform Audit Logs", href: "/super-admin/audit-logs", icon: ScrollText },
];

export function SuperAdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, isSuperAdmin, superAdminEmail } = useAuth();

  const isLoginPage = pathname === "/super-admin/login";

  useEffect(() => {
    if (hydrated && !isLoginPage && !isSuperAdmin) {
      router.replace("/super-admin/login");
    }
  }, [hydrated, isLoginPage, isSuperAdmin, router]);

  if (isLoginPage) return <>{children}</>;

  if (!hydrated || !isSuperAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F1E8] p-6">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F1E8]">
      <aside className="w-full lg:w-64 bg-[#0B1F3A] text-white shrink-0 flex flex-col">
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-[#C9A24B] text-[#0B1F3A] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Westmere Platform</p>
            <p className="text-[11px] text-[#C9A24B]">Super Admin Tower</p>
          </div>
        </div>

        <nav className="flex-1 p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {SA_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-[#C9A24B] text-[#0B1F3A] font-semibold"
                    : "text-white/80 hover:bg-white/10"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 flex items-center justify-between text-xs">
          <span className="truncate text-white/75">{superAdminEmail}</span>
          <button
            type="button"
            onClick={() => {
              adminService.logoutSuperAdmin();
              router.push("/super-admin/login");
            }}
            className="p-1.5 rounded hover:bg-white/10 text-white/75 hover:text-white cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 lg:p-8 max-w-7xl w-full mx-auto space-y-5">
        {children}
      </main>
    </div>
  );
}
