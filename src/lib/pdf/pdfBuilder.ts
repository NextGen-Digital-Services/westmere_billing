import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Company, CompanySettings, CreditNote, Invoice, Payment } from "../types";
import { amountInWordsINR } from "../utils/format";

function pdfMoney(val: number): string {
  return `Rs. ${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [11, 31, 58];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [
    Number.isNaN(r) ? 11 : r,
    Number.isNaN(g) ? 31 : g,
    Number.isNaN(b) ? 58 : b,
  ];
}

export function buildInvoicePdfDoc(params: {
  invoice: Invoice;
  company: Company;
  settings: CompanySettings;
  payments?: Payment[];
}): jsPDF {
  const { invoice, company, settings, payments = [] } = params;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 36;

  const primaryRgb = hexToRgb(settings.primaryColor || "#0B1F3A");
  const accentRgb = hexToRgb(settings.accentColor || "#C9A24B");

  // Header band
  doc.setFillColor(...primaryRgb);
  doc.rect(0, 0, pageWidth, 88, "F");
  doc.setFillColor(...accentRgb);
  doc.rect(0, 88, pageWidth, 3, "F");

  let textStartX = margin;
  if (company.logoBase64 && company.logoBase64.startsWith("data:image")) {
    try {
      const fmt = company.logoBase64.includes("png") ? "PNG" : "JPEG";
      doc.addImage(company.logoBase64, fmt, margin, 18, 52, 52);
      textStartX = margin + 64;
    } catch {
      // ignore invalid base64 image
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(company.name, textStartX, 34);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `${company.address}, ${company.city}, ${company.state} - ${company.pincode}`,
    textStartX,
    50
  );
  doc.text(
    `Ph: ${company.mobile}  |  Email: ${company.email}${company.gstin ? `  |  GSTIN: ${company.gstin}` : ""}`,
    textStartX,
    64
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...accentRgb);
  doc.text("TAX INVOICE", pageWidth - margin, 36, { align: "right" });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9.5);
  doc.text(invoice.invoiceNumber, pageWidth - margin, 52, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`Status: ${invoice.status}`, pageWidth - margin, 66, {
    align: "right",
  });

  // Bill To & Invoice Meta
  let y = 112;
  doc.setTextColor(11, 31, 58);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("BILL TO", margin, y);
  doc.text("INVOICE DETAILS", pageWidth - 210, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  y += 14;
  doc.setFont("helvetica", "bold");
  doc.text(invoice.customerName, margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(`Invoice Date: ${invoice.invoiceDate.slice(0, 10)}`, pageWidth - 210, y);

  y += 13;
  doc.text(`Mobile: ${invoice.customerMobile}`, margin, y);
  doc.text(`Due Date: ${invoice.dueDate.slice(0, 10)}`, pageWidth - 210, y);

  y += 13;
  const addrLines = doc.splitTextToSize(
    `${invoice.customerAddress || "-"} (${invoice.customerState})`,
    260
  );
  doc.text(addrLines, margin, y);
  doc.text(
    `Place of Supply: ${invoice.placeOfSupplyState} (${invoice.isInterState ? "IGST" : "CGST+SGST"})`,
    pageWidth - 210,
    y
  );

  if (invoice.customerGstin) {
    doc.text(
      `Customer GSTIN: ${invoice.customerGstin}`,
      margin,
      y + addrLines.length * 11 + 2
    );
  }

  const tableStartY = Math.max(y + addrLines.length * 12 + 16, 188);

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin, right: margin },
    headStyles: {
      fillColor: primaryRgb,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 246, 240],
    },
    head: [
      [
        "#",
        "Item & SKU",
        "HSN",
        "Qty",
        "Rate",
        "Disc",
        "Taxable",
        invoice.isInterState ? "IGST" : "CGST+SGST",
        "Total",
      ],
    ],
    body: invoice.items.map((item, idx) => [
      String(idx + 1),
      `${item.productName}\nSKU: ${item.sku}`,
      item.hsnCode || "-",
      `${item.quantity} ${item.unit}`,
      pdfMoney(item.unitPrice),
      item.discountAmount > 0 ? pdfMoney(item.discountAmount) : "-",
      pdfMoney(item.taxableValue),
      `${item.gstRate}% (${pdfMoney(
        item.igstAmount + item.cgstAmount + item.sgstAmount
      )})`,
      pdfMoney(item.lineTotal),
    ]),
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? tableStartY + 120;

  let summaryY = finalY + 18;
  if (summaryY > 680) {
    doc.addPage();
    summaryY = 40;
  }

  // Left: Amount in words, payment methods, terms
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...primaryRgb);
  doc.text("Amount in Words:", margin, summaryY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40, 40, 40);
  const wordsLines = doc.splitTextToSize(
    amountInWordsINR(invoice.grandTotal),
    270
  );
  doc.text(wordsLines, margin, summaryY + 12);

  let leftY = summaryY + 18 + wordsLines.length * 11;
  if (payments.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...primaryRgb);
    doc.text("Payments Recorded:", margin, leftY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40, 40, 40);
    leftY += 12;
    payments.slice(0, 4).forEach((p) => {
      doc.text(
        `${p.paymentDate.slice(0, 10)} • ${p.method} • ${pdfMoney(p.amount)}`,
        margin,
        leftY
      );
      leftY += 11;
    });
  }

  leftY += 6;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...primaryRgb);
  doc.text("Payment Terms & Conditions:", margin, leftY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(70, 70, 70);
  const termsLines = doc.splitTextToSize(
    `${settings.paymentTerms}\n${settings.termsAndConditions}`,
    275
  );
  doc.text(termsLines, margin, leftY + 11);

  // Right: Totals summary box
  const boxX = pageWidth - margin - 205;
  const rows: [string, string, boolean?][] = [
    ["Subtotal", pdfMoney(invoice.subtotal)],
    [
      "Discounts",
      `-${pdfMoney(
        invoice.itemDiscountTotal +
          invoice.invoiceDiscountAmount +
          invoice.couponDiscount +
          invoice.loyaltyDiscount
      )}`,
    ],
    ["Taxable Value", pdfMoney(invoice.taxableTotal)],
  ];
  if (invoice.isInterState) {
    rows.push(["IGST", pdfMoney(invoice.igstTotal)]);
  } else {
    rows.push(["CGST", pdfMoney(invoice.cgstTotal)]);
    rows.push(["SGST", pdfMoney(invoice.sgstTotal)]);
  }
  if (invoice.shippingCharges > 0) {
    rows.push(["Shipping Charges", pdfMoney(invoice.shippingCharges)]);
  }
  if (invoice.additionalCharges > 0) {
    rows.push(["Additional Charges", pdfMoney(invoice.additionalCharges)]);
  }
  if (invoice.roundOff !== 0) {
    rows.push(["Round Off", pdfMoney(invoice.roundOff)]);
  }
  rows.push(["Grand Total", pdfMoney(invoice.grandTotal), true]);
  rows.push(["Paid Amount", pdfMoney(invoice.paidAmount)]);
  rows.push(["Pending Balance", pdfMoney(invoice.pendingAmount), true]);

  let ry = summaryY;
  rows.forEach(([label, val, bold]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(bold ? 9.5 : 8.5);
    doc.setTextColor(bold ? primaryRgb[0] : 50, bold ? primaryRgb[1] : 50, bold ? primaryRgb[2] : 50);
    doc.text(label, boxX, ry);
    doc.text(val, pageWidth - margin, ry, { align: "right" });
    ry += 14;
  });

  // Signature area
  const sigY = Math.max(ry + 22, leftY + termsLines.length * 10 + 24);
  if (sigY < 765) {
    if (settings.signatureBase64 && settings.signatureBase64.startsWith("data:image")) {
      try {
        doc.addImage(settings.signatureBase64, "PNG", pageWidth - margin - 120, sigY - 34, 100, 30);
      } catch {
        // ignore invalid signature image
      }
    }
    doc.setDrawColor(180, 180, 180);
    doc.line(pageWidth - margin - 140, sigY, pageWidth - margin, sigY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...primaryRgb);
    doc.text(`For ${company.name}`, pageWidth - margin, sigY + 12, {
      align: "right",
    });
    doc.setFont("helvetica", "normal");
    doc.text("Authorised Signatory", pageWidth - margin, sigY + 23, {
      align: "right",
    });
  }

  // Footer
  doc.setFontSize(7.5);
  doc.setTextColor(110, 110, 110);
  doc.text(
    settings.invoiceFooter || "Thank you for your business!",
    pageWidth / 2,
    812,
    { align: "center" }
  );

  return doc;
}

export function buildCreditNotePdfDoc(params: {
  creditNote: CreditNote;
  company: Company;
  settings: CompanySettings;
}): jsPDF {
  const { creditNote, company, settings } = params;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 36;
  const primaryRgb = hexToRgb(settings.primaryColor || "#0B1F3A");
  const accentRgb = hexToRgb(settings.accentColor || "#C9A24B");

  doc.setFillColor(...primaryRgb);
  doc.rect(0, 0, pageWidth, 80, "F");
  doc.setFillColor(...accentRgb);
  doc.rect(0, 80, pageWidth, 3, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(company.name, margin, 34);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`${company.address}, ${company.city} | GSTIN: ${company.gstin || "N/A"}`, margin, 52);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...accentRgb);
  doc.text("CREDIT NOTE", pageWidth - margin, 34, { align: "right" });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text(creditNote.creditNoteNumber, pageWidth - margin, 52, { align: "right" });

  doc.setTextColor(20, 20, 20);
  doc.setFontSize(9);
  doc.text(`Customer: ${creditNote.customerName}`, margin, 108);
  doc.text(`Against Invoice: ${creditNote.invoiceNumber}`, margin, 124);
  doc.text(`Reason: ${creditNote.reason}`, margin, 140);
  doc.text(`Date: ${creditNote.createdAt.slice(0, 10)}`, pageWidth - margin, 108, {
    align: "right",
  });
  doc.text(`Refund Method: ${creditNote.refundMethod}`, pageWidth - margin, 124, {
    align: "right",
  });

  autoTable(doc, {
    startY: 164,
    margin: { left: margin, right: margin },
    headStyles: { fillColor: primaryRgb, textColor: [255, 255, 255], fontSize: 8.5 },
    head: [["Item", "SKU", "Qty", "Rate", "GST", "Total"]],
    body: creditNote.items.map((item) => [
      item.productName,
      item.sku,
      String(item.quantity),
      pdfMoney(item.unitPrice),
      pdfMoney(item.taxAmount),
      pdfMoney(item.totalAmount),
    ]),
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 280;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(
    `Total Credit / Refund Amount: ${pdfMoney(creditNote.totalRefundAmount)}`,
    pageWidth - margin,
    finalY + 28,
    { align: "right" }
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `In Words: ${amountInWordsINR(creditNote.totalRefundAmount)}`,
    margin,
    finalY + 46
  );

  return doc;
}

export function buildReportPdfDoc(params: {
  title: string;
  subtitle: string;
  companyName: string;
  headers: string[];
  rows: (string | number)[][];
  summaryPairs?: [string, string][];
}): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 32;

  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 64, "F");
  doc.setFillColor(201, 162, 75);
  doc.rect(0, 64, pageWidth, 3, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(params.title, margin, 28);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`${params.companyName}  •  ${params.subtitle}`, margin, 46);
  doc.text(
    `Generated: ${new Date().toISOString().slice(0, 10)}`,
    pageWidth - margin,
    46,
    { align: "right" }
  );

  let startY = 82;
  if (params.summaryPairs && params.summaryPairs.length > 0) {
    doc.setTextColor(11, 31, 58);
    doc.setFontSize(9);
    const summaryText = params.summaryPairs
      .map(([k, v]) => `${k}: ${v}`)
      .join("   |   ");
    doc.text(summaryText, margin, startY);
    startY += 16;
  }

  autoTable(doc, {
    startY,
    margin: { left: margin, right: margin },
    headStyles: { fillColor: [11, 31, 58], textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 7.8 },
    alternateRowStyles: { fillColor: [248, 246, 240] },
    head: [params.headers],
    body: params.rows.map((r) => r.map((c) => String(c))),
  });

  return doc;
}
