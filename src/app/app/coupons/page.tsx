"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Power, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { couponService } from "@/lib/services/couponService";
import { Coupon } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function CouponsListPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  const load = async () => setCoupons(await couponService.list());
  useEffect(() => {
    couponService.list().then(setCoupons);
  }, []);

  const toggleStatus = async (c: Coupon) => {
    const next = c.status === "active" ? "inactive" : "active";
    await couponService.update(c.id, { status: next });
    toast.success(`Coupon ${c.code} is now ${next}`);
    load();
  };

  const removeCoupon = async (c: Coupon) => {
    const res = await couponService.deleteOrArchive(c.id);
    toast.success(res.mode === "archived" ? "Coupon archived (has redemptions)" : "Coupon deleted");
    load();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Coupons & Offers"
        subtitle="Manage promo codes, usage limits, and redemption safeguards"
        actions={<Link href="/app/coupons/create"><Button size="sm"><Plus className="w-3.5 h-3.5" /> Create Coupon</Button></Link>}
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => {
          const pct = c.totalLimit > 0 ? Math.min(100, Math.round((c.usedCount / c.totalLimit) * 100)) : 0;
          return (
            <Card key={c.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-bold px-2 py-0.5 rounded bg-[#F7F0DE] border border-[#E4CE96] text-[#0B1F3A]">
                      {c.code}
                    </span>
                    <h3 className="font-bold text-[#0B1F3A] mt-2">{c.name}</h3>
                  </div>
                  <Badge tone={c.status === "active" ? "success" : c.status === "archived" ? "neutral" : "warning"}>
                    {c.status}
                  </Badge>
                </div>

                <p className="text-xs text-[#5B6472]">{c.description}</p>
                <div className="text-xs text-[#475569] space-y-1">
                  <p>Type: <strong>{c.type}</strong> • Min Spend: {formatINR(c.minPurchase, false)}</p>
                  <p>Valid: {c.startDate} → {c.expiryDate}</p>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#5B6472]">
                    <span>Usage</span>
                    <span>{c.usedCount} / {c.totalLimit}</span>
                  </div>
                  <div className="h-1.5 bg-[#EFE9DC] rounded overflow-hidden">
                    <div className="h-full bg-[#0B1F3A]" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE9DC]">
                  <Button size="sm" variant="outline" onClick={() => toggleStatus(c)}>
                    <Power className="w-3.5 h-3.5" /> {c.status === "active" ? "Pause" : "Activate"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => removeCoupon(c)}>
                    <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
