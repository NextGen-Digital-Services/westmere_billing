export interface WebhookMessageEvent {
  id: string;
  direction: "inbound";
  fromPhone: string;
  profileName?: string;
  text: string;
  timestamp: string;
  receivedAt: string;
}

export interface WebhookStatusEvent {
  externalMessageId: string;
  recipientPhone: string;
  status: "sent" | "delivered" | "read" | "failed";
  errorReason?: string;
  timestamp: string;
}

interface WebhookStore {
  messages: WebhookMessageEvent[];
  statuses: WebhookStatusEvent[];
}

const globalForWebhook = globalThis as unknown as {
  __westmereWaWebhookStore?: WebhookStore;
};

function getStore(): WebhookStore {
  if (!globalForWebhook.__westmereWaWebhookStore) {
    globalForWebhook.__westmereWaWebhookStore = {
      messages: [],
      statuses: [],
    };
  }
  return globalForWebhook.__westmereWaWebhookStore;
}

const MAX_EVENTS = 250;

export function recordInboundMessage(evt: WebhookMessageEvent): void {
  const store = getStore();
  if (store.messages.some((m) => m.id === evt.id)) return;
  store.messages.unshift(evt);
  if (store.messages.length > MAX_EVENTS) store.messages.length = MAX_EVENTS;
}

export function recordStatusUpdate(evt: WebhookStatusEvent): void {
  const store = getStore();
  store.statuses.unshift(evt);
  if (store.statuses.length > MAX_EVENTS) store.statuses.length = MAX_EVENTS;
}

export function getWebhookSnapshot(): WebhookStore {
  const store = getStore();
  return {
    messages: [...store.messages],
    statuses: [...store.statuses],
  };
}
