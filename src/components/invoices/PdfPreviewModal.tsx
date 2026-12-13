"use client";

import React, { useMemo } from "react";
import { Download, Printer } from "lucide-react";
import { buildInvoicePdfDoc } from "@/lib/pdf/pdfBuilder";
import { Company, CompanySettings, Invoice, Payment } from "@/lib/types";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export function PdfPreviewModal({
  open,
  onClose,
  invoice,
  company,
  settings,
  payments,
}: {
  open: boolean;
  onClose: () => void;
  invoice: Invoice;
  company: Company;
  settings: CompanySettings;
  payments: Payment[];
}) {
  const blobUrl = useMemo(() => {
    if (!open) return "";
    const doc = buildInvoicePdfDoc({ invoice, company, settings, payments });
    return doc.output("bloburl").toString();
  }, [open, invoice, company, settings, payments]);

  const handleDownload = () => {
    const doc = buildInvoicePdfDoc({ invoice, company, settings, payments });
    doc.save(`${invoice.invoiceNumber.replace(/\//g, "-")}.pdf`);
  };

  const handlePrint = () => {
    const doc = buildInvoicePdfDoc({ invoice, company, settings, payments });
    doc.autoPrint();
    window.open(doc.output("bloburl").toString(), "_blank");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`PDF Preview — ${invoice.invoiceNumber}`}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-3">
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={handlePrint}>
            <Printer className="w-3.5 h-3.5" /> Print
          </Button>
          <Button size="sm" onClick={handleDownload}>
            <Download className="w-3.5 h-3.5" /> Download PDF
          </Button>
        </div>
        {blobUrl && (
          <iframe
            src={blobUrl}
            title="Invoice PDF Preview"
            className="w-full h-[65vh] border border-[#E2DACB] rounded"
          />
        )}
      </div>
    </Modal>
  );
}
