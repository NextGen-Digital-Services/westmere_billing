"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, Copy, Download, Mail, MessageSquare, Printer, RotateCcw, Wallet, XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { invoiceService } from "@/lib/services/invoiceService";
import { buildInvoicePdfDoc } from "@/lib/pdf/pdfBuilder";
import { Invoice, Payment } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { amountInWordsINR, formatINR, generateId } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/modal";
import { PdfPreviewModal } from "@/components/invoices/PdfPreviewModal";
import { WhatsAppShareModal } from "@/components/invoices/WhatsAppShareModal";
import { CreditNoteModal, RecordPaymentModal } from "@/components/invoices/InvoiceActionModals";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { company, settings, canSpecial } = useAuth();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [cnOpen, setCnOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [inv, allPay] = await Promise.all([
        invoiceService.getById(params.id),
        invoiceService.listPayments(),
      ]);
      setInvoice(inv);
      setPayments(allPay.filter((p) => p.invoiceId === params.id));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      invoiceService.getById(params.id),
      invoiceService.listPayments(),
    ])
      .then(([inv, allPay]) => {
        setInvoice(inv);
        setPayments(allPay.filter((p) => p.invoiceId === params.id));
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <Skeleton className="h-96 w-full" />;
  if (!invoice || !company || !settings) {
    return (
      <Card><CardContent className="p-8 text-center space-y-3">
        <h2 className="text-lg font-bold text-[#0B1F3A]">Invoice Not Found</h2>
        <Link href="/app/invoices"><Button>Back to Invoices</Button></Link>
      </CardContent></Card>
    );
  }

  const handleDuplicate = async () => {
    const cloned = await invoiceService.create({
      idempotencyKey: generateId("dup"),
      customerId: invoice.customerId,
      placeOfSupplyState: invoice.placeOfSupplyState,
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      items: invoice.items.map((it) => ({
        productId: it.productId,
        productName: it.productName,
        sku: it.sku,
        hsnCode: it.hsnCode,
        unit: it.unit,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        discountPercent: it.discountPercent,
        gstRate: it.gstRate,
      })),
      invoiceDiscountType: invoice.invoiceDiscountType,
      invoiceDiscountValue: invoice.invoiceDiscountValue,
      loyaltyPointsToRedeem: 0,
      shippingCharges: invoice.shippingCharges,
      additionalCharges: invoice.additionalCharges,
      payments: [],
      saveAsDraft: true,
    });
    toast.success(`Duplicated as Draft ${cloned.invoiceNumber}`);
    router.push(`/app/invoices/${cloned.id}`);
  };

  const handleCancel = async () => {
    try {
      await invoiceService.cancelInvoice(invoice.id, "Cancelled by authorized staff");
      toast.success("Invoice cancelled & stock/loyalty/payments reversed");
      setCancelOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel");
    }
  };

  const handleSendEmail = async () => {
    await invoiceService.sendEmailSimulated(invoice.id, "customer@example.in");
    toast.success("Simulated email dispatched & logged in audit trail");
  };

  const handleQuickPdf = () => {
    const doc = buildInvoicePdfDoc({ invoice, company, settings, payments });
    doc.save(`${invoice.invoiceNumber.replace(/\//g, "-")}.pdf`);
  };

  const handleFinalizeDraft = async () => {
    await invoiceService.updateDraft(invoice.id, { finalize: true });
    toast.success("Draft finalized to Unpaid");
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Invoice ${invoice.invoiceNumber}`}
        subtitle={`${invoice.customerName} • Issued ${invoice.invoiceDate.slice(0, 10)} • Due ${invoice.dueDate.slice(0, 10)}`}
        actions={
          <>
            <Link href="/app/invoices"><Button size="sm" variant="outline"><ArrowLeft className="w-3.5 h-3.5" /> Back</Button></Link>
            <Button size="sm" variant="outline" onClick={() => setPdfOpen(true)}><Printer className="w-3.5 h-3.5" /> Preview / Print</Button>
            <Button size="sm" variant="outline" onClick={handleQuickPdf}><Download className="w-3.5 h-3.5" /> PDF</Button>
            <Button size="sm" variant="gold" onClick={() => setWaOpen(true)}><MessageSquare className="w-3.5 h-3.5" /> WhatsApp</Button>
            <Button size="sm" variant="outline" onClick={handleSendEmail}><Mail className="w-3.5 h-3.5" /> Email</Button>
            <Button size="sm" variant="outline" onClick={handleDuplicate}><Copy className="w-3.5 h-3.5" /> Duplicate</Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2DACB] rounded-lg p-4">
        <div className="flex items-center gap-3">
          <Badge tone={invoice.status === "Paid" ? "success" : invoice.status === "Overdue" || invoice.status === "Cancelled" ? "danger" : "warning"}>
            {invoice.status}
          </Badge>
          <span className="text-xs text-[#5B6472]">
            Supply: {invoice.placeOfSupplyState} ({invoice.isInterState ? "IGST" : "CGST+SGST"})
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {invoice.status === "Draft" && (
            <Button size="sm" onClick={handleFinalizeDraft}>Finalize Draft</Button>
          )}
          {invoice.pendingAmount > 0 && invoice.status !== "Cancelled" && invoice.status !== "Draft" && (
            <Button size="sm" onClick={() => setPayOpen(true)}><Wallet className="w-3.5 h-3.5" /> Record Payment</Button>
          )}
          {invoice.status !== "Cancelled" && invoice.status !== "Draft" && invoice.status !== "Refunded" && (
            <Button size="sm" variant="outline" onClick={() => setCnOpen(true)}><RotateCcw className="w-3.5 h-3.5" /> Credit Note / Refund</Button>
          )}
          {canSpecial("cancel_invoice") && invoice.status !== "Cancelled" && invoice.status !== "Refunded" && (
            <Button size="sm" variant="danger" onClick={() => setCancelOpen(true)}><XCircle className="w-3.5 h-3.5" /> Cancel Invoice</Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8F5EE] border-b border-[#E2DACB] text-[11px] uppercase text-[#475569]">
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5">HSN</th>
                <th className="px-4 py-2.5 text-right">Qty</th>
                <th className="px-4 py-2.5 text-right">Rate</th>
                <th className="px-4 py-2.5 text-right">Taxable</th>
                <th className="px-4 py-2.5 text-right">GST</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DC]">
              {invoice.items.map((it) => (
                <tr key={it.id}>
                  <td className="px-4 py-3 font-medium text-[#0B1F3A]">{it.productName} <span className="text-[#5B6472]">({it.sku})</span></td>
                  <td className="px-4 py-3">{it.hsnCode}</td>
                  <td className="px-4 py-3 text-right">{it.quantity} {it.unit}</td>
                  <td className="px-4 py-3 text-right">{formatINR(it.unitPrice)}</td>
                  <td className="px-4 py-3 text-right">{formatINR(it.taxableValue)}</td>
                  <td className="px-4 py-3 text-right">{it.gstRate}% ({formatINR(it.cgstAmount + it.sgstAmount + it.igstAmount)})</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(it.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Payment History & Words</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-xs">
            <p className="text-[#475569]"><strong>Amount in Words:</strong> {amountInWordsINR(invoice.grandTotal)}</p>
            <div className="divide-y divide-[#EFE9DC] border-t border-[#EFE9DC] pt-2">
              {payments.map((p) => (
                <div key={p.id} className="py-2 flex justify-between">
                  <span>{p.paymentDate.slice(0, 10)} • {p.method} ({p.status})</span>
                  <span className="font-semibold">{formatINR(p.amount)}</span>
                </div>
              ))}
              {payments.length === 0 && <p className="py-2 text-[#5B6472]">No payments recorded yet.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Tax & Total Breakup</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(invoice.subtotal)}</span></div>
            <div className="flex justify-between text-[#166534]"><span>Total Discounts</span><span>-{formatINR(invoice.itemDiscountTotal + invoice.invoiceDiscountAmount + invoice.couponDiscount + invoice.loyaltyDiscount)}</span></div>
            <div className="flex justify-between"><span>Taxable Total</span><span>{formatINR(invoice.taxableTotal)}</span></div>
            {invoice.isInterState ? (
              <div className="flex justify-between"><span>IGST</span><span>{formatINR(invoice.igstTotal)}</span></div>
            ) : (
              <>
                <div className="flex justify-between"><span>CGST</span><span>{formatINR(invoice.cgstTotal)}</span></div>
                <div className="flex justify-between"><span>SGST</span><span>{formatINR(invoice.sgstTotal)}</span></div>
              </>
            )}
            <div className="flex justify-between pt-2 border-t border-[#E2DACB] text-base font-bold text-[#0B1F3A]">
              <span>Grand Total</span><span>{formatINR(invoice.grandTotal)}</span>
            </div>
            <div className="flex justify-between"><span>Paid</span><span className="text-[#166534] font-semibold">{formatINR(invoice.paidAmount)}</span></div>
            <div className="flex justify-between"><span>Pending</span><span className="text-[#B45309] font-semibold">{formatINR(invoice.pendingAmount)}</span></div>
          </CardContent>
        </Card>
      </div>

      <PdfPreviewModal open={pdfOpen} onClose={() => setPdfOpen(false)} invoice={invoice} company={company} settings={settings} payments={payments} />
      <WhatsAppShareModal open={waOpen} onClose={() => setWaOpen(false)} invoice={invoice} />
      <RecordPaymentModal open={payOpen} onClose={() => setPayOpen(false)} invoice={invoice} onDone={load} />
      <CreditNoteModal open={cnOpen} onClose={() => setCnOpen(false)} invoice={invoice} onDone={load} />
      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        danger
        title="Cancel Invoice?"
        message={`Cancelling ${invoice.invoiceNumber} will reverse inventory stock, loyalty points earned/redeemed, coupon usage, and payment records.`}
        confirmLabel="Cancel Invoice"
      />
    </div>
  );
}
