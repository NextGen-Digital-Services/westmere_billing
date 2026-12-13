"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { customerService } from "@/lib/services/customerService";
import { invoiceService } from "@/lib/services/invoiceService";
import { loyaltyService } from "@/lib/services/loyaltyService";
import { whatsappService } from "@/lib/services/whatsappService";
import { couponService } from "@/lib/services/couponService";
import {
  Coupon, CreditNote, Customer, Invoice, LoyaltyAccount, LoyaltyTransaction, Payment, WhatsAppMessage,
} from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomerQrCard } from "@/components/customers/CustomerQrCard";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";

type TabKey = "overview" | "invoices" | "payments" | "refunds" | "loyalty" | "comms" | "notes";

export default function CustomerProfilePage() {
  const params = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [loyAcc, setLoyAcc] = useState<LoyaltyAccount | null>(null);
  const [loyTxs, setLoyTxs] = useState<LoyaltyTransaction[]>([]);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [tab, setTab] = useState<TabKey>("overview");
  const [noteText, setNoteText] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    customerService.getById(params.id).then(async (c) => {
      if (!active) return;
      setCustomer(c);
      if (!c) {
        setLoading(false);
        return;
      }
      const [allInv, allPay, allCn, acc, txs, msgs, cpns] = await Promise.all([
        invoiceService.list(),
        invoiceService.listPayments(),
        invoiceService.listCreditNotes(),
        loyaltyService.getAccountByCustomer(c.id),
        loyaltyService.listTransactions(c.id),
        whatsappService.listMessages(),
        couponService.list(),
      ]);
      if (!active) return;
      setInvoices(allInv.filter((i) => i.customerId === c.id));
      setPayments(allPay.filter((p) => p.customerId === c.id));
      setCreditNotes(allCn.filter((cn) => cn.customerId === c.id));
      setLoyAcc(acc);
      setLoyTxs(txs);
      setMessages(msgs.filter((m) => m.customerId === c.id));
      setCoupons(cpns.filter((cp) => cp.status === "active"));
      setLoading(false);
    });
    return () => { active = false; };
  }, [params.id]);

  if (loading) return <Skeleton className="h-96 w-full" />;
  if (!customer) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <h2 className="text-lg font-bold text-[#0B1F3A]">Customer Not Found</h2>
          <p className="text-xs text-[#5B6472]">This customer does not exist in your workspace.</p>
          <Link href="/app/customers"><Button>Back to Customers</Button></Link>
        </CardContent>
      </Card>
    );
  }

  const toggleOptIn = async () => {
    const updated = await customerService.update(customer.id, {
      whatsappOptIn: !customer.whatsappOptIn,
    });
    setCustomer(updated);
    toast.success(`WhatsApp consent ${updated.whatsappOptIn ? "enabled" : "disabled"}`);
  };

  const addNote = async () => {
    if (!noteText.trim()) return;
    const updated = await customerService.addNote(customer.id, noteText);
    setCustomer(updated);
    setNoteText("");
    toast.success("Note saved");
  };

  const removeNote = async (noteId: string) => {
    const updated = await customerService.deleteNote(customer.id, noteId);
    setCustomer(updated);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={customer.name}
        subtitle={`${customer.customerCode} • ${customer.mobile} • ${customer.city}, ${customer.state}`}
        actions={
          <>
            <Link href="/app/customers">
              <Button variant="outline" size="sm"><ArrowLeft className="w-3.5 h-3.5" /> Back</Button>
            </Link>
            <Button variant="outline" size="sm" onClick={toggleOptIn}>
              WhatsApp: {customer.whatsappOptIn ? "Opted In" : "Opted Out"}
            </Button>
            <Button size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="w-3.5 h-3.5" /> Edit Profile
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-white border border-[#E2DACB] p-1.5 rounded-lg">
        {(
          [
            ["overview", "Overview & QR"],
            ["invoices", `Invoices (${invoices.length})`],
            ["payments", `Payments (${payments.length})`],
            ["refunds", `Refunds (${creditNotes.length})`],
            ["loyalty", `Loyalty Ledger (${loyTxs.length})`],
            ["comms", `WhatsApp (${messages.length})`],
            ["notes", `Notes (${customer.notes.length})`],
          ] as [TabKey, string][]
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
              tab === k ? "bg-[#0B1F3A] text-white" : "text-[#5B6472] hover:text-[#0B1F3A]"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Total Purchases", String(customer.totalPurchases)],
              ["Total Spent", formatINR(customer.totalSpent, false)],
              ["Total Invoices", String(customer.totalInvoices)],
              ["Pending Balance", formatINR(customer.pendingAmount, false)],
              ["Avg Order Value", formatINR(customer.averageOrderValue, false)],
              ["Loyalty Points", String(loyAcc?.pointsBalance ?? 0)],
              ["Points Earned", String(loyAcc?.totalEarned ?? 0)],
              ["Category", customer.category],
            ].map(([k, v]) => (
              <Card key={k}>
                <CardContent className="p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-[#5B6472]">{k}</p>
                  <p className="text-base font-bold text-[#0B1F3A] mt-1">{v}</p>
                </CardContent>
              </Card>
            ))}
            <Card className="col-span-2 sm:col-span-4">
              <CardContent className="p-4 space-y-2">
                <p className="text-xs font-bold uppercase text-[#5B6472]">Active Store Coupons</p>
                <div className="flex flex-wrap gap-2">
                  {coupons.map((cp) => (
                    <Badge key={cp.id} tone="gold">{cp.code} — {cp.name}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="lg:col-span-5">
            <CustomerQrCard customer={customer} />
          </div>
        </div>
      )}

      {tab === "invoices" && (
        <Card><CardContent className="p-0 divide-y divide-[#EFE9DC]">
          {invoices.map((inv) => (
            <Link key={inv.id} href={`/app/invoices/${inv.id}`} className="px-5 py-3 flex justify-between hover:bg-[#FAF7F0] text-sm">
              <span><strong>{inv.invoiceNumber}</strong> • {inv.invoiceDate.slice(0, 10)}</span>
              <span>{formatINR(inv.grandTotal)} <Badge tone="neutral">{inv.status}</Badge></span>
            </Link>
          ))}
          {invoices.length === 0 && <p className="p-5 text-sm text-[#5B6472]">No invoices yet.</p>}
        </CardContent></Card>
      )}

      {tab === "payments" && (
        <Card><CardContent className="p-0 divide-y divide-[#EFE9DC]">
          {payments.map((p) => (
            <div key={p.id} className="px-5 py-3 flex justify-between text-sm">
              <span>{p.invoiceNumber} • {p.method} • {p.paymentDate.slice(0, 10)}</span>
              <span className="font-semibold text-[#166534]">{formatINR(p.amount)}</span>
            </div>
          ))}
          {payments.length === 0 && <p className="p-5 text-sm text-[#5B6472]">No payments recorded.</p>}
        </CardContent></Card>
      )}

      {tab === "refunds" && (
        <Card><CardContent className="p-0 divide-y divide-[#EFE9DC]">
          {creditNotes.map((cn) => (
            <div key={cn.id} className="px-5 py-3 flex justify-between text-sm">
              <span>{cn.creditNoteNumber} ({cn.invoiceNumber}) — {cn.reason}</span>
              <span className="font-semibold text-[#B91C1C]">{formatINR(cn.totalRefundAmount)}</span>
            </div>
          ))}
          {creditNotes.length === 0 && <p className="p-5 text-sm text-[#5B6472]">No credit notes or refunds.</p>}
        </CardContent></Card>
      )}

      {tab === "loyalty" && (
        <Card><CardContent className="p-0 divide-y divide-[#EFE9DC]">
          {loyTxs.map((tx) => (
            <div key={tx.id} className="px-5 py-3 flex justify-between text-sm">
              <span>{tx.reason} • {tx.createdAt.slice(0, 10)}</span>
              <span className={tx.pointsDelta >= 0 ? "text-[#166534] font-semibold" : "text-[#B91C1C] font-semibold"}>
                {tx.pointsDelta > 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts (Bal: {tx.runningBalance})
              </span>
            </div>
          ))}
        </CardContent></Card>
      )}

      {tab === "comms" && (
        <Card><CardContent className="p-0 divide-y divide-[#EFE9DC]">
          {messages.map((m) => (
            <div key={m.id} className="px-5 py-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <strong>{m.templateName}</strong>
                <Badge tone={m.status === "Failed" ? "danger" : "success"}>{m.status}</Badge>
              </div>
              <p className="text-xs text-[#475569]">{m.renderedBody}</p>
            </div>
          ))}
          {messages.length === 0 && <p className="p-5 text-sm text-[#5B6472]">No WhatsApp messages sent to this customer.</p>}
        </CardContent></Card>
      )}

      {tab === "notes" && (
        <Card><CardContent className="p-5 space-y-4">
          <div className="flex gap-2">
            <input
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add customer preference or follow-up note..."
              className="flex-1 h-9 px-3 rounded border border-[#D4CAB7] text-sm"
            />
            <Button size="sm" onClick={addNote}><Plus className="w-3.5 h-3.5" /> Add Note</Button>
          </div>
          <div className="space-y-2">
            {customer.notes.map((n) => (
              <div key={n.id} className="p-3 rounded border border-[#E2DACB] flex justify-between gap-3 text-sm">
                <div>
                  <p>{n.content}</p>
                  <p className="text-[11px] text-[#5B6472] mt-1">{n.createdBy} • {n.createdAt.slice(0, 10)}</p>
                </div>
                <button type="button" onClick={() => removeNote(n.id)} className="text-[#B91C1C] cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}

      <CustomerFormModal open={editOpen} onClose={() => setEditOpen(false)} customer={customer} onSaved={setCustomer} />
    </div>
  );
}
