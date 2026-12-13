"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Download, FileText } from "lucide-react";
import { reportService } from "@/lib/services/reportService";
import { buildReportPdfDoc } from "@/lib/pdf/pdfBuilder";
import { exportToCSV, exportToExcel } from "@/lib/utils/export";
import { buildReportView, RawReportData, REPORT_TYPES, ReportKey } from "@/lib/utils/reportBuilder";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReportsPage() {
  const [reportKey, setReportKey] = useState<ReportKey>("monthly_sales");
  const [startDate, setStartDate] = useState("2026-01-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [raw, setRaw] = useState<RawReportData | null>(null);

  useEffect(() => {
    reportService.getReportData(reportKey, startDate, endDate).then(setRaw);
  }, [reportKey, startDate, endDate]);

  const built = useMemo(() => buildReportView(raw, reportKey), [raw, reportKey]);
  const activeTitle = REPORT_TYPES.find((r) => r.key === reportKey)?.label || "Report";

  const handleExportPdf = () => {
    if (!raw) return;
    const doc = buildReportPdfDoc({
      title: activeTitle,
      subtitle: `${startDate} to ${endDate}`,
      companyName: raw.companyName,
      headers: built.headers,
      rows: built.rows,
      summaryPairs: built.summary,
    });
    doc.save(`${reportKey}-report.pdf`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Generate live reports and export to PDF, Excel (.xlsx), or CSV"
        actions={
          <>
            <Button size="sm" variant="outline" onClick={handleExportPdf}><FileText className="w-3.5 h-3.5" /> PDF</Button>
            <Button size="sm" variant="outline" onClick={() => exportToExcel(`${reportKey}.xlsx`, activeTitle, built.headers, built.rows)}><Download className="w-3.5 h-3.5" /> Excel</Button>
            <Button size="sm" variant="outline" onClick={() => exportToCSV(`${reportKey}.csv`, built.headers, built.rows)}><Download className="w-3.5 h-3.5" /> CSV</Button>
          </>
        }
      />

      <div className="bg-white border border-[#E2DACB] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {REPORT_TYPES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setReportKey(r.key)}
              className={`px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer ${
                reportKey === r.key ? "bg-[#0B1F3A] text-white" : "bg-[#F5F1E8] text-[#475569] hover:text-[#0B1F3A]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-8 px-2 border border-[#D4CAB7] rounded" />
          <span>to</span>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-8 px-2 border border-[#D4CAB7] rounded" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{activeTitle} Visualization</CardTitle>
          <div className="flex gap-4 text-xs font-semibold text-[#0B1F3A]">
            {built.summary.map(([k, v]) => <span key={k}>{k}: {v}</span>)}
          </div>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={built.chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#0B1F3A" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8F5EE] border-b border-[#E2DACB] text-[11px] uppercase text-[#475569]">
                {built.headers.map((h) => <th key={h} className="px-4 py-2.5">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DC]">
              {built.rows.slice(0, 50).map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, ci) => <td key={ci} className="px-4 py-2.5">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
