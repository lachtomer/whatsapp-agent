export interface EnvStatus {
  ok: boolean;
  missing: string[];
  configured: Record<string, boolean>;
  model: string;
}

const REQUIRED_ENV_KEYS = [
  "WHATSAPP_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_VERIFY_TOKEN",
  "ALLOWED_PHONE_NUMBER",
  "GEMINI_API_KEY",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const DEFAULT_WHATSAPP_GRAPH_VERSION = "v22.0";
export const DEFAULT_MAX_HISTORY_MESSAGES = 30;

export const DEFAULT_SYSTEM_PROMPT = [
  "You are a helpful, reliable personal AI assistant communicating over WhatsApp.",
  "Reply in the same language the user writes in (Hebrew or English).",
  "Keep replies clear, concise, and easy to read on a phone screen.",
  "Use short paragraphs and bullet points when helpful. Avoid unnecessary markdown tables.",
].join(" ");

export function getRequiredEnv(key: (typeof REQUIRED_ENV_KEYS)[number]): string {
  const value = process.env[key]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export function getOptionalEnv(key: string): string | undefined {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
}

export function getGeminiModel(): string {
  return getOptionalEnv("GEMINI_MODEL") ?? DEFAULT_GEMINI_MODEL;
}

export function getSystemPrompt(): string {
  return getOptionalEnv("SYSTEM_PROMPT") ?? DEFAULT_SYSTEM_PROMPT;
}

export function getWhatsAppGraphVersion(): string {
  return getOptionalEnv("WHATSAPP_GRAPH_VERSION") ?? DEFAULT_WHATSAPP_GRAPH_VERSION;
}

export function getMaxHistoryMessages(): number {
  const raw = getOptionalEnv("MAX_HISTORY_MESSAGES");
  if (!raw) return DEFAULT_MAX_HISTORY_MESSAGES;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 100) : DEFAULT_MAX_HISTORY_MESSAGES;
}

export function getEnvStatus(): EnvStatus {
  const configured: Record<string, boolean> = {};
  const missing: string[] = [];

  for (const key of REQUIRED_ENV_KEYS) {
    const present = Boolean(process.env[key]?.trim());
    configured[key] = present;
    if (!present) {
      missing.push(key);
    }
  }

  configured["WHATSAPP_APP_SECRET"] = Boolean(process.env.WHATSAPP_APP_SECRET?.trim());

  return {
    ok: missing.length === 0,
    missing,
    configured,
    model: getGeminiModel(),
  };
}
