"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { customerService, evaluateSegmentMatch } from "@/lib/services/customerService";
import { Customer, CustomerSegment, SegmentRule, SegmentRuleField, SegmentOperator } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default function CustomerSegmentsPage() {
  const [segments, setSegments] = useState<CustomerSegment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedSeg, setSelectedSeg] = useState<CustomerSegment | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [matchType, setMatchType] = useState<"all" | "any">("all");
  const [rules, setRules] = useState<SegmentRule[]>([
    { field: "totalSpent", operator: "gt", value: 15000 },
  ]);

  const load = async () => {
    const [s, c] = await Promise.all([
      customerService.listSegments(),
      customerService.list(),
    ]);
    setSegments(s);
    setCustomers(c);
    if (s.length > 0 && !selectedSeg) setSelectedSeg(s[0]);
  };

  useEffect(() => {
    Promise.all([customerService.listSegments(), customerService.list()]).then(
      ([s, c]) => {
        setSegments(s);
        setCustomers(c);
        if (s.length > 0) setSelectedSeg((prev) => prev ?? s[0]);
      }
    );
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = await customerService.createSegment({
      name,
      description,
      matchType,
      rules,
    });
    toast.success("Segment rule saved");
    setOpen(false);
    setName("");
    setDescription("");
    setSelectedSeg(created);
    load();
  };

  const matchedCustomers = selectedSeg
    ? customers.filter((c) =>
        evaluateSegmentMatch(c, selectedSeg.rules, selectedSeg.matchType)
      )
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Automatic Customer Segments"
        subtitle="Dynamic rule builder evaluating live spend, inactivity, and birthdays"
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Segment Rule
          </Button>
        }
      />

      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-3">
          {segments.map((seg) => {
            const count = customers.filter((c) =>
              evaluateSegmentMatch(c, seg.rules, seg.matchType)
            ).length;
            const active = selectedSeg?.id === seg.id;
            return (
              <Card
                key={seg.id}
                className={`cursor-pointer ${active ? "border-[#C9A24B] bg-[#FCFBF8]" : ""}`}
                onClick={() => setSelectedSeg(seg)}
              >
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A]">{seg.name}</h3>
                      <p className="text-xs text-[#5B6472]">{seg.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await customerService.deleteSegment(seg.id);
                        setSelectedSeg(null);
                        load();
                      }}
                      className="text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <Badge tone="gold">{count} matching customers</Badge>
                    <span className="text-[#5B6472]">Match: {seg.matchType.toUpperCase()}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="lg:col-span-7">
          <CardContent className="p-5 space-y-3">
            <h3 className="text-base font-bold text-[#0B1F3A]">
              {selectedSeg ? `${selectedSeg.name} — Live Matches (${matchedCustomers.length})` : "Select a segment"}
            </h3>
            <div className="max-h-96 overflow-y-auto divide-y divide-[#EFE9DC]">
              {matchedCustomers.slice(0, 40).map((c) => (
                <Link
                  key={c.id}
                  href={`/app/customers/${c.id}`}
                  className="py-2.5 flex items-center justify-between text-sm hover:bg-[#FAF7F0] px-2 rounded"
                >
                  <div>
                    <p className="font-medium text-[#0B1F3A]">{c.name}</p>
                    <p className="text-xs text-[#5B6472]">{c.mobile} • {c.category}</p>
                  </div>
                  <span className="font-semibold text-[#0B1F3A] tabular-nums">
                    {formatINR(c.totalSpent, false)}
                  </span>
                </Link>
              ))}
              {selectedSeg && matchedCustomers.length === 0 && (
                <p className="py-8 text-center text-xs text-[#5B6472]">No customers currently match this rule.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Build Dynamic Segment">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Segment Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Select label="Match Logic" value={matchType} onChange={(e) => setMatchType(e.target.value as "all" | "any")}>
            <option value="all">Match ALL rules (AND)</option>
            <option value="any">Match ANY rule (OR)</option>
          </Select>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-[#475569]">Rules</p>
            {rules.map((r, idx) => (
              <div key={idx} className="grid grid-cols-3 gap-2">
                <select
                  value={r.field}
                  onChange={(e) => {
                    const next = [...rules];
                    next[idx].field = e.target.value as SegmentRuleField;
                    setRules(next);
                  }}
                  className="h-9 px-2 rounded border border-[#D4CAB7] text-xs"
                >
                  <option value="totalSpent">Total Spent (₹)</option>
                  <option value="totalInvoices">Invoices Count</option>
                  <option value="inactiveDays">Inactive Days</option>
                  <option value="birthdayMonth">Birthday Month (1-12)</option>
                  <option value="pendingAmount">Pending Balance (₹)</option>
                </select>
                <select
                  value={r.operator}
                  onChange={(e) => {
                    const next = [...rules];
                    next[idx].operator = e.target.value as SegmentOperator;
                    setRules(next);
                  }}
                  className="h-9 px-2 rounded border border-[#D4CAB7] text-xs"
                >
                  <option value="gt">&gt;</option>
                  <option value="gte">&gt;=</option>
                  <option value="lt">&lt;</option>
                  <option value="eq">=</option>
                </select>
                <input
                  value={r.value}
                  onChange={(e) => {
                    const next = [...rules];
                    next[idx].value = e.target.value;
                    setRules(next);
                  }}
                  className="h-9 px-2 rounded border border-[#D4CAB7] text-xs"
                />
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setRules([...rules, { field: "totalInvoices", operator: "gte", value: 2 }])}
            >
              + Add Rule
            </Button>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Segment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
