"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { customerService } from "@/lib/services/customerService";
import { Customer, CustomerGroup } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function CustomerGroupsPage() {
  const [groups, setGroups] = useState<CustomerGroup[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#0B1F3A");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const load = async () => {
    const [g, c] = await Promise.all([
      customerService.listGroups(),
      customerService.list(),
    ]);
    setGroups(g);
    setCustomers(c);
  };

  useEffect(() => {
    Promise.all([customerService.listGroups(), customerService.list()]).then(
      ([g, c]) => {
        setGroups(g);
        setCustomers(c);
      }
    );
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await customerService.createGroup({
      name,
      description,
      color,
      memberIds: selectedIds,
    });
    toast.success("Customer group created");
    setOpen(false);
    setName("");
    setDescription("");
    setSelectedIds([]);
    load();
  };

  const toggleMember = async (group: CustomerGroup, custId: string) => {
    const has = group.memberIds.includes(custId);
    const next = has
      ? group.memberIds.filter((id) => id !== custId)
      : [...group.memberIds, custId];
    await customerService.updateGroupMembers(group.id, next);
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Groups"
        subtitle="Organize customers manually for targeted coupons and WhatsApp campaigns"
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Group
          </Button>
        }
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {groups.map((g) => (
          <Card key={g.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className="inline-block w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: g.color }}
                  />
                  <span className="font-bold text-[#0B1F3A]">{g.name}</span>
                  <p className="text-xs text-[#5B6472] mt-1">{g.description}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await customerService.deleteGroup(g.id);
                    toast.success("Group deleted");
                    load();
                  }}
                  className="text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <Badge tone="gold">
                <Users className="w-3 h-3 mr-1" /> {g.memberIds.length} members
              </Badge>
              <div className="max-h-36 overflow-y-auto border-t border-[#EFE9DC] pt-2 space-y-1">
                {customers.slice(0, 12).map((c) => {
                  const checked = g.memberIds.includes(c.id);
                  return (
                    <label key={c.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(g, c.id)}
                        className="accent-[#0B1F3A]"
                      />
                      <span className="truncate">{c.name}</span>
                    </label>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Customer Group">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Group Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase text-[#475569]">Badge Color</label>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-16 border rounded" />
          </div>
          <div className="max-h-44 overflow-y-auto border border-[#E2DACB] rounded p-2 space-y-1">
            <p className="text-xs font-semibold text-[#0B1F3A] mb-1">Select Initial Members:</p>
            {customers.slice(0, 25).map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(c.id)}
                  onChange={(e) =>
                    setSelectedIds((prev) =>
                      e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                    )
                  }
                />
                {c.name} ({c.mobile})
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Group</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
