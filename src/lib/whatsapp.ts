import crypto from "node:crypto";
import { getRequiredEnv, getWhatsAppGraphVersion } from "./env";

export interface IncomingWhatsAppMessage {
  id: string;
  from: string;
  type: string;
  text: string | null;
  timestamp: string;
  senderName?: string;
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      field?: string;
      value?: {
        contacts?: Array<{
          wa_id?: string;
          profile?: { name?: string };
        }>;
        messages?: Array<{
          id?: string;
          from?: string;
          timestamp?: string;
          type?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
}

export function normalizePhoneNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function isAllowedPhone(senderPhone: string, allowedPhonesRaw: string): boolean {
  const normalizedSender = normalizePhoneNumber(senderPhone);
  if (!normalizedSender) return false;

  const allowedSet = new Set(
    allowedPhonesRaw
      .split(",")
      .map((entry) => normalizePhoneNumber(entry))
      .filter(Boolean)
  );

  return allowedSet.has(normalizedSender);
}

export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const receivedHex = signatureHeader.slice("sha256=".length).trim();
  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const receivedBuf = Buffer.from(receivedHex, "utf8");
  const expectedBuf = Buffer.from(expectedHex, "utf8");

  if (receivedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(receivedBuf, expectedBuf);
}

export function extractIncomingMessages(payload: unknown): IncomingWhatsAppMessage[] {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const data = payload as MetaWebhookPayload;
  if (data.object && data.object !== "whatsapp_business_account") {
    return [];
  }

  const result: IncomingWhatsAppMessage[] = [];

  for (const entry of data.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value?.messages?.length) continue;

      const contactMap = new Map<string, string>();
      for (const contact of value.contacts ?? []) {
        if (contact.wa_id && contact.profile?.name) {
          contactMap.set(normalizePhoneNumber(contact.wa_id), contact.profile.name);
        }
      }

      for (const message of value.messages) {
        if (!message.id || !message.from) continue;

        const normalizedFrom = normalizePhoneNumber(message.from);
        result.push({
          id: message.id,
          from: normalizedFrom,
          type: message.type ?? "unknown",
          text: message.type === "text" ? (message.text?.body ?? "").trim() : null,
          timestamp: message.timestamp ?? "",
          senderName: contactMap.get(normalizedFrom),
        });
      }
    }
  }

  return result;
}

export function chunkWhatsAppMessage(text: string, maxLength = 3900): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLength) return [cleaned];

  const chunks: string[] = [];
  let remaining = cleaned;

  while (remaining.length > maxLength) {
    const window = remaining.slice(0, maxLength);
    let splitAt = window.lastIndexOf("\n\n");
    if (splitAt < maxLength * 0.5) {
      splitAt = window.lastIndexOf("\n");
    }
    if (splitAt < maxLength * 0.5) {
      splitAt = window.lastIndexOf(" ");
    }
    if (splitAt <= 0) {
      splitAt = maxLength;
    }

    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }

  return chunks;
}

async function callWhatsAppGraphApi(body: Record<string, unknown>): Promise<void> {
  const token = getRequiredEnv("WHATSAPP_TOKEN");
  const phoneNumberId = getRequiredEnv("WHATSAPP_PHONE_NUMBER_ID");
  const version = getWhatsAppGraphVersion();
  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`WhatsApp API error (${response.status}): ${errorText}`);
  }
}

export async function sendWhatsAppText(to: string, text: string): Promise<void> {
  const chunks = chunkWhatsAppMessage(text);
  for (const chunk of chunks) {
    await callWhatsAppGraphApi({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: normalizePhoneNumber(to),
      type: "text",
      text: {
        preview_url: false,
        body: chunk,
      },
    });
  }
}

export async function markWhatsAppMessageRead(messageId: string): Promise<void> {
  try {
    await callWhatsAppGraphApi({
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
    });
  } catch (error) {
    console.warn("Failed to mark WhatsApp message as read:", error);
  }
}
