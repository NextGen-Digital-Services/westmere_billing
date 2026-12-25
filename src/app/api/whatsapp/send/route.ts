import { NextRequest, NextResponse } from "next/server";
import {
  formatDisplayPhone,
  getServerWhatsAppConfig,
  isValidWhatsAppDigits,
  normalizeWhatsAppDigits,
} from "@/lib/server/whatsappConfig";

export const dynamic = "force-dynamic";

interface SendBody {
  /** One or multiple receiver numbers */
  recipients: string[];
  /** Message type: free-form text (24h window) or approved Meta template */
  type?: "text" | "template";
  /** Text message content (used when type === "text") */
  message?: string;
  /** Template name in Meta WhatsApp Manager (used when type === "template") */
  templateName?: string;
  /** Template language code (default en_US) */
  languageCode?: string;
  /** Optional body variable strings for template */
  templateParameters?: string[];
  /** Optional overrides from Settings (only used when explicitly sent) */
  overridePhoneNumberId?: string;
}

export interface SendResultItem {
  toPhone: string;
  toDigits: string;
  ok: boolean;
  mode: "live" | "demo";
  status: "Sent" | "Failed";
  externalMessageId: string;
  error?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SendBody;
    const rawRecipients = Array.isArray(body.recipients) ? body.recipients : [];
    const uniqueDigits = Array.from(
      new Set(
        rawRecipients
          .map((r) => normalizeWhatsAppDigits(String(r || "")))
          .filter(Boolean)
      )
    );

    if (uniqueDigits.length === 0) {
      return NextResponse.json(
        { ok: false, error: "At least one receiver phone number is required." },
        { status: 400 }
      );
    }

    const type = body.type === "template" ? "template" : "text";
    const messageText = String(body.message || "").trim();
    const templateName = String(body.templateName || "").trim();

    if (type === "text" && !messageText) {
      return NextResponse.json(
        { ok: false, error: "Message text cannot be empty." },
        { status: 400 }
      );
    }

    if (type === "template" && !templateName) {
      return NextResponse.json(
        { ok: false, error: "Template name is required for template messages." },
        { status: 400 }
      );
    }

    const cfg = getServerWhatsAppConfig();
    const phoneNumberId = body.overridePhoneNumberId?.trim() || cfg.phoneNumberId;
    const mode: "live" | "demo" = cfg.hasRealToken ? "live" : "demo";

    const results: SendResultItem[] = [];

    for (const toDigits of uniqueDigits) {
      const toPhone = formatDisplayPhone(toDigits);

      if (!isValidWhatsAppDigits(toDigits)) {
        results.push({
          toPhone: toPhone || toDigits,
          toDigits,
          ok: false,
          mode,
          status: "Failed",
          externalMessageId: `invalid_${Date.now()}`,
          error: "Invalid mobile number format. Include country code (e.g. +919876543210).",
        });
        continue;
      }

      if (!cfg.hasRealToken) {
        // Safe demo mode when WHATSAPP_ACCESS_TOKEN is not yet configured in .env / Vercel
        results.push({
          toPhone,
          toDigits,
          ok: true,
          mode: "demo",
          status: "Sent",
          externalMessageId: `wamid.demo.${Date.now().toString(36)}.${toDigits.slice(-4)}`,
        });
        continue;
      }

      const payload: Record<string, unknown> =
        type === "template"
          ? {
              messaging_product: "whatsapp",
              to: toDigits,
              type: "template",
              template: {
                name: templateName,
                language: { code: body.languageCode || "en_US" },
                ...(body.templateParameters && body.templateParameters.length > 0
                  ? {
                      components: [
                        {
                          type: "body",
                          parameters: body.templateParameters.map((text) => ({
                            type: "text",
                            text: String(text),
                          })),
                        },
                      ],
                    }
                  : {}),
              },
            }
          : {
              messaging_product: "whatsapp",
              recipient_type: "individual",
              to: toDigits,
              type: "text",
              text: {
                preview_url: false,
                body: messageText,
              },
            };

      const url = `https://graph.facebook.com/${cfg.graphApiVersion}/${phoneNumberId}/messages`;

      try {
        const metaRes = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cfg.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        const data = (await metaRes.json()) as {
          messages?: { id: string }[];
          error?: { message?: string; code?: number; error_subcode?: number };
        };

        if (!metaRes.ok || data.error) {
          results.push({
            toPhone,
            toDigits,
            ok: false,
            mode: "live",
            status: "Failed",
            externalMessageId: `err_${Date.now()}`,
            error:
              data.error?.message ||
              `Meta API error (HTTP ${metaRes.status})`,
          });
        } else {
          results.push({
            toPhone,
            toDigits,
            ok: true,
            mode: "live",
            status: "Sent",
            externalMessageId:
              data.messages?.[0]?.id ||
              `wamid.live.${Date.now().toString(36)}`,
          });
        }
      } catch (networkErr) {
        results.push({
          toPhone,
          toDigits,
          ok: false,
          mode: "live",
          status: "Failed",
          externalMessageId: `net_${Date.now()}`,
          error:
            networkErr instanceof Error
              ? networkErr.message
              : "Network error contacting Meta Graph API.",
        });
      }
    }

    const successCount = results.filter((r) => r.ok).length;
    const failedCount = results.length - successCount;

    return NextResponse.json({
      ok: successCount > 0,
      mode,
      senderNumber: cfg.senderNumber,
      businessName: cfg.businessName,
      phoneNumberId,
      successCount,
      failedCount,
      results,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Invalid request payload.",
      },
      { status: 400 }
    );
  }
}
