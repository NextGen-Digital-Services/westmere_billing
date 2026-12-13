"use client";

import React, { useMemo, useState } from "react";
import { Award, Search, TicketPercent, UserPlus } from "lucide-react";
import { Coupon, Customer, LoyaltyAccount } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function PosCustomerBar({
  customers,
  selectedCustomer,
  loyaltyAccount,
  activeCoupons,
  onSelectCustomer,
  onOpenNewCustomer,
  onApplyCouponQuick,
}: {
  customers: Customer[];
  selectedCustomer: Customer | null;
  loyaltyAccount: LoyaltyAccount | null;
  activeCoupons: Coupon[];
  onSelectCustomer: (c: Customer) => void;
  onOpenNewCustomer: () => void;
  onApplyCouponQuick: (code: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers
      .filter((c) => c.isActive)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.mobile.includes(q) ||
          c.customerCode.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [customers, query]);

  return (
    <div className="bg-white border border-[#E2DACB] rounded-lg p-4 space-y-3">
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder={
              selectedCustomer
                ? `${selectedCustomer.name} (${selectedCustomer.mobile})`
                : "Search customer by name or mobile..."
            }
            className="w-full h-9 pl-9 pr-3 rounded-md border border-[#D4CAB7] text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A24B]"
          />
          {dropdownOpen && (
            <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-[#D4CAB7] rounded-md max-h-56 overflow-y-auto divide-y divide-[#EFE9DC]">
              {matches.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectCustomer(c);
                    setQuery("");
                    setDropdownOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-[#FAF7F0] flex items-center justify-between cursor-pointer"
                >
                  <span>
                    <strong className="text-[#0B1F3A]">{c.name}</strong> • {c.mobile}
                  </span>
                  <Badge tone="neutral">{c.category}</Badge>
                </button>
              ))}
              {matches.length === 0 && (
                <p className="px-3 py-2 text-xs text-[#5B6472]">No matching customer</p>
              )}
            </div>
          )}
        </div>

        <Button size="sm" variant="outline" onClick={onOpenNewCustomer}>
          <UserPlus className="w-3.5 h-3.5" /> + New Customer
        </Button>
      </div>

      {selectedCustomer && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE9DC] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#0B1F3A]">{selectedCustomer.name}</span>
            <Badge tone="gold">{selectedCustomer.category}</Badge>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ECFDF3] text-[#166534] font-semibold">
              <Award className="w-3.5 h-3.5" />
              {loyaltyAccount?.pointsBalance ?? 0} pts available
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {activeCoupons.slice(0, 3).map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => onApplyCouponQuick(cp.code)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F7F0DE] border border-[#E4CE96] text-[#8A6719] font-mono text-[11px] hover:bg-[#EFE2C1] cursor-pointer"
              >
                <TicketPercent className="w-3 h-3" /> {cp.code}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
