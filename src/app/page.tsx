import { getEnvStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

const ENV_LABELS: Record<string, string> = {
  WHATSAPP_TOKEN: "Meta WhatsApp Access Token",
  WHATSAPP_PHONE_NUMBER_ID: "WhatsApp Phone Number ID",
  WHATSAPP_VERIFY_TOKEN: "Webhook Verify Token",
  WHATSAPP_APP_SECRET: "Meta App Secret (HMAC Security – מומלץ)",
  ALLOWED_PHONE_NUMBER: "מספר טלפון מורשה (Whitelist)",
  GEMINI_API_KEY: "Google Gemini API Key",
  SUPABASE_URL: "Supabase Project URL",
  SUPABASE_SERVICE_ROLE_KEY: "Supabase Service Role Key",
};

export default function HomePage() {
  const status = getEnvStatus();

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5 py-12">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              WhatsApp Agent
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              סוכן WhatsApp אישי על Vercel · Gemini · Supabase
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              status.ok
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                status.ok ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {status.ok ? "מוכן לפעולה" : "נדרשת הגדרת משתנים"}
          </span>
        </div>

        <section className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="text-xs font-medium text-slate-400">Webhook Endpoint</div>
          <code
            dir="ltr"
            className="mt-1 block break-all text-left font-mono text-sm text-emerald-300"
          >
            /api/webhook
          </code>
          <div className="mt-3 text-xs font-medium text-slate-400">מודל AI פעיל</div>
          <code
            dir="ltr"
            className="mt-1 block text-left font-mono text-sm text-slate-200"
          >
            {status.model}
          </code>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold text-slate-200">
            סטטוס משתני סביבה (Vercel Environment Variables)
          </h2>
          <ul className="mt-3 space-y-2">
            {Object.entries(status.configured).map(([key, isSet]) => (
              <li
                key={key}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/40 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-200">
                    {ENV_LABELS[key] ?? key}
                  </div>
                  <div dir="ltr" className="text-right font-mono text-[11px] text-slate-500">
                    {key}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 font-medium ${
                    isSet
                      ? "bg-emerald-500/15 text-emerald-300"
                      : key === "WHATSAPP_APP_SECRET"
                        ? "bg-slate-800 text-slate-400"
                        : "bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {isSet ? "מוגדר" : key === "WHATSAPP_APP_SECRET" ? "אופציונלי" : "חסר"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-300">
          <h2 className="font-semibold text-slate-200">פקודות מהטלפון ב-WhatsApp</h2>
          <ul className="mt-2 space-y-1 text-slate-400">
            <li>
              <code className="text-slate-200">/ping</code> – בדיקה שהסוכן פעיל
            </li>
            <li>
              <code className="text-slate-200">/reset</code> או{" "}
              <code className="text-slate-200">/איפוס</code> – ניקוי היסטוריית השיחה
            </li>
            <li>
              <code className="text-slate-200">/help</code> או{" "}
              <code className="text-slate-200">/עזרה</code> – הצגת עזרה
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
