"use client";

import React, { useEffect, useState } from "react";
import { Building2, FileText, HardDrive, IndianRupee, MessageSquare, Users } from "lucide-react";
import { adminService } from "@/lib/services/adminService";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

type Overview = Awaited<ReturnType<typeof adminService.getPlatformOverview>>;

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState<Overview | null>(null);

  useEffect(() => {
    adminService.getPlatformOverview().then(setData);
  }, []);

  if (!data) return <Skeleton className="h-96 w-full" />;

  const kpis = [
    { label: "Total Companies", value: String(data.totalCompanies), sub: `${data.activeCompanies} active • ${data.trialCompanies} trial • ${data.suspendedCompanies} suspended`, icon: Building2 },
    { label: "Subscription MRR/ARR", value: formatINR(data.platformRevenue, false), sub: "Across active subscriptions", icon: IndianRupee },
    { label: "Platform Users", value: String(data.totalUsers), sub: "Employees across all tenants", icon: Users },
    { label: "Total Invoices", value: String(data.totalInvoices), sub: "Processed platform-wide", icon: FileText },
    { label: "Storage Usage", value: `${data.totalStorageMb} MB`, sub: "Media & PDF archives", icon: HardDrive },
    { label: "WhatsApp Dispatches", value: String(data.totalWhatsappMessages), sub: "Simulated Cloud API logs", icon: MessageSquare },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Overview"
        subtitle="Multi-tenant health metrics — tenant customer financial data remains strictly private"
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <CardContent className="p-5 flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-[#5B6472]">{k.label}</p>
                  <p className="text-2xl font-bold text-[#0B1F3A] mt-1">{k.value}</p>
                  <p className="text-xs text-[#5B6472] mt-1">{k.sub}</p>
                </div>
                <div className="w-9 h-9 rounded bg-[#F7F0DE] text-[#0B1F3A] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Support Tickets & Platform Events</CardTitle></CardHeader>
        <CardContent className="p-0 divide-y divide-[#EFE9DC]">
          {data.tickets.map((t) => (
            <div key={t.id} className="px-5 py-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-[#0B1F3A]">{t.subject}</p>
                <p className="text-[#5B6472]">{t.companyName} • {t.category}</p>
              </div>
              <Badge tone={t.status === "Open" ? "danger" : t.status === "In Progress" ? "gold" : "success"}>
                {t.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
