"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { customerService } from "@/lib/services/customerService";
import { loyaltyService } from "@/lib/services/loyaltyService";
import { couponService } from "@/lib/services/couponService";
import { Coupon, Customer, LoyaltyAccount } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { useAuth } from "@/lib/hooks/useAuth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function CustomerQrResultPage() {
  const params = useParams<{ token: string }>();
  const { company } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loyAcc, setLoyAcc] = useState<LoyaltyAccount | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const decoded = decodeURIComponent(params.token || "");
      const found = await customerService.getByQrToken(decoded);
      if (!active) return;
      setCustomer(found);
      if (found) {
        const [acc, cpns] = await Promise.all([
          loyaltyService.getAccountByCustomer(found.id),
          couponService.list(),
        ]);
        if (!active) return;
        setLoyAcc(acc);
        setCoupons(cpns.filter((c) => c.status === "active"));
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [params.token]);

  if (loading) return <Skeleton className="h-64 w-full" />;

  if (!customer) {
    return (
      <Card className="max-w-lg mx-auto my-8 border-[#B91C1C]">
        <CardContent className="p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#0B1F3A]">
            Access Denied — Tenant Isolation Enforced
          </h2>
          <p className="text-sm text-[#5B6472]">
            This QR code does not belong to <strong>{company?.name}</strong> or
            is invalid. Companies can never access another tenant&apos;s customer records.
          </p>
          <Link href="/app/customers/scan">
            <Button variant="outline">Back to QR Scanner</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title={`Verified Member: ${customer.name}`}
        subtitle={`${customer.customerCode} • ${customer.mobile}`}
        actions={
          <Link href={`/app/customers/${customer.id}`}>
            <Button>
              Open Full Profile <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        }
      />

      <div className="grid sm:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-[#5B6472]">Category</p><Badge tone="gold" className="mt-1">{customer.category}</Badge></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[#5B6472]">Loyalty Balance</p><p className="text-xl font-bold text-[#0B1F3A] mt-1">{loyAcc?.pointsBalance ?? 0} pts</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[#5B6472]">Total Spent</p><p className="text-xl font-bold text-[#0B1F3A] mt-1">{formatINR(customer.totalSpent, false)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[#5B6472]">Invoices</p><p className="text-xl font-bold text-[#0B1F3A] mt-1">{customer.totalInvoices}</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#0B1F3A]">Available Active Coupons</h3>
          <div className="flex flex-wrap gap-2">
            {coupons.map((cp) => (
              <Badge key={cp.id} tone="gold">{cp.code} — {cp.name}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
