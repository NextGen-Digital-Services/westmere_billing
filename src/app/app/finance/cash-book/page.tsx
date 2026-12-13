"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { expenseService } from "@/lib/services/expenseService";
import { CashBookEntry } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default function CashBookPage() {
  const [openingBalance, setOpeningBalance] = useState(0);
  const [closingBalance, setClosingBalance] = useState(0);
  const [entries, setEntries] = useState<CashBookEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"in" | "out">("in");
  const [amount, setAmount] = useState(0);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const load = async () => {
    const res = await expenseService.listCashBook();
    setOpeningBalance(res.openingBalance);
    setClosingBalance(res.closingBalance);
    setEntries(res.entries);
  };

  useEffect(() => {
    expenseService.listCashBook().then((res) => {
      setOpeningBalance(res.openingBalance);
      setClosingBalance(res.closingBalance);
      setEntries(res.entries);
    });
  }, []);

  const totalIn = entries.filter((e) => e.type === "in").reduce((s, e) => s + e.amount, 0);
  const totalOut = entries.filter((e) => e.type === "out").reduce((s, e) => s + e.amount, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await expenseService.addCashBookEntry({ date, type, description, amount });
    toast.success("Cash book entry recorded");
    setOpen(false);
    setDescription("");
    setAmount(0);
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Daily Cash Book"
        subtitle="Automatically fed by Cash POS payments & Cash expenses plus manual till entries"
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="w-3.5 h-3.5" /> Manual Entry</Button>}
      />

      <div className="grid sm:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Opening Balance</p><p className="text-xl font-bold text-[#0B1F3A] mt-1">{formatINR(openingBalance)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Total Cash In</p><p className="text-xl font-bold text-[#166534] mt-1">+{formatINR(totalIn)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Total Cash Out</p><p className="text-xl font-bold text-[#B91C1C] mt-1">-{formatINR(totalOut)}</p></CardContent></Card>
        <Card><CardContent className="p-4 bg-[#0B1F3A] text-white rounded-lg"><p className="text-xs uppercase text-[#C9A24B] font-semibold">Closing Balance</p><p className="text-xl font-bold mt-1">{formatINR(closingBalance)}</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DACB] bg-[#F8F5EE] text-[11px] uppercase text-[#475569]">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Description</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DC]">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 text-xs text-[#5B6472]">{e.date}</td>
                  <td className="px-4 py-2.5"><Badge tone="neutral">{e.source}</Badge></td>
                  <td className="px-4 py-2.5 text-[#0B1F3A]">{e.description}</td>
                  <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${e.type === "in" ? "text-[#166534]" : "text-[#B91C1C]"}`}>
                    {e.type === "in" ? "+" : "-"}{formatINR(e.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Manual Cash Book Entry">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={type} onChange={(e) => setType(e.target.value as "in" | "out")}>
              <option value="in">Cash In (+)</option>
              <option value="out">Cash Out (-)</option>
            </Select>
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <Input label="Amount (₹)" type="number" min={1} required value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          <Input label="Description" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Owner petty cash deposit / bank drop" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Record Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
