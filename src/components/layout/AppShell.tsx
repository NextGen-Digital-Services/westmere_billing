"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock, CheckCircle2, Circle } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";
import { ModuleKey } from "@/lib/types";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileBottomNav } from "./MobileBottomNav";
import { CommandPalette } from "./CommandPalette";
import { ProductTour } from "./ProductTour";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

function resolveRouteModule(pathname: string): ModuleKey {
  if (pathname === "/app") return "dashboard";
  if (pathname.startsWith("/app/pos")) return "pos";
  if (pathname.startsWith("/app/invoices")) return "invoices";
  if (pathname.startsWith("/app/payments")) return "payments";
  if (pathname.startsWith("/app/credit-notes")) return "credit_notes";
  if (pathname.startsWith("/app/customers")) return "customers";
  if (pathname.startsWith("/app/loyalty")) return "loyalty";
  if (pathname.startsWith("/app/coupons")) return "coupons";
  if (pathname.startsWith("/app/products")) return "products";
  if (pathname.startsWith("/app/whatsapp")) return "whatsapp";
  if (pathname.startsWith("/app/finance")) return "finance";
  if (pathname.startsWith("/app/reports")) return "reports";
  if (pathname.startsWith("/app/employees")) return "employees";
  if (pathname.startsWith("/app/notifications")) return "notifications";
  if (pathname.startsWith("/app/settings")) return "settings";
  return "dashboard";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, isAuthenticated, company, can } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace("/login");
    }
  }, [hydrated, isAuthenticated, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "F2") {
        e.preventDefault();
        router.push("/app/pos");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  if (!hydrated || !isAuthenticated || !company) {
    return (
      <div className="min-h-screen bg-[#F5F1E8] p-6 space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const requiredModule = resolveRouteModule(pathname);
  const allowed = can(requiredModule, "view");
  const steps = company.onboardingSteps;
  const allStepsDone =
    steps.addedProduct &&
    steps.addedCustomer &&
    steps.configuredLoyalty &&
    steps.createdInvoice;

  return (
    <div className="min-h-screen flex bg-[#F5F1E8]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main className="flex-1 px-4 lg:px-7 py-5 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto space-y-5">
          {!allStepsDone && pathname === "/app" && (
            <div className="bg-white border border-[#C9A24B] rounded-lg p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#0B1F3A]">
                    Welcome to {company.name} — Workspace Setup Checklist
                  </h2>
                  <p className="text-xs text-[#5B6472]">
                    Complete these 4 quick steps to launch your storefront.
                  </p>
                </div>
                <Link href="/onboarding">
                  <Button size="sm" variant="outline">
                    Open Guided Onboarding
                  </Button>
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {[
                  { label: "Add first product", done: steps.addedProduct, href: "/app/products" },
                  { label: "Add first customer", done: steps.addedCustomer, href: "/app/customers" },
                  { label: "Configure loyalty rules", done: steps.configuredLoyalty, href: "/app/loyalty" },
                  { label: "Create first invoice", done: steps.createdInvoice, href: "/app/pos" },
                ].map((s) => (
                  <Link
                    key={s.label}
                    href={s.href}
                    className="flex items-center gap-2 p-2.5 rounded border border-[#E2DACB] hover:bg-[#FAF7F0]"
                  >
                    {s.done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#C9A24B] shrink-0" />
                    )}
                    <span className={s.done ? "line-through text-[#64748B]" : "font-medium text-[#0B1F3A]"}>
                      {s.label}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {allowed ? (
            children
          ) : (
            <div className="bg-white border border-[#E2DACB] rounded-lg p-10 text-center max-w-md mx-auto my-12">
              <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[#0B1F3A]">Access Denied</h2>
              <p className="text-sm text-[#5B6472] mt-1.5">
                Your current role does not have permission to view this module.
                Contact your store Owner or Admin if you need access.
              </p>
              <div className="mt-5">
                <Link href="/app">
                  <Button>Return to Dashboard</Button>
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>

      <MobileBottomNav onOpenMore={() => setMobileOpen(true)} />
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ProductTour />
    </div>
  );
}
