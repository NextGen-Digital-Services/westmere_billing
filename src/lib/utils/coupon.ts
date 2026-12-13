import {
  Coupon,
  CouponRedemption,
  Customer,
  Product,
} from "../types";
import { roundMoney } from "./format";

export interface CouponCartItem {
  product: Product;
  quantity: number;
  lineSubtotal: number;
}

export interface CouponValidationResult {
  valid: boolean;
  error?: string;
  discountAmount: number;
  bonusPoints: number;
  waiveShipping: boolean;
  coupon?: Coupon;
}

export function validateAndComputeCoupon(params: {
  code: string;
  coupons: Coupon[];
  redemptions: CouponRedemption[];
  customer?: Customer;
  cartItems: CouponCartItem[];
  subtotal: number;
  shippingCharges: number;
  now?: Date;
}): CouponValidationResult {
  const code = params.code.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      error: "Enter a coupon code.",
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  const coupon = params.coupons.find(
    (c) => c.code.toUpperCase() === code
  );
  if (!coupon) {
    return {
      valid: false,
      error: `Coupon "${code}" was not found.`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  if (coupon.status !== "active") {
    return {
      valid: false,
      error: `Coupon "${coupon.code}" is currently ${coupon.status}.`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  const now = params.now ?? new Date();
  const start = new Date(coupon.startDate);
  const expiry = new Date(coupon.expiryDate);
  expiry.setHours(23, 59, 59, 999);

  if (now < start) {
    return {
      valid: false,
      error: `Coupon "${coupon.code}" starts on ${coupon.startDate}.`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  if (now > expiry) {
    return {
      valid: false,
      error: `Coupon "${coupon.code}" expired on ${coupon.expiryDate}.`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  if (coupon.totalLimit > 0 && coupon.usedCount >= coupon.totalLimit) {
    return {
      valid: false,
      error: `Coupon "${coupon.code}" has reached its maximum usage limit.`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  if (params.subtotal < coupon.minPurchase) {
    return {
      valid: false,
      error: `Minimum purchase of ₹${coupon.minPurchase.toLocaleString("en-IN")} required for "${coupon.code}".`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  if (params.customer) {
    const custUses = params.redemptions.filter(
      (r) =>
        r.couponId === coupon.id &&
        r.customerId === params.customer!.id &&
        !r.isReversed
    ).length;

    if (coupon.perCustomerLimit > 0 && custUses >= coupon.perCustomerLimit) {
      return {
        valid: false,
        error: `Customer has already used "${coupon.code}" (${custUses}/${coupon.perCustomerLimit}).`,
        discountAmount: 0,
        bonusPoints: 0,
        waiveShipping: false,
      };
    }

    if (
      coupon.applicableGroupIds.length > 0 &&
      !coupon.applicableGroupIds.some((gid) =>
        params.customer!.groupIds.includes(gid)
      )
    ) {
      return {
        valid: false,
        error: `Coupon "${coupon.code}" is restricted to specific customer groups.`,
        discountAmount: 0,
        bonusPoints: 0,
        waiveShipping: false,
      };
    }

    if (
      coupon.type === "first_purchase" &&
      params.customer.totalInvoices > 0
    ) {
      return {
        valid: false,
        error: `Coupon "${coupon.code}" is valid only on a customer's first purchase.`,
        discountAmount: 0,
        bonusPoints: 0,
        waiveShipping: false,
      };
    }
  } else if (
    coupon.applicableGroupIds.length > 0 ||
    coupon.type === "first_purchase"
  ) {
    return {
      valid: false,
      error: `Select a customer first to validate "${coupon.code}".`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  // Filter eligible cart items if product/category scoped
  let eligibleItems = params.cartItems;
  if (coupon.applicableProductIds.length > 0) {
    eligibleItems = eligibleItems.filter((item) =>
      coupon.applicableProductIds.includes(item.product.id)
    );
  }
  if (coupon.applicableCategoryIds.length > 0) {
    eligibleItems = eligibleItems.filter((item) =>
      coupon.applicableCategoryIds.includes(item.product.categoryId)
    );
  }

  if (
    (coupon.applicableProductIds.length > 0 ||
      coupon.applicableCategoryIds.length > 0 ||
      coupon.type === "product_discount" ||
      coupon.type === "category_discount") &&
    eligibleItems.length === 0
  ) {
    return {
      valid: false,
      error: `No items in the cart qualify for "${coupon.code}".`,
      discountAmount: 0,
      bonusPoints: 0,
      waiveShipping: false,
    };
  }

  const eligibleSubtotal = eligibleItems.reduce(
    (sum, i) => sum + i.lineSubtotal,
    0
  );

  let discountAmount = 0;
  let bonusPoints = 0;
  let waiveShipping = false;

  switch (coupon.type) {
    case "percentage":
    case "category_discount":
    case "product_discount":
    case "first_purchase": {
      discountAmount = roundMoney((eligibleSubtotal * coupon.value) / 100);
      break;
    }
    case "flat": {
      discountAmount = roundMoney(Math.min(eligibleSubtotal, coupon.value));
      break;
    }
    case "free_shipping": {
      waiveShipping = true;
      discountAmount = roundMoney(Math.max(0, params.shippingCharges));
      break;
    }
    case "bogo": {
      // Buy 1 Get 1 free on cheapest eligible unit when qty >= 2
      const totalQty = eligibleItems.reduce((s, i) => s + i.quantity, 0);
      if (totalQty < 2) {
        return {
          valid: false,
          error: `Add at least 2 qualifying items for BOGO coupon "${coupon.code}".`,
          discountAmount: 0,
          bonusPoints: 0,
          waiveShipping: false,
        };
      }
      const unitPrices = eligibleItems.flatMap((i) =>
        Array.from({ length: i.quantity }, () => i.product.sellingPrice)
      );
      unitPrices.sort((a, b) => a - b);
      const freeUnits = Math.floor(unitPrices.length / 2);
      discountAmount = roundMoney(
        unitPrices.slice(0, freeUnits).reduce((s, p) => s + p, 0)
      );
      break;
    }
    case "buy_x_get_y": {
      const buyX = Math.max(1, coupon.buyQuantity ?? 2);
      const getY = Math.max(1, coupon.getQuantity ?? 1);
      const unitPrices = eligibleItems.flatMap((i) =>
        Array.from({ length: i.quantity }, () => i.product.sellingPrice)
      );
      if (unitPrices.length < buyX + getY) {
        return {
          valid: false,
          error: `Add at least ${buyX + getY} qualifying items for "${coupon.code}".`,
          discountAmount: 0,
          bonusPoints: 0,
          waiveShipping: false,
        };
      }
      unitPrices.sort((a, b) => a - b);
      const freeCount =
        Math.floor(unitPrices.length / (buyX + getY)) * getY;
      discountAmount = roundMoney(
        unitPrices.slice(0, freeCount).reduce((s, p) => s + p, 0)
      );
      break;
    }
    case "tiered_spend": {
      const threshold = coupon.tierThreshold ?? coupon.minPurchase;
      if (params.subtotal >= threshold) {
        discountAmount = roundMoney((params.subtotal * coupon.value) / 100);
      } else {
        discountAmount = roundMoney(
          Math.min(params.subtotal, (coupon.value / 2 / 100) * params.subtotal)
        );
      }
      break;
    }
    case "cashback_points": {
      bonusPoints = Math.round(coupon.value);
      discountAmount = 0;
      break;
    }
  }

  if (coupon.maxDiscount > 0 && discountAmount > coupon.maxDiscount) {
    discountAmount = roundMoney(coupon.maxDiscount);
  }

  discountAmount = Math.min(discountAmount, params.subtotal + (waiveShipping ? params.shippingCharges : 0));

  return {
    valid: true,
    discountAmount: roundMoney(discountAmount),
    bonusPoints,
    waiveShipping,
    coupon,
  };
}
