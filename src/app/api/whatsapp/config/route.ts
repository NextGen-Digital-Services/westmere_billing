import { NextResponse } from "next/server";
import { getPublicWhatsAppConfig } from "@/lib/server/whatsappConfig";
import { getWebhookSnapshot } from "@/lib/server/webhookStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getPublicWhatsAppConfig();
  const webhook = getWebhookSnapshot();
  return NextResponse.json({
    ok: true,
    config,
    inboundCount: webhook.messages.length,
    statusUpdatesCount: webhook.statuses.length,
  });
}
