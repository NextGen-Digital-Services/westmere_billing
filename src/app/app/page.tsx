"use client";

import React, { useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import { DateRangeFilter, reportService } from "@/lib/services/reportService";
import { useAuth } from "@/lib/hooks/useAuth";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardKpiGrid } from "@/components/dashboard/DashboardKpiGrid";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { DashboardTables } from "@/components/dashboard/DashboardTables";

type DashboardData = Awaited<ReturnType<typeof reportService.getDashboardMetrics>>;

export default function DashboardPage() {
  const { company } = useAuth();
  const [filter, setFilter] = useState<DateRangeFilter>({ preset: "year" });
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    reportService
      .getDashboardMetrics(filter)
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, company?.id]);

  const updateFilter = (updater: (prev: DateRangeFilter) => DateRangeFilter) => {
    setLoading(true);
    setFilter(updater);
  };

  const presets: { key: DateRangeFilter["preset"]; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "week", label: "This Week" },
    { key: "month", label: "This Month" },
    { key: "year", label: "This Year" },
    { key: "custom", label: "Custom" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Executive Dashboard"
        subtitle={`Live business metrics for ${company?.name ?? ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#E2DACB] p-1 rounded-md">
            {presets.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() =>
                  updateFilter((prev) => ({
                    ...prev,
                    preset: p.key,
                    startDate: prev.startDate || "2026-01-01",
                    endDate: prev.endDate || "2026-12-31",
                  }))
                }
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  filter.preset === p.key
                    ? "bg-[#0B1F3A] text-white"
                    : "text-[#5B6472] hover:text-[#0B1F3A]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />

      {filter.preset === "custom" && (
        <div className="bg-white border border-[#E2DACB] rounded-lg p-3 flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-[#0B1F3A]">
            <Calendar className="w-3.5 h-3.5 text-[#C9A24B]" />
            Custom Date Range:
          </span>
          <input
            type="date"
            value={filter.startDate || "2026-01-01"}
            onChange={(e) =>
              updateFilter((prev) => ({ ...prev, startDate: e.target.value }))
            }
            className="h-8 px-2 border border-[#D4CAB7] rounded"
          />
          <span>to</span>
          <input
            type="date"
            value={filter.endDate || "2026-12-31"}
            onChange={(e) =>
              updateFilter((prev) => ({ ...prev, endDate: e.target.value }))
            }
            className="h-8 px-2 border border-[#D4CAB7] rounded"
          />
        </div>
      )}

      {loading || !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <>
          <DashboardKpiGrid kpis={data.kpis} />
          <DashboardCharts
            dailySales={data.dailySales}
            monthlySales={data.monthlySales}
            paymentSummary={data.paymentSummary}
          />
          <DashboardTables
            topProducts={data.topProducts}
            recentInvoices={data.recentInvoices}
            recentTransactions={data.recentTransactions}
            recentCustomers={data.recentCustomers}
          />
        </>
      )}
    </div>
  );
}
