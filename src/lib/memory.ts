import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getMaxHistoryMessages, getRequiredEnv } from "./env";

export type MessageRole = "user" | "model";

export interface StoredMessage {
  id: number;
  chat_id: string;
  wa_message_id: string | null;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface ChatTurn {
  role: MessageRole;
  content: string;
}

let cachedClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  cachedClient = createClient(
    getRequiredEnv("SUPABASE_URL"),
    getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  return cachedClient;
}

export async function getConversationHistory(
  chatId: string,
  limit = getMaxHistoryMessages()
): Promise<ChatTurn[]> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("messages")
    .select("role, content, created_at")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Supabase getConversationHistory failed: ${error.message}`);
  }

  return (data ?? [])
    .reverse()
    .map((row) => ({
      role: row.role as MessageRole,
      content: row.content as string,
    }));
}

/**
 * Saves a message to Supabase.
 * Returns `false` if a message with the same `waMessageId` was already stored
 * (prevents duplicate replies when Meta retries webhooks).
 */
export async function saveMessage(params: {
  chatId: string;
  role: MessageRole;
  content: string;
  waMessageId?: string;
}): Promise<boolean> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.from("messages").insert({
    chat_id: params.chatId,
    role: params.role,
    content: params.content,
    wa_message_id: params.waMessageId ?? null,
  });

  if (error) {
    // PostgreSQL unique_violation code for duplicate wa_message_id
    if (error.code === "23505") {
      return false;
    }
    throw new Error(`Supabase saveMessage failed: ${error.message}`);
  }

  return true;
}

export async function clearConversationHistory(chatId: string): Promise<void> {
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("messages")
    .delete()
    .eq("chat_id", chatId);

  if (error) {
    throw new Error(`Supabase clearConversationHistory failed: ${error.message}`);
  }
}
