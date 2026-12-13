import { LoyaltyAccount, LoyaltyRulesConfig } from "../types";
import { roundMoney } from "./format";

export function calculateLoyaltyPointsEarned(
  grandTotal: number,
  rules: LoyaltyRulesConfig
): number {
  if (!rules.enabled || grandTotal <= 0 || rules.earnRupeesPerPoint <= 0) {
    return 0;
  }
  const units = Math.floor(grandTotal / rules.earnRupeesPerPoint);
  return Math.max(0, units * rules.pointsPerUnitEarn);
}

export interface LoyaltyRedemptionCheck {
  valid: boolean;
  error?: string;
  maxAllowedPoints: number;
  discountAmount: number;
}

export function validateLoyaltyRedemption(
  requestedPoints: number,
  account: LoyaltyAccount | undefined,
  orderTotalBeforeLoyalty: number,
  rules: LoyaltyRulesConfig
): LoyaltyRedemptionCheck {
  if (!rules.enabled) {
    return {
      valid: false,
      error: "Loyalty program is disabled for this store.",
      maxAllowedPoints: 0,
      discountAmount: 0,
    };
  }

  const available = account ? Math.max(0, account.pointsBalance) : 0;
  const maxByInvoicePct = Math.floor(
    ((orderTotalBeforeLoyalty * rules.maxRedemptionPercentOfInvoice) / 100) /
      Math.max(0.01, rules.pointValueInr)
  );
  const maxAllowedPoints = Math.max(
    0,
    Math.min(available, rules.maxRedemptionPointsPerInvoice, maxByInvoicePct)
  );

  if (requestedPoints <= 0) {
    return { valid: true, maxAllowedPoints, discountAmount: 0 };
  }

  if (requestedPoints > available) {
    return {
      valid: false,
      error: `Only ${available} points available in customer balance.`,
      maxAllowedPoints,
      discountAmount: 0,
    };
  }

  if (requestedPoints < rules.minRedemptionPoints) {
    return {
      valid: false,
      error: `Minimum ${rules.minRedemptionPoints} points required to redeem.`,
      maxAllowedPoints,
      discountAmount: 0,
    };
  }

  if (requestedPoints > rules.maxRedemptionPointsPerInvoice) {
    return {
      valid: false,
      error: `Maximum ${rules.maxRedemptionPointsPerInvoice} points allowed per invoice.`,
      maxAllowedPoints,
      discountAmount: 0,
    };
  }

  if (requestedPoints > maxByInvoicePct) {
    return {
      valid: false,
      error: `Loyalty discount cannot exceed ${rules.maxRedemptionPercentOfInvoice}% of invoice value (${maxByInvoicePct} pts).`,
      maxAllowedPoints,
      discountAmount: 0,
    };
  }

  const discountAmount = roundMoney(requestedPoints * rules.pointValueInr);
  return {
    valid: true,
    maxAllowedPoints,
    discountAmount,
  };
}
