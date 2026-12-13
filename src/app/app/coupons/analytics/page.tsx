"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { couponService } from "@/lib/services/couponService";
import { invoiceService } from "@/lib/services/invoiceService";
import { Coupon, CouponRedemption, Invoice } from "@/lib/types";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CouponAnalyticsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [redemptions, setRedemptions] = useState<CouponRedemption[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    Promise.all([
      couponService.list(),
      couponService.listRedemptions(),
      invoiceService.list(),
    ]).then(([c, r, i]) => {
      setCoupons(c);
      setRedemptions(r.filter((x) => !x.isReversed));
      setInvoices(i);
    });
  }, []);

  const stats = useMemo(() => {
    const totalDiscount = redemptions.reduce((s, r) => s + r.discountAmount, 0);
    const invIds = new Set(redemptions.map((r) => r.invoiceId));
    const influencedRevenue = invoices
      .filter((i) => invIds.has(i.id))
      .reduce((s, i) => s + i.grandTotal, 0);

    const byMonth = new Map<string, { month: string; count: number; discount: number }>();
    for (const r of redemptions) {
      const m = r.redeemedAt.slice(0, 7);
      const cur = byMonth.get(m) ?? { month: m, count: 0, discount: 0 };
      cur.count += 1;
      cur.discount += r.discountAmount;
      byMonth.set(m, cur);
    }

    const topCoupons = coupons
      .map((c) => {
        const uses = redemptions.filter((r) => r.couponId === c.id);
        return {
          code: c.code,
          uses: uses.length,
          discount: uses.reduce((s, r) => s + r.discountAmount, 0),
        };
      })
      .sort((a, b) => b.uses - a.uses);

    return {
      totalRedemptions: redemptions.length,
      totalDiscount,
      influencedRevenue,
      series: Array.from(byMonth.values()).sort((a, b) => a.month.localeCompare(b.month)),
      topCoupons,
    };
  }, [coupons, redemptions, invoices]);

  return (
    <div className="space-y-5">
      <PageHeader title="Coupon Analytics" subtitle="Redemption trends, total discount granted, and revenue influenced" />

      <div className="grid sm:grid-cols-3 gap-4">
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Total Redemptions</p><p className="text-2xl font-bold text-[#0B1F3A] mt-1">{stats.totalRedemptions}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Discount Granted</p><p className="text-2xl font-bold text-[#B45309] mt-1">{formatINR(stats.totalDiscount, false)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs uppercase text-[#5B6472] font-semibold">Revenue Influenced</p><p className="text-2xl font-bold text-[#166534] mt-1">{formatINR(stats.influencedRevenue, false)}</p></CardContent></Card>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7">
          <CardHeader><CardTitle>Redemptions Over Time</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0B1F3A" name="Redemptions" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader><CardTitle>Top Performing Coupons</CardTitle></CardHeader>
          <CardContent className="p-0 divide-y divide-[#EFE9DC]">
            {stats.topCoupons.map((tc) => (
              <div key={tc.code} className="px-5 py-3 flex justify-between text-sm">
                <span className="font-mono font-bold text-[#0B1F3A]">{tc.code}</span>
                <span>{tc.uses} uses • {formatINR(tc.discount, false)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
