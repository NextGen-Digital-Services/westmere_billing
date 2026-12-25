"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCheck,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  Wifi,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { whatsappService } from "@/lib/services/whatsappService";
import { customerService } from "@/lib/services/customerService";
import { Customer, WhatsAppMessage } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

interface ServerWaConfig {
  businessName: string;
  senderNumber: string;
  senderDigits: string;
  businessAccountId: string;
  phoneNumberId: string;
  graphApiVersion: string;
  webhookConfigured: boolean;
  defaultReceivers: string[];
  mode: "live" | "demo";
  hasRealToken: boolean;
}

interface InboundEvent {
  id: string;
  direction: "inbound";
  fromPhone: string;
  profileName?: string;
  text: string;
  timestamp: string;
}

interface ThreadMessage {
  id: string;
  direction: "outbound" | "inbound";
  phone: string;
  text: string;
  timestamp: string;
  status?: "Queued" | "Sent" | "Delivered" | "Read" | "Failed";
  externalMessageId?: string;
  errorReason?: string;
}

const STORAGE_KEY_RECEIVERS = "westmere_wa_chat_receivers_v1";

function normalizeDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

function formatPhone(raw: string): string {
  const d = normalizeDigits(raw);
  if (d.length === 12 && d.startsWith("91")) {
    return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  }
  return d ? `+${d}` : raw.trim();
}

export default function WhatsAppChatPage() {
  const [config, setConfig] = useState<ServerWaConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [testing, setTesting] = useState(false);

  const [receivers, setReceivers] = useState<string[]>([]);
  const [newReceiverInput, setNewReceiverInput] = useState("");
  const [selectedReceivers, setSelectedReceivers] = useState<string[]>([]);
  const [activeReceiver, setActiveReceiver] = useState<string>("");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [outboundMessages, setOutboundMessages] = useState<WhatsAppMessage[]>([]);
  const [inboundEvents, setInboundEvents] = useState<InboundEvent[]>([]);

  const [sendMode, setSendMode] = useState<"text" | "template">("text");
  const [draft, setDraft] = useState("");
  const [templateName, setTemplateName] = useState("hello_world");
  const [languageCode, setLanguageCode] = useState("en_US");
  const [templateParams, setTemplateParams] = useState("");
  const [sending, setSending] = useState(false);

  const persistReceivers = (list: string[]) => {
    setReceivers(list);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY_RECEIVERS, JSON.stringify(list));
    }
  };

  const loadData = useCallback(async () => {
    setLoadingConfig(true);
    try {
      const [cfg, msgs, custs, webhookRes] = await Promise.all([
        whatsappService.getServerConfig(),
        whatsappService.listMessages(),
        customerService.list().catch(() => [] as Customer[]),
        fetch("/api/whatsapp/webhook", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { messages: [] }))
          .catch(() => ({ messages: [] })),
      ]);

      setConfig(cfg);
      setOutboundMessages(msgs);
      setCustomers(custs);
      setInboundEvents(Array.isArray(webhookRes.messages) ? webhookRes.messages : []);

      // Load saved receivers + merge any default receivers from .env
      let saved: string[] = [];
      if (typeof window !== "undefined") {
        try {
          const parsed = JSON.parse(
            window.localStorage.getItem(STORAGE_KEY_RECEIVERS) || "[]"
          );
          if (Array.isArray(parsed)) saved = parsed;
        } catch {
          saved = [];
        }
      }

      const merged = Array.from(
        new Set([
          ...saved.map(formatPhone),
          ...(cfg.defaultReceivers || []).map(formatPhone),
        ])
      ).filter(Boolean);

      persistReceivers(merged);
      setActiveReceiver((prev) => prev || merged[0] || "");
      setSelectedReceivers((prev) =>
        prev.length > 0 ? prev.filter((p) => merged.includes(p)) : merged[0] ? [merged[0]] : []
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load WhatsApp setup");
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Lightweight polling for incoming webhook messages every 15 seconds
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/whatsapp/webhook", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setInboundEvents(data.messages);
        }
      } catch {
        // silent background poll
      }
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const handleAddReceivers = (rawText?: string) => {
    const source = (rawText ?? newReceiverInput).trim();
    if (!source) return;

    const parts = source
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const added: string[] = [];
    const invalid: string[] = [];

    for (const part of parts) {
      const digits = normalizeDigits(part);
      if (!/^\d{10,15}$/.test(digits)) {
        invalid.push(part);
        continue;
      }
      added.push(formatPhone(digits));
    }

    if (invalid.length > 0) {
      toast.error(`Invalid number(s): ${invalid.join(", ")}`);
    }
    if (added.length === 0) return;

    const updated = Array.from(new Set([...added, ...receivers]));
    persistReceivers(updated);
    setActiveReceiver(added[0]);
    setSelectedReceivers((prev) => Array.from(new Set([...prev, ...added])));
    if (!rawText) setNewReceiverInput("");
    toast.success(`Added ${added.length} receiver number(s)`);
  };

  const handleRemoveReceiver = (phone: string) => {
    const updated = receivers.filter((r) => r !== phone);
    persistReceivers(updated);
    setSelectedReceivers((prev) => prev.filter((r) => r !== phone));
    if (activeReceiver === phone) {
      setActiveReceiver(updated[0] || "");
    }
  };

  const toggleSelectReceiver = (phone: string) => {
    setSelectedReceivers((prev) =>
      prev.includes(phone) ? prev.filter((p) => p !== phone) : [...prev, phone]
    );
  };

  const handleSelectAll = () => {
    if (selectedReceivers.length === receivers.length) {
      setSelectedReceivers(activeReceiver ? [activeReceiver] : []);
    } else {
      setSelectedReceivers([...receivers]);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res = await whatsappService.testConnection();
      toast[res.ok ? "success" : "error"](`${res.message} (${res.latencyMs}ms)`);
      loadData();
    } finally {
      setTesting(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const targets =
      selectedReceivers.length > 0
        ? selectedReceivers
        : activeReceiver
        ? [activeReceiver]
        : [];

    if (targets.length === 0) {
      toast.error("Please add and select at least one receiver number.");
      return;
    }

    if (sendMode === "text" && !draft.trim()) {
      toast.error("Type a message to send.");
      return;
    }

    if (sendMode === "template" && !templateName.trim()) {
      toast.error("Enter a Meta template name.");
      return;
    }

    setSending(true);
    try {
      const paramsList = templateParams
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);

      const res = await whatsappService.sendDirectChat({
        recipients: targets,
        type: sendMode,
        message: sendMode === "text" ? draft.trim() : undefined,
        templateName: sendMode === "template" ? templateName.trim() : undefined,
        languageCode: sendMode === "template" ? languageCode.trim() : undefined,
        templateParameters: sendMode === "template" ? paramsList : undefined,
      });

      if (res.successCount > 0) {
        toast.success(
          `${res.mode === "live" ? "Live" : "Demo"}: Sent to ${res.successCount} receiver(s)${
            res.failedCount > 0 ? `, ${res.failedCount} failed` : ""
          }`
        );
        if (sendMode === "text") setDraft("");
      } else {
        const firstErr = res.results.find((r) => r.error)?.error || "All sends failed.";
        toast.error(firstErr);
      }

      const msgs = await whatsappService.listMessages();
      setOutboundMessages(msgs);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const activeDigits = normalizeDigits(activeReceiver);

  const threadMessages = useMemo<ThreadMessage[]>(() => {
    if (!activeDigits) return [];

    const out: ThreadMessage[] = outboundMessages
      .filter((m) => normalizeDigits(m.toPhone) === activeDigits)
      .map((m) => ({
        id: m.id,
        direction: "outbound",
        phone: formatPhone(m.toPhone),
        text: m.renderedBody,
        timestamp: m.sentAt,
        status: m.status,
        externalMessageId: m.externalMessageId,
        errorReason: m.errorReason,
      }));

    const inbound: ThreadMessage[] = inboundEvents
      .filter((e) => normalizeDigits(e.fromPhone) === activeDigits)
      .map((e) => ({
        id: e.id,
        direction: "inbound",
        phone: formatPhone(e.fromPhone),
        text: e.text,
        timestamp: e.timestamp,
      }));

    return [...out, ...inbound].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  }, [activeDigits, outboundMessages, inboundEvents]);

  const targetsCount =
    selectedReceivers.length > 0 ? selectedReceivers.length : activeReceiver ? 1 : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="WhatsApp Chat"
        subtitle="Single sender via Meta WhatsApp Cloud API — add & message one or multiple receiver numbers"
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={loadData} disabled={loadingConfig}>
              <RefreshCw className={`w-3.5 h-3.5 ${loadingConfig ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button size="sm" variant="gold" onClick={handleTestConnection} disabled={testing}>
              <Wifi className="w-3.5 h-3.5" />
              {testing ? "Testing..." : "Test Connection"}
            </Button>
          </div>
        }
      />

      {/* Fixed Single Sender Banner */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4 bg-[#0B1F3A] text-white rounded-lg">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#C9A24B] text-[#0B1F3A] flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-bold truncate">
                  {config?.businessName || "NzxtGen Digital Services"}
                </p>
                <Badge tone={config?.mode === "live" ? "success" : "gold"}>
                  {config?.mode === "live" ? "Live Meta API" : "Demo Mode (Add Token in .env)"}
                </Badge>
              </div>
              <p className="text-xs text-white/80 mt-0.5 font-mono">
                Sender: <strong className="text-[#C9A24B]">{config?.senderNumber || "+91 93107 90367"}</strong>
                {" • "}Phone ID: {config?.phoneNumberId || "1420877017785223"}
                {" • "}WABA ID: {config?.businessAccountId || "1196988869436189"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-white/80">
            <ShieldCheck className="w-4 h-4 text-[#C9A24B]" />
            <span>Graph API {config?.graphApiVersion || "v21.0"}</span>
          </div>
        </CardContent>
      </Card>

      {config && config.mode === "demo" && (
        <div className="p-3 rounded-lg bg-[#F7F0DE] border border-[#E4CE96] text-xs text-[#8A6719] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Env setup ready, Access Token pending:</strong> Real WhatsApp messages will send automatically once you set{" "}
            <code className="font-mono bg-white/70 px-1 rounded">WHATSAPP_ACCESS_TOKEN</code> in{" "}
            <code className="font-mono bg-white/70 px-1 rounded">.env.local</code> (local) and{" "}
            <strong>Vercel → Environment Variables</strong> (production). Until then, sends are safely simulated in Demo Mode.
          </div>
        </div>
      )}

      {/* Main Chat Layout */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* Left: Multiple Receiver Numbers Manager */}
        <Card className="lg:col-span-4">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0B1F3A] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#C9A24B]" />
                Receivers ({receivers.length})
              </h2>
              {receivers.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-[11px] font-semibold text-[#8A6719] hover:underline cursor-pointer"
                >
                  {selectedReceivers.length === receivers.length ? "Select One" : "Select All"}
                </button>
              )}
            </div>

            <div className="flex gap-1.5">
              <Input
                placeholder="+91 98765 43210 (comma separated)"
                value={newReceiverInput}
                onChange={(e) => setNewReceiverInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddReceivers();
                  }
                }}
              />
              <Button size="sm" onClick={() => handleAddReceivers()} className="shrink-0">
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {customers.length > 0 && (
              <select
                className="w-full h-9 px-2.5 rounded border border-[#D4CAB7] bg-white text-xs text-[#0B1F3A]"
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  handleAddReceivers(e.target.value);
                  e.target.value = "";
                }}
              >
                <option value="">+ Add from CRM Customers...</option>
                {customers.slice(0, 40).map((c) => (
                  <option key={c.id} value={c.whatsappNumber || c.mobile}>
                    {c.name} ({c.whatsappNumber || c.mobile})
                  </option>
                ))}
              </select>
            )}

            <div className="divide-y divide-[#EFE9DC] max-h-[380px] overflow-y-auto border border-[#E2DACB] rounded-md">
              {receivers.length === 0 ? (
                <div className="p-5 text-center text-xs text-[#5B6472]">
                  Add one or multiple receiver WhatsApp numbers above to start chatting.
                </div>
              ) : (
                receivers.map((phone) => {
                  const isActive = activeReceiver === phone;
                  const isChecked = selectedReceivers.includes(phone);
                  const count = outboundMessages.filter(
                    (m) => normalizeDigits(m.toPhone) === normalizeDigits(phone)
                  ).length;

                  return (
                    <div
                      key={phone}
                      className={`p-2.5 flex items-center justify-between gap-2 transition-colors ${
                        isActive ? "bg-[#FAF7F0]" : "bg-white hover:bg-[#FCFBF8]"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectReceiver(phone)}
                          className="accent-[#0B1F3A] cursor-pointer"
                          title="Include in multi-send"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setActiveReceiver(phone);
                            if (!selectedReceivers.includes(phone)) {
                              setSelectedReceivers([phone]);
                            }
                          }}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-[#0B1F3A] font-mono truncate">
                            {phone}
                          </p>
                          <p className="text-[11px] text-[#5B6472]">
                            {count} sent message{count === 1 ? "" : "s"}
                          </p>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveReceiver(phone)}
                        className="p-1 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                        title="Remove receiver"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <p className="text-[11px] text-[#5B6472]">
              Tip: Tick multiple checkboxes to send the same message to multiple receivers from{" "}
              <strong>{config?.senderNumber || "+91 93107 90367"}</strong>.
            </p>
          </CardContent>
        </Card>

        {/* Right: Chat Thread & Composer */}
        <Card className="lg:col-span-8">
          <CardContent className="p-0 flex flex-col h-[580px]">
            {/* Thread Header */}
            <div className="px-4 py-3 border-b border-[#E2DACB] flex items-center justify-between gap-2 bg-[#FCFBF8] rounded-t-lg">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#C9A24B]" />
                  {activeReceiver || "No Receiver Selected"}
                </p>
                <p className="text-[11px] text-[#5B6472]">
                  Sending from{" "}
                  <span className="font-mono font-semibold text-[#0B1F3A]">
                    {config?.senderNumber || "+91 93107 90367"}
                  </span>{" "}
                  → <strong>{targetsCount}</strong> receiver{targetsCount === 1 ? "" : "s"} selected
                </p>
              </div>
              <div className="flex gap-1 bg-white border border-[#E2DACB] p-0.5 rounded-md text-[11px]">
                <button
                  type="button"
                  onClick={() => setSendMode("text")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    sendMode === "text" ? "bg-[#0B1F3A] text-white" : "text-[#5B6472]"
                  }`}
                >
                  Text
                </button>
                <button
                  type="button"
                  onClick={() => setSendMode("template")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    sendMode === "template" ? "bg-[#0B1F3A] text-white" : "text-[#5B6472]"
                  }`}
                >
                  Template
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#EFEAE2]/45">
              {!activeReceiver ? (
                <div className="h-full flex items-center justify-center text-xs text-[#5B6472]">
                  Add a receiver number on the left to start a conversation.
                </div>
              ) : threadMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#5B6472] gap-1">
                  <MessageSquare className="w-8 h-8 text-[#C9A24B]/70" />
                  <p className="font-semibold text-[#0B1F3A]">No messages with {activeReceiver} yet</p>
                  <p>
                    For a brand-new receiver outside the 24-hour window, Meta recommends starting with a{" "}
                    <strong>Template</strong> (e.g. <code className="font-mono">hello_world</code>).
                  </p>
                </div>
              ) : (
                threadMessages.map((msg) => {
                  const isOut = msg.direction === "outbound";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOut ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg px-3.5 py-2 text-xs shadow-sm space-y-1 ${
                          isOut
                            ? "bg-[#DCF8C6] border border-[#BBF7D0] text-[#0B1F3A]"
                            : "bg-white border border-[#E2DACB] text-[#0B1F3A]"
                        }`}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        {msg.errorReason && (
                          <p className="text-[11px] text-[#B91C1C] font-medium">
                            Error: {msg.errorReason}
                          </p>
                        )}
                        <div className="flex items-center justify-end gap-1 text-[10px] text-[#5B6472]">
                          <span>{msg.timestamp.slice(11, 16)}</span>
                          {isOut &&
                            (msg.status === "Read" ? (
                              <CheckCheck className="w-3.5 h-3.5 text-[#0284C7]" />
                            ) : msg.status === "Delivered" ? (
                              <CheckCheck className="w-3.5 h-3.5" />
                            ) : msg.status === "Failed" ? (
                              <Badge tone="danger">Failed</Badge>
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Composer */}
            <form onSubmit={handleSend} className="p-3 border-t border-[#E2DACB] bg-white rounded-b-lg space-y-2">
              {sendMode === "template" ? (
                <div className="grid sm:grid-cols-3 gap-2">
                  <Input
                    label="Template Name"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="hello_world"
                  />
                  <Input
                    label="Language Code"
                    value={languageCode}
                    onChange={(e) => setLanguageCode(e.target.value)}
                    placeholder="en_US"
                  />
                  <Input
                    label="Variables (comma sep)"
                    value={templateParams}
                    onChange={(e) => setTemplateParams(e.target.value)}
                    placeholder="Optional: Rahul, ₹500"
                  />
                </div>
              ) : (
                <Textarea
                  rows={2}
                  placeholder={`Type WhatsApp message to ${targetsCount} selected receiver(s)... (Enter to send)`}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />
              )}

              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-[#5B6472] truncate">
                  {selectedReceivers.length > 1
                    ? `Broadcast to: ${selectedReceivers.join(", ")}`
                    : activeReceiver
                    ? `Recipient: ${activeReceiver}`
                    : "No recipient selected"}
                </p>
                <Button type="submit" variant="gold" size="sm" disabled={sending || targetsCount === 0}>
                  <Send className="w-3.5 h-3.5" />
                  {sending ? "Sending..." : targetsCount > 1 ? `Send to ${targetsCount}` : "Send"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
