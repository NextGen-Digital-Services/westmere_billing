"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Award,
  BarChart3,
  MessageSquare,
  Receipt,
  Sparkles,
  X,
} from "lucide-react";
import { useDemoStore } from "@/lib/store/demoStore";
import { useAuth } from "@/lib/hooks/useAuth";
import { Button } from "@/components/ui/button";

const TOUR_STEPS = [
  {
    title: "GST POS & Billing Engine",
    body: "Scan barcodes, apply WELCOME100 coupons, redeem loyalty points, split Cash/UPI payments, and auto-calculate CGST/SGST or IGST in real time.",
    icon: Receipt,
  },
  {
    title: "Loyalty & Rewards Ledger",
    body: "Every completed bill automatically credits points with full audit ledger, expiry management, and reversal if an invoice is cancelled or refunded.",
    icon: Award,
  },
  {
    title: "Simulated Meta WhatsApp CRM",
    body: "Send invoice PDFs, launch segmented campaigns, and toggle live automations that fire when bills are settled (Demo Mode).",
    icon: MessageSquare,
  },
  {
    title: "12 Live Financial & GST Reports",
    body: "Inspect live revenue, cash book, receivables ageing, and export real PDF, Excel (.xlsx), and CSV files anytime.",
    icon: BarChart3,
  },
];

export function ProductTour() {
  const { company } = useAuth();
  const tourDone = useDemoStore((s) => s.auth.tourCompletedCompanyIds);
  const setAuth = useDemoStore((s) => s.setAuth);
  const [step, setStep] = useState(0);

  if (!company || company.id !== "comp_royal" || tourDone.includes(company.id)) {
    return null;
  }

  const dismiss = () => {
    setAuth({ tourCompletedCompanyIds: [...tourDone, company.id] });
  };

  const current = TOUR_STEPS[step];
  const Icon = current.icon;

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-40 w-[340px] max-w-[calc(100vw-2rem)] no-print">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#0B1F3A] text-white border border-[#C9A24B] rounded-lg p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-[#C9A24B] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Quick Tour ({step + 1}/{TOUR_STEPS.length})
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="text-white/60 hover:text-white cursor-pointer"
            aria-label="Dismiss tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 flex items-start gap-3">
          <div className="w-9 h-9 rounded-md bg-[#C9A24B] text-[#0B1F3A] flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">{current.title}</h4>
            <p className="text-xs text-white/80 mt-1 leading-relaxed">
              {current.body}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={dismiss}
            className="text-xs text-white/60 hover:text-white cursor-pointer"
          >
            Skip tour
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </Button>
            )}
            {step < TOUR_STEPS.length - 1 ? (
              <Button
                size="sm"
                variant="gold"
                onClick={() => setStep((s) => s + 1)}
              >
                Next
              </Button>
            ) : (
              <Button size="sm" variant="gold" onClick={dismiss}>
                Finish
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
