"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function OnboardingPage() {
  const router = useRouter();
  const { company, isAuthenticated, hydrated } = useAuth();

  if (hydrated && !isAuthenticated) {
    router.replace("/login");
    return null;
  }

  const steps = company?.onboardingSteps ?? {
    addedProduct: false,
    addedCustomer: false,
    configuredLoyalty: false,
    createdInvoice: false,
  };

  const items = [
    {
      title: "1. Add Your First Product",
      desc: "Set HSN code, GST slab, purchase/selling price, and stock threshold.",
      done: steps.addedProduct,
      href: "/app/products",
      cta: "Go to Products",
    },
    {
      title: "2. Add Your First Customer",
      desc: "Generate their unique QR code and enable WhatsApp opt-in.",
      done: steps.addedCustomer,
      href: "/app/customers",
      cta: "Go to Customers",
    },
    {
      title: "3. Configure Loyalty Rewards",
      desc: "Customize ₹-per-point earn rate, welcome bonus, and redemption caps.",
      done: steps.configuredLoyalty,
      href: "/app/loyalty",
      cta: "Configure Loyalty",
    },
    {
      title: "4. Create Your First GST Invoice",
      desc: "Experience live POS checkout, split payments, and PDF generation.",
      done: steps.createdInvoice,
      href: "/app/pos",
      cta: "Open POS",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F1E8] py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#8A6719] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            Storefront Onboarding
          </div>
          <Link href="/app">
            <Button variant="outline" size="sm">
              Go to Dashboard →
            </Button>
          </Link>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8 space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-[#0B1F3A]">
                Welcome to {company?.name || "your workspace"}
              </h1>
              <p className="text-sm text-[#5B6472] mt-1">
                Your isolated multi-tenant workspace is ready with default roles,
                invoice prefixes, and WhatsApp templates.
              </p>
            </div>

            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.title}
                  className="p-4 rounded-lg border border-[#E2DACB] bg-[#FCFBF8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {item.done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#166534] mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#C9A24B] mt-0.5 shrink-0" />
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A]">{item.title}</h3>
                      <p className="text-xs text-[#5B6472] mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <Link href={item.href}>
                    <Button size="sm" variant={item.done ? "outline" : "primary"}>
                      {item.cta}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
