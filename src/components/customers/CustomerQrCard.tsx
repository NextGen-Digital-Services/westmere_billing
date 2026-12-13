"use client";

import React, { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, Printer } from "lucide-react";
import { Customer } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { Button } from "@/components/ui/button";

export function CustomerQrCard({ customer }: { customer: Customer }) {
  const { company } = useAuth();
  const qrWrapRef = useRef<HTMLDivElement>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://demo.westmere.in";
  const scanUrl = `${origin}/app/customers/scan/${customer.qrToken}`;

  const handleDownloadPng = () => {
    const canvas = qrWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${customer.customerCode}-QR.png`;
    link.click();
  };

  const handlePrintCard = () => {
    window.print();
  };

  return (
    <div className="bg-white border border-[#E2DACB] rounded-lg p-5 space-y-4">
      <div className="flex flex-col sm:flex-row items-center gap-5 border border-[#0B1F3A] rounded-lg p-4 bg-[#FCFBF8]">
        <div
          ref={qrWrapRef}
          className="p-2.5 bg-white border border-[#E2DACB] rounded shrink-0"
        >
          <QRCodeCanvas value={scanUrl} size={132} level="M" />
        </div>
        <div className="space-y-1.5 text-center sm:text-left">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C9A24B]">
            {company?.name} Privilege Card
          </p>
          <h3 className="text-lg font-bold text-[#0B1F3A]">{customer.name}</h3>
          <p className="text-xs text-[#475569]">
            ID: <span className="font-mono font-semibold">{customer.customerCode}</span> •{" "}
            {customer.mobile}
          </p>
          <p className="text-[11px] font-mono text-[#64748B] break-all">
            Token: {customer.qrToken}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 no-print">
        <Button size="sm" variant="outline" onClick={handleDownloadPng}>
          <Download className="w-3.5 h-3.5" />
          Download QR PNG
        </Button>
        <Button size="sm" variant="outline" onClick={handlePrintCard}>
          <Printer className="w-3.5 h-3.5" />
          Print Member Card
        </Button>
      </div>
    </div>
  );
}
