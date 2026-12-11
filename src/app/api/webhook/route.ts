import { after, NextResponse } from "next/server";
import { processIncomingMessage } from "@/lib/agent";
import { getOptionalEnv, getRequiredEnv } from "@/lib/env";
import { extractIncomingMessages, verifyMetaSignature } from "@/lib/whatsapp";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Meta WhatsApp Cloud API webhook verification handshake (GET).
 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  let expectedToken: string;
  try {
    expectedToken = getRequiredEnv("WHATSAPP_VERIFY_TOKEN");
  } catch (error) {
    console.error("Webhook verification failed:", error);
    return new Response("Server not configured", { status: 500 });
  }

  if (mode === "subscribe" && token === expectedToken && challenge) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new Response("Forbidden", { status: 403 });
}

/**
 * Meta WhatsApp Cloud API incoming webhook handler (POST).
 */
export async function POST(request: Request): Promise<Response> {
  const rawBody = await request.text();

  const appSecret = getOptionalEnv("WHATSAPP_APP_SECRET");
  if (appSecret) {
    const signature = request.headers.get("x-hub-signature-256");
    if (!verifyMetaSignature(rawBody, signature, appSecret)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const messages = extractIncomingMessages(payload);

  if (messages.length > 0) {
    // Respond 200 OK immediately so Meta never times out or retries,
    // while Vercel keeps the serverless function alive until processing finishes.
    after(async () => {
      for (const message of messages) {
        try {
          await processIncomingMessage(message);
        } catch (error) {
          console.error(`Error processing message ${message.id}:`, error);
        }
      }
    });
  }

  return NextResponse.json({ status: "ok" }, { status: 200 });
}
