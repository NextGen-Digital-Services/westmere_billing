"use client";

import React, { useEffect, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { invoiceService } from "@/lib/services/invoiceService";
import { buildCreditNotePdfDoc } from "@/lib/pdf/pdfBuilder";
import { CreditNote } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function CreditNotesPage() {
  const { company, settings } = useAuth();
  const [notes, setNotes] = useState<CreditNote[]>([]);

  useEffect(() => {
    invoiceService.listCreditNotes().then(setNotes);
  }, []);

  const downloadPdf = (cn: CreditNote) => {
    if (!company || !settings) return;
    const doc = buildCreditNotePdfDoc({ creditNote: cn, company, settings });
    doc.save(`${cn.creditNoteNumber}.pdf`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Credit Notes & Refunds" subtitle="Issued credit notes with restock tracking and PDF downloads" />

      {notes.length === 0 ? (
        <EmptyState icon={RotateCcw} title="No credit notes issued" description="Issue a credit note from any active invoice detail page." />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {notes.map((cn) => (
            <Card key={cn.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-[#0B1F3A]">{cn.creditNoteNumber}</h3>
                    <p className="text-xs text-[#5B6472]">Against {cn.invoiceNumber} • {cn.customerName}</p>
                  </div>
                  <Badge tone="gold">{cn.refundMethod}</Badge>
                </div>
                <p className="text-xs text-[#475569]">{cn.reason}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#EFE9DC]">
                  <span className="font-bold text-[#B91C1C]">{formatINR(cn.totalRefundAmount)}</span>
                  <Button size="sm" variant="outline" onClick={() => downloadPdf(cn)}>
                    <Download className="w-3.5 h-3.5" /> Credit Note PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
