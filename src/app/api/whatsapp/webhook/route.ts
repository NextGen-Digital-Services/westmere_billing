import { NextRequest, NextResponse } from "next/server";
import {
  formatDisplayPhone,
  getServerWhatsAppConfig,
} from "@/lib/server/whatsappConfig";
import {
  getWebhookSnapshot,
  recordInboundMessage,
  recordStatusUpdate,
} from "@/lib/server/webhookStore";

export const dynamic = "force-dynamic";

/**
 * Meta Webhook verification (GET)
 * Configure Callback URL in Meta Developers -> WhatsApp -> Configuration:
 *   https://<your-vercel-domain>/api/whatsapp/webhook
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  // If called without hub.* params, return latest webhook events for Chat UI polling
  if (!mode && !challenge) {
    return NextResponse.json({
      ok: true,
      ...getWebhookSnapshot(),
    });
  }

  const cfg = getServerWhatsAppConfig();
  if (mode === "subscribe" && token === cfg.webhookVerifyToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    { ok: false, error: "Webhook verification token mismatch." },
    { status: 403 }
  );
}

/**
 * Meta Webhook events receiver (POST)
 * Captures incoming WhatsApp messages and delivery/read statuses.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      entry?: Array<{
        changes?: Array<{
          value?: {
            contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
            messages?: Array<{
              id: string;
              from: string;
              timestamp: string;
              type: string;
              text?: { body?: string };
            }>;
            statuses?: Array<{
              id: string;
              recipient_id: string;
              status: "sent" | "delivered" | "read" | "failed";
              timestamp: string;
              errors?: Array<{ title?: string; message?: string }>;
            }>;
          };
        }>;
      }>;
    };

    const nowIso = new Date().toISOString();

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const val = change.value;
        if (!val) continue;

        const contactsMap = new Map<string, string>();
        for (const c of val.contacts ?? []) {
          if (c.wa_id && c.profile?.name) {
            contactsMap.set(c.wa_id, c.profile.name);
          }
        }

        for (const m of val.messages ?? []) {
          recordInboundMessage({
            id: m.id,
            direction: "inbound",
            fromPhone: formatDisplayPhone(m.from),
            profileName: contactsMap.get(m.from),
            text:
              m.type === "text"
                ? m.text?.body || ""
                : `[${m.type} message received]`,
            timestamp: m.timestamp
              ? new Date(Number(m.timestamp) * 1000).toISOString()
              : nowIso,
            receivedAt: nowIso,
          });
        }

        for (const s of val.statuses ?? []) {
          recordStatusUpdate({
            externalMessageId: s.id,
            recipientPhone: formatDisplayPhone(s.recipient_id),
            status: s.status,
            errorReason: s.errors?.[0]?.message || s.errors?.[0]?.title,
            timestamp: s.timestamp
              ? new Date(Number(s.timestamp) * 1000).toISOString()
              : nowIso,
          });
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Bad payload" },
      { status: 400 }
    );
  }
}
