"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, QrCode, Search } from "lucide-react";
import { customerService } from "@/lib/services/customerService";
import { Customer } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ScanCustomerQrPage() {
  const router = useRouter();
  const [tokenInput, setTokenInput] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [sampleCustomers, setSampleCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    customerService.list().then((list) => setSampleCustomers(list.slice(0, 4)));
  }, []);

  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let scannerInstance: { stop: () => Promise<void> } | null = null;

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const scanner = new Html5Qrcode("qr-reader-region");
        scannerInstance = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            const parts = decodedText.split("/scan/");
            const token = parts[1] || decodedText.trim();
            scanner.stop().catch(() => {});
            router.push(`/app/customers/scan/${encodeURIComponent(token)}`);
          },
          () => {}
        );
      } catch (err) {
        setCameraError(
          err instanceof Error ? err.message : "Camera unavailable on this device. Use manual token lookup below."
        );
        setCameraActive(false);
      }
    })();

    return () => {
      cancelled = true;
      scannerInstance?.stop().catch(() => {});
    };
  }, [cameraActive, router]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    const raw = tokenInput.trim();
    const token = raw.includes("/scan/") ? raw.split("/scan/")[1] : raw;
    router.push(`/app/customers/scan/${encodeURIComponent(token)}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Scan Customer QR Pass"
        subtitle="Verify member identity via device camera or secure QR token"
      />

      <div className="grid md:grid-cols-2 gap-5">
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B1F3A]">Camera QR Scanner</h3>
              <Button
                size="sm"
                variant={cameraActive ? "outline" : "primary"}
                onClick={() => {
                  setCameraError("");
                  setCameraActive((v) => !v);
                }}
              >
                <Camera className="w-3.5 h-3.5" />
                {cameraActive ? "Stop Camera" : "Start Camera"}
              </Button>
            </div>
            <div
              id="qr-reader-region"
              className="min-h-[220px] rounded border border-dashed border-[#D4CAB7] bg-[#FCFBF8] flex items-center justify-center text-xs text-[#5B6472] p-4 text-center"
            >
              {!cameraActive && "Click Start Camera to scan a customer privilege card QR."}
            </div>
            {cameraError && (
              <p className="text-xs text-[#B45309] bg-[#FEF7EC] border border-[#FDE68A] p-2.5 rounded">
                {cameraError}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0B1F3A]">Manual Token / URL Lookup</h3>
            <form onSubmit={handleLookup} className="space-y-3">
              <Input
                label="Customer QR Token"
                placeholder="Paste QR token or scan URL..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
              />
              <Button type="submit">
                <Search className="w-3.5 h-3.5" /> Lookup Customer
              </Button>
            </form>

            <div className="pt-3 border-t border-[#EFE9DC] space-y-2">
              <p className="text-xs font-semibold text-[#5B6472]">
                Quick Test Tokens (Current Tenant):
              </p>
              {sampleCustomers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => router.push(`/app/customers/scan/${c.qrToken}`)}
                  className="w-full text-left px-3 py-2 rounded border border-[#E2DACB] hover:bg-[#FAF7F0] text-xs flex items-center justify-between cursor-pointer"
                >
                  <span className="font-medium text-[#0B1F3A] flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-[#C9A24B]" /> {c.name}
                  </span>
                  <span className="font-mono text-[#5B6472]">{c.qrToken}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
