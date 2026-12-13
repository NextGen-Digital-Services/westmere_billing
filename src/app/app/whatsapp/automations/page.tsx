"use client";

import React, { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { toast } from "sonner";
import { whatsappService } from "@/lib/services/whatsappService";
import { WhatsAppAutomationLog, WhatsAppAutomationRule } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function WhatsAppAutomationsPage() {
  const [rules, setRules] = useState<WhatsAppAutomationRule[]>([]);
  const [logs, setLogs] = useState<WhatsAppAutomationLog[]>([]);

  const load = async () => {
    const res = await whatsappService.listAutomations();
    setRules(res.rules);
    setLogs(res.logs);
  };

  useEffect(() => {
    whatsappService.listAutomations().then((res) => {
      setRules(res.rules);
      setLogs(res.logs);
    });
  }, []);

  const toggleRule = async (r: WhatsAppAutomationRule) => {
    try {
      await whatsappService.toggleAutomation(r.id, { enabled: !r.enabled });
      toast.success(`${r.label} ${!r.enabled ? "enabled" : "paused"}`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="WhatsApp Automations"
        subtitle="Event-triggered workflows that fire automatically when bills are completed or payments received"
      />

      <div className="grid md:grid-cols-2 gap-4">
        {rules.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Zap className={`w-4 h-4 ${r.enabled ? "text-[#C9A24B]" : "text-[#94A3B8]"}`} />
                  <h3 className="font-bold text-[#0B1F3A] text-sm">{r.label}</h3>
                </div>
                <p className="text-xs text-[#5B6472]">{r.description}</p>
                <p className="text-[11px] text-[#475569] pt-1">
                  Fired {r.fireCount} times • Freq cap: {r.frequencyLimitDays === 0 ? "Every event" : `${r.frequencyLimitDays}d`} • Opt-in check: On
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleRule(r)}
                className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                  r.enabled ? "bg-[#166534] text-white" : "bg-[#E2DACB] text-[#475569]"
                }`}
              >
                {r.enabled ? "Active" : "Paused"}
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Automation Execution Log</CardTitle></CardHeader>
        <CardContent className="p-0 divide-y divide-[#EFE9DC]">
          {logs.length === 0 ? (
            <p className="p-5 text-xs text-[#5B6472]">Complete an invoice on POS or record a payment to see live automation executions here.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">{l.customerName} — {l.trigger}</p>
                  <p className="text-[#5B6472]">{l.detail}</p>
                </div>
                <Badge tone={l.status === "sent" ? "success" : "warning"}>{l.status}</Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
