"use client";

import React, { useEffect, useState } from "react";
import { adminService } from "@/lib/services/adminService";
import { AuditLog } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SuperAdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    adminService.getPlatformOverview().then((res) => setLogs(res.auditLogs));
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader title="Platform & Privacy Audit Logs" subtitle="Immutable log of tenant governance, plan changes, and sensitive data access requests" />
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8F5EE] border-b border-[#E2DACB] text-[11px] uppercase text-[#475569]">
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Scope</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DC]">
              {logs.slice(0, 60).map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 text-[#5B6472] whitespace-nowrap">{l.createdAt.slice(0, 16).replace("T", " ")}</td>
                  <td className="px-4 py-2.5"><Badge tone={l.companyId === "PLATFORM" ? "navy" : "neutral"}>{l.companyId}</Badge></td>
                  <td className="px-4 py-2.5 font-medium text-[#0B1F3A]">{l.actorName}</td>
                  <td className="px-4 py-2.5 font-mono">{l.action}</td>
                  <td className="px-4 py-2.5 text-[#475569]">{l.afterSummary || l.beforeSummary || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
