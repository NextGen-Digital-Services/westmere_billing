import { NextRequest, NextResponse } from "next/server";
import { getServerWhatsAppConfig } from "@/lib/server/whatsappConfig";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let phoneNumberIdOverride = "";
  let businessAccountIdOverride = "";

  try {
    const body = (await req.json()) as {
      phoneNumberId?: string;
      businessAccountId?: string;
    };
    phoneNumberIdOverride = String(body.phoneNumberId || "").trim();
    businessAccountIdOverride = String(body.businessAccountId || "").trim();
  } catch {
    // Allow empty POST body to test env config directly
  }

  const cfg = getServerWhatsAppConfig();
  const phoneNumberId = phoneNumberIdOverride || cfg.phoneNumberId;
  const businessAccountId = businessAccountIdOverride || cfg.businessAccountId;

  if (!phoneNumberId || phoneNumberId.length < 8) {
    return NextResponse.json({
      ok: false,
      mode: cfg.hasRealToken ? "live" : "demo",
      latencyMs: Date.now() - startedAt,
      message: "Phone Number ID is missing or invalid.",
    });
  }

  if (!businessAccountId || businessAccountId.length < 8) {
    return NextResponse.json({
      ok: false,
      mode: cfg.hasRealToken ? "live" : "demo",
      latencyMs: Date.now() - startedAt,
      message: "Business Account ID (WABA ID) is missing or invalid.",
    });
  }

  if (!cfg.hasRealToken) {
    return NextResponse.json({
      ok: true,
      mode: "demo",
      latencyMs: Math.max(12, Date.now() - startedAt),
      senderNumber: cfg.senderNumber,
      businessName: cfg.businessName,
      phoneNumberId,
      businessAccountId,
      message: `Demo Mode ready for ${cfg.businessName} (${cfg.senderNumber}). Add WHATSAPP_ACCESS_TOKEN in .env.local or Vercel to switch to Live Meta Graph API (${cfg.graphApiVersion}).`,
    });
  }

  const url = `https://graph.facebook.com/${cfg.graphApiVersion}/${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating,code_verification_status`;

  try {
    const metaRes = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
      },
    });
    const data = (await metaRes.json()) as {
      display_phone_number?: string;
      verified_name?: string;
      quality_rating?: string;
      code_verification_status?: string;
      error?: { message?: string };
    };

    const latencyMs = Date.now() - startedAt;

    if (!metaRes.ok || data.error) {
      return NextResponse.json({
        ok: false,
        mode: "live",
        latencyMs,
        message: data.error?.message || `Meta Graph API returned HTTP ${metaRes.status}.`,
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "live",
      latencyMs,
      senderNumber: data.display_phone_number || cfg.senderNumber,
      businessName: data.verified_name || cfg.businessName,
      qualityRating: data.quality_rating || "UNKNOWN",
      verificationStatus: data.code_verification_status || "VERIFIED",
      phoneNumberId,
      businessAccountId,
      message: `Live Meta Graph API (${cfg.graphApiVersion}) connected: ${data.verified_name || cfg.businessName} (${data.display_phone_number || cfg.senderNumber}).`,
    });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      mode: "live",
      latencyMs: Date.now() - startedAt,
      message:
        err instanceof Error
          ? `Connection error: ${err.message}`
          : "Failed to reach Meta Graph API.",
    });
  }
}
