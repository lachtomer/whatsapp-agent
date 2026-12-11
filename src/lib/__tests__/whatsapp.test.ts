import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  chunkWhatsAppMessage,
  extractIncomingMessages,
  isAllowedPhone,
  normalizePhoneNumber,
  verifyMetaSignature,
} from "../whatsapp";

describe("normalizePhoneNumber & isAllowedPhone", () => {
  it("normalizes symbols and spaces", () => {
    expect(normalizePhoneNumber("+972 50-123-4567")).toBe("972501234567");
  });

  it("matches single or comma-separated allowed numbers", () => {
    expect(isAllowedPhone("972501234567", "+972-50-123-4567")).toBe(true);
    expect(isAllowedPhone("972529998877", "972501234567, 972529998877")).toBe(true);
    expect(isAllowedPhone("972541112222", "972501234567")).toBe(false);
    expect(isAllowedPhone("", "972501234567")).toBe(false);
  });
});

describe("verifyMetaSignature", () => {
  const secret = "test_app_secret";
  const body = JSON.stringify({ object: "whatsapp_business_account" });

  it("validates a correct HMAC-SHA256 signature", () => {
    const sig =
      "sha256=" +
      crypto.createHmac("sha256", secret).update(body, "utf8").digest("hex");
    expect(verifyMetaSignature(body, sig, secret)).toBe(true);
  });

  it("rejects missing or tampered signatures", () => {
    expect(verifyMetaSignature(body, null, secret)).toBe(false);
    expect(verifyMetaSignature(body, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyMetaSignature(body + "x", "sha256=deadbeef", secret)).toBe(false);
  });
});

describe("extractIncomingMessages", () => {
  it("extracts text messages and sender name", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              field: "messages",
              value: {
                contacts: [{ wa_id: "972501234567", profile: { name: "Tomer" } }],
                messages: [
                  {
                    id: "wamid.123",
                    from: "972501234567",
                    timestamp: "1730000000",
                    type: "text",
                    text: { body: " שלום סוכן! " },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const messages = extractIncomingMessages(payload);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toEqual({
      id: "wamid.123",
      from: "972501234567",
      type: "text",
      text: "שלום סוכן!",
      timestamp: "1730000000",
      senderName: "Tomer",
    });
  });

  it("ignores delivery/read status webhooks", () => {
    const statusPayload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [{ id: "wamid.123", status: "read" }],
              },
            },
          ],
        },
      ],
    };

    expect(extractIncomingMessages(statusPayload)).toEqual([]);
  });
});

describe("chunkWhatsAppMessage", () => {
  it("keeps short text intact and splits long text cleanly", () => {
    expect(chunkWhatsAppMessage("שלום עולם", 50)).toEqual(["שלום עולם"]);

    const longText = "פסקה ראשונה ארוכה.\n\nפסקה שנייה ארוכה.\n\nפסקה שלישית.";
    const chunks = chunkWhatsAppMessage(longText, 25);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(25);
    }
  });
});
