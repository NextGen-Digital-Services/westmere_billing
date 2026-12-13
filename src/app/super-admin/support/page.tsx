"use client";

import React, { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/lib/services/adminService";
import { SupportTicket } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

export default function SuperAdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [nextStatus, setNextStatus] = useState<Record<string, SupportTicket["status"]>>({});

  const load = async () => {
    const res = await adminService.getPlatformOverview();
    setTickets(res.tickets);
  };

  useEffect(() => {
    adminService.getPlatformOverview().then((res) => setTickets(res.tickets));
  }, []);

  const handleReply = async (t: SupportTicket) => {
    const msg = replyText[t.id] || "";
    if (!msg.trim()) return;
    await adminService.replyTicket(t.id, msg, nextStatus[t.id] || "In Progress");
    toast.success("Reply sent to tenant");
    setReplyText({ ...replyText, [t.id]: "" });
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Support Management" subtitle="Respond to tenant enquiries, plan upgrade requests & billing tickets" />

      <div className="space-y-4">
        {tickets.map((t) => (
          <Card key={t.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-[#0B1F3A]">{t.subject}</h3>
                  <p className="text-xs text-[#5B6472]">{t.companyName} • {t.category} • Priority: {t.priority}</p>
                </div>
                <Badge tone={t.status === "Open" ? "danger" : t.status === "In Progress" ? "gold" : "success"}>{t.status}</Badge>
              </div>

              <div className="space-y-2 bg-[#FAF7F0] p-3 rounded border border-[#E2DACB] text-xs">
                {t.replies.map((r, idx) => (
                  <div key={idx} className="border-b last:border-0 border-[#E2DACB] pb-1.5 last:pb-0">
                    <span className="font-semibold text-[#0B1F3A]">{r.sender}:</span> {r.message}
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={replyText[t.id] || ""}
                  onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                  placeholder="Write support reply..."
                  className="flex-1 h-9 px-3 rounded border border-[#D4CAB7] text-xs"
                />
                <div className="w-36">
                  <Select value={nextStatus[t.id] || t.status} onChange={(e) => setNextStatus({ ...nextStatus, [t.id]: e.target.value as SupportTicket["status"] })}>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </Select>
                </div>
                <Button size="sm" onClick={() => handleReply(t)}><Send className="w-3.5 h-3.5" /> Reply</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
