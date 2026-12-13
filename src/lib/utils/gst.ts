import { InvoiceItem } from "../types";
import { fromPaise, toPaise, roundMoney } from "./format";

export interface InvoiceLineInput {
  productId: string;
  variantId?: string;
  productName: string;
  sku: string;
  hsnCode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  gstRate: number;
}

export interface InvoiceCalcInput {
  items: InvoiceLineInput[];
  companyState: string;
  placeOfSupplyState: string;
  pricesIncludeTax: boolean;
  gstEnabled: boolean;
  invoiceDiscountType: "percentage" | "fixed";
  invoiceDiscountValue: number;
  couponDiscount: number;
  loyaltyDiscount: number;
  shippingCharges: number;
  additionalCharges: number;
}

export interface InvoiceCalcResult {
  isInterState: boolean;
  items: Omit<InvoiceItem, "id" | "invoiceId" | "companyId">[];
  subtotal: number;
  itemDiscountTotal: number;
  invoiceDiscountAmount: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  roundOff: number;
  grandTotal: number;
}

export function calculateInvoiceTotals(input: InvoiceCalcInput): InvoiceCalcResult {
  const isInterState =
    input.companyState.trim().toLowerCase() !==
    input.placeOfSupplyState.trim().toLowerCase();

  let subtotalPaise = 0;
  let itemDiscountPaise = 0;

  // Step 1: compute gross line amounts and per-item discounts
  const preliminaryLines = input.items.map((line) => {
    const qty = Math.max(0, line.quantity);
    const unitPaise = toPaise(Math.max(0, line.unitPrice));
    const grossPaise = Math.round(unitPaise * qty);
    const discPct = Math.min(100, Math.max(0, line.discountPercent || 0));
    const discPaise = Math.round((grossPaise * discPct) / 100);
    const netAfterItemDiscPaise = Math.max(0, grossPaise - discPaise);

    subtotalPaise += grossPaise;
    itemDiscountPaise += discPaise;

    return {
      ...line,
      qty,
      grossPaise,
      discPaise,
      netAfterItemDiscPaise,
    };
  });

  const netLinesPaise = preliminaryLines.reduce(
    (sum, l) => sum + l.netAfterItemDiscPaise,
    0
  );

  // Step 2: invoice-level discount + coupon + loyalty discount allocated proportionally before tax
  let invoiceDiscountPaise = 0;
  if (input.invoiceDiscountType === "percentage") {
    const pct = Math.min(100, Math.max(0, input.invoiceDiscountValue || 0));
    invoiceDiscountPaise = Math.round((netLinesPaise * pct) / 100);
  } else {
    invoiceDiscountPaise = Math.min(
      netLinesPaise,
      toPaise(Math.max(0, input.invoiceDiscountValue || 0))
    );
  }

  const couponPaise = Math.min(
    Math.max(0, netLinesPaise - invoiceDiscountPaise),
    toPaise(Math.max(0, input.couponDiscount || 0))
  );
  const loyaltyPaise = Math.min(
    Math.max(0, netLinesPaise - invoiceDiscountPaise - couponPaise),
    toPaise(Math.max(0, input.loyaltyDiscount || 0))
  );

  const totalOrderLevelDiscountPaise =
    invoiceDiscountPaise + couponPaise + loyaltyPaise;

  let taxableTotalPaise = 0;
  let cgstTotalPaise = 0;
  let sgstTotalPaise = 0;
  let igstTotalPaise = 0;

  const computedItems: Omit<InvoiceItem, "id" | "invoiceId" | "companyId">[] =
    preliminaryLines.map((line) => {
      const shareRatio =
        netLinesPaise > 0 ? line.netAfterItemDiscPaise / netLinesPaise : 0;
      const allocatedOrderDiscPaise = Math.round(
        totalOrderLevelDiscountPaise * shareRatio
      );
      const effectiveLinePaise = Math.max(
        0,
        line.netAfterItemDiscPaise - allocatedOrderDiscPaise
      );
      const gstRate = input.gstEnabled ? Math.max(0, line.gstRate) : 0;

      let lineTaxablePaise = effectiveLinePaise;
      let lineTaxPaise = 0;

      if (gstRate > 0) {
        if (input.pricesIncludeTax) {
          lineTaxablePaise = Math.round(
            (effectiveLinePaise * 100) / (100 + gstRate)
          );
          lineTaxPaise = effectiveLinePaise - lineTaxablePaise;
        } else {
          lineTaxPaise = Math.round((effectiveLinePaise * gstRate) / 100);
        }
      }

      let cgstPaise = 0;
      let sgstPaise = 0;
      let igstPaise = 0;

      if (isInterState) {
        igstPaise = lineTaxPaise;
      } else {
        cgstPaise = Math.floor(lineTaxPaise / 2);
        sgstPaise = lineTaxPaise - cgstPaise;
      }

      taxableTotalPaise += lineTaxablePaise;
      cgstTotalPaise += cgstPaise;
      sgstTotalPaise += sgstPaise;
      igstTotalPaise += igstPaise;

      const lineTotalPaise = lineTaxablePaise + lineTaxPaise;

      return {
        productId: line.productId,
        variantId: line.variantId,
        productName: line.productName,
        sku: line.sku,
        hsnCode: line.hsnCode,
        unit: line.unit,
        quantity: line.qty,
        unitPrice: roundMoney(line.unitPrice),
        discountPercent: line.discountPercent,
        discountAmount: fromPaise(line.discPaise),
        taxableValue: fromPaise(lineTaxablePaise),
        gstRate,
        cgstAmount: fromPaise(cgstPaise),
        sgstAmount: fromPaise(sgstPaise),
        igstAmount: fromPaise(igstPaise),
        lineTotal: fromPaise(lineTotalPaise),
      };
    });

  const shippingPaise = toPaise(Math.max(0, input.shippingCharges || 0));
  const additionalPaise = toPaise(Math.max(0, input.additionalCharges || 0));

  const rawGrandPaise =
    taxableTotalPaise +
    cgstTotalPaise +
    sgstTotalPaise +
    igstTotalPaise +
    shippingPaise +
    additionalPaise;

  const roundedGrandPaise = Math.round(rawGrandPaise / 100) * 100;
  const roundOffPaise = roundedGrandPaise - rawGrandPaise;

  return {
    isInterState,
    items: computedItems,
    subtotal: fromPaise(subtotalPaise),
    itemDiscountTotal: fromPaise(itemDiscountPaise),
    invoiceDiscountAmount: fromPaise(invoiceDiscountPaise),
    taxableTotal: fromPaise(taxableTotalPaise),
    cgstTotal: fromPaise(cgstTotalPaise),
    sgstTotal: fromPaise(sgstTotalPaise),
    igstTotal: fromPaise(igstTotalPaise),
    taxTotal: fromPaise(cgstTotalPaise + sgstTotalPaise + igstTotalPaise),
    roundOff: fromPaise(roundOffPaise),
    grandTotal: fromPaise(roundedGrandPaise),
  };
}
