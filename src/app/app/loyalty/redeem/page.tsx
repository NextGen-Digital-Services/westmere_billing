"use client";

import React, { useEffect, useState } from "react";
import { Award, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import { customerService } from "@/lib/services/customerService";
import { loyaltyService } from "@/lib/services/loyaltyService";
import { Customer, LoyaltyAccount } from "@/lib/types";
import { useAuth } from "@/lib/hooks/useAuth";
import { formatINR } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RedeemPointsPage() {
  const { settings } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [account, setAccount] = useState<LoyaltyAccount | null>(null);
  const [points, setPoints] = useState(100);
  const [issuedVoucher, setIssuedVoucher] = useState<{ voucherCode: string; discountValue: number } | null>(null);

  useEffect(() => {
    customerService.list().then((list) => {
      setCustomers(list);
      if (list.length) setCustomerId(list[0].id);
    });
  }, []);

  useEffect(() => {
    if (!customerId) return;
    loyaltyService.getAccountByCustomer(customerId).then(setAccount);
  }, [customerId]);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await loyaltyService.redeemAsVoucher({ customerId, points });
      setIssuedVoucher({ voucherCode: res.voucherCode, discountValue: res.discountValue });
      toast.success(`Voucher ${res.voucherCode} generated!`);
      setAccount(await loyaltyService.getAccountByCustomer(customerId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Redemption failed");
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader title="Redeem Loyalty Points" subtitle="Convert customer loyalty balance into an instant store discount voucher" />

      <Card>
        <CardContent className="p-6 space-y-4">
          <form onSubmit={handleRedeem} className="space-y-4">
            <Select label="Select Customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.mobile})</option>)}
            </Select>

            <div className="p-4 rounded-md bg-[#FAF7F0] border border-[#E2DACB] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Award className="w-5 h-5 text-[#C9A24B]" />
                <div>
                  <p className="text-xs text-[#5B6472]">Available Balance</p>
                  <p className="text-lg font-bold text-[#0B1F3A]">{account?.pointsBalance ?? 0} points</p>
                </div>
              </div>
              <span className="text-xs text-[#5B6472]">
                1 pt = {formatINR(settings?.loyaltyRules.pointValueInr ?? 1)}
              </span>
            </div>

            <Input
              label="Points to Redeem"
              type="number"
              min={settings?.loyaltyRules.minRedemptionPoints ?? 1}
              max={account?.pointsBalance ?? 0}
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
            />

            <Button type="submit" variant="gold" className="w-full">
              <TicketPercent className="w-4 h-4" /> Convert Points to Discount Voucher
            </Button>
          </form>

          {issuedVoucher && (
            <div className="p-4 rounded-md bg-[#ECFDF3] border border-[#BBF7D0] space-y-1">
              <p className="text-xs font-semibold text-[#166534]">Voucher Ready for POS Checkout</p>
              <p className="text-lg font-mono font-bold text-[#0B1F3A]">{issuedVoucher.voucherCode}</p>
              <p className="text-xs text-[#475569]">Flat {formatINR(issuedVoucher.discountValue)} off — automatically added to Active Coupons.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
