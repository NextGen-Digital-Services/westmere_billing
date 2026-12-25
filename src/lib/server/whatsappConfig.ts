export interface ServerWhatsAppConfig {
  businessName: string;
  senderNumber: string;
  senderDigits: string;
  businessAccountId: string;
  phoneNumberId: string;
  accessToken: string;
  graphApiVersion: string;
  webhookVerifyToken: string;
  defaultReceivers: string[];
  hasRealToken: boolean;
}

const PLACEHOLDER_TOKENS = new Set([
  "",
  "YOUR_META_WHATSAPP_PERMANENT_ACCESS_TOKEN",
  "YOUR_ACCESS_TOKEN",
  "REPLACE_ME",
]);

/**
 * Normalizes a phone number into Meta Cloud API digits format (e.g. "919876543210").
 * Assumes 10-digit Indian numbers when no country code is provided.
 */
export function normalizeWhatsAppDigits(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function isValidWhatsAppDigits(digits: string): boolean {
  return /^\d{10,15}$/.test(digits);
}

export function formatDisplayPhone(digits: string): string {
  const clean = normalizeWhatsAppDigits(digits);
  if (clean.length === 12 && clean.startsWith("91")) {
    return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`;
  }
  return clean ? `+${clean}` : "";
}

export function getServerWhatsAppConfig(): ServerWhatsAppConfig {
  const businessName =
    process.env.WHATSAPP_BUSINESS_NAME ||
    process.env.NEXT_PUBLIC_WHATSAPP_BUSINESS_NAME ||
    "NzxtGen Digital Services";

  const senderRaw =
    process.env.WHATSAPP_SENDER_NUMBER ||
    process.env.NEXT_PUBLIC_WHATSAPP_SENDER_NUMBER ||
    "+919310790367";
  const senderDigits = normalizeWhatsAppDigits(senderRaw);

  const businessAccountId =
    process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || "1196988869436189";
  const phoneNumberId =
    process.env.WHATSAPP_PHONE_NUMBER_ID || "1420877017785223";
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();
  const graphApiVersion = process.env.WHATSAPP_GRAPH_API_VERSION || "v21.0";
  const webhookVerifyToken =
    process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "nzxtgen_whatsapp_verify_2026";

  const defaultReceivers = (process.env.WHATSAPP_DEFAULT_RECEIVERS || "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean)
    .map((n) => formatDisplayPhone(n));

  const hasRealToken =
    accessToken.length > 20 && !PLACEHOLDER_TOKENS.has(accessToken);

  return {
    businessName,
    senderNumber: formatDisplayPhone(senderDigits),
    senderDigits,
    businessAccountId,
    phoneNumberId,
    accessToken,
    graphApiVersion,
    webhookVerifyToken,
    defaultReceivers,
    hasRealToken,
  };
}

export function getPublicWhatsAppConfig() {
  const cfg = getServerWhatsAppConfig();
  return {
    businessName: cfg.businessName,
    senderNumber: cfg.senderNumber,
    senderDigits: cfg.senderDigits,
    businessAccountId: cfg.businessAccountId,
    phoneNumberId: cfg.phoneNumberId,
    graphApiVersion: cfg.graphApiVersion,
    webhookConfigured: Boolean(cfg.webhookVerifyToken),
    defaultReceivers: cfg.defaultReceivers,
    mode: cfg.hasRealToken ? ("live" as const) : ("demo" as const),
    hasRealToken: cfg.hasRealToken,
  };
}
