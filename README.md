# WhatsApp Agent (Vercel + Meta Cloud API + Gemini + Supabase)

סוכן WhatsApp אישי, פשוט ומהיר לשימוש יומיומי מהטלפון, בנוי מראש לפריסה ב-**Vercel**.

## ארכיטקטורה ויכולות
- **Framework:** Next.js (App Router) + TypeScript
- **WhatsApp:** Meta WhatsApp Cloud API (Webhooks דרך `/api/webhook`, שימוש ב-`after()` לתגובה מיידית ל-Meta)
- **AI:** Google Gemini (`@google/genai`, ברירת מחדל `gemini-2.5-flash`)
- **זיכרון שיחות:** Supabase (PostgreSQL) עם הגנה מפני כפילויות (`wa_message_id` ייחודי)
- **אבטחה:** Whitelist למספר הטלפון שלך בלבד (`ALLOWED_PHONE_NUMBER`) + אימות חתימת `X-Hub-Signature-256` (`WHATSAPP_APP_SECRET`)

---

## הקמה ופריסה (5 דקות)

### 1. הקמת טבלת הזיכרון ב-Supabase
1. פתח פרויקט ב-[Supabase](https://supabase.com/dashboard).
2. היכנס ל-**SQL Editor**, הדבק את התוכן של `supabase/schema.sql` והרץ אותו.
3. מ-**Project Settings → API**, העתק את:
   - `SUPABASE_URL` (Project URL)
   - `SUPABASE_SERVICE_ROLE_KEY` (מפתח `service_role` – לשימוש בשרת בלבד!)

### 2. פריסה ל-Vercel
1. היכנס ל-[Vercel](https://vercel.com/new) ובחר את המאגר `lachtomer/whatsapp-agent`.
2. הוסף את משתני הסביבה לפי `.env.example`:
   - `WHATSAPP_TOKEN`
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_VERIFY_TOKEN` (בחר מחרוזת אקראית משלך)
   - `WHATSAPP_APP_SECRET` *(מומלץ – מ-Meta App Settings → Basic)*
   - `ALLOWED_PHONE_NUMBER` (מספר הטלפון שלך בפורמט בינלאומי בלי `+`, למשל `972501234567`)
   - `GEMINI_API_KEY` (מ-[Google AI Studio](https://aistudio.google.com/apikey))
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. לחץ **Deploy**.
4. פתח את כתובת האתר ב-Vercel וודא שהסטטוס מציג **"מוכן לפעולה"** (או בדוק ב-`/api/health`).

### 3. חיבור Webhook ב-Meta Developer Console
1. היכנס ל-[Meta for Developers](https://developers.facebook.com/) → האפליקציה שלך → **WhatsApp → Configuration**.
2. לחץ **Edit** תחת Webhook והזן:
   - **Callback URL:** `https://<your-project>.vercel.app/api/webhook`
   - **Verify Token:** אותו ערך שהזנת ב-`WHATSAPP_VERIFY_TOKEN` ב-Vercel.
3. לחץ **Verify and Save**, ולאחר מכן הפעל Subscribe לשדה **`messages`**.

---

## פקודות שימושיות מהטלפון ב-WhatsApp
| פקודה | פעולה |
|---|---|
| `/ping` | בדיקה מהירה שהסוכן פעיל |
| `/reset` / `/clear` / `/איפוס` | ניקוי היסטוריית השיחה מהזיכרון |
| `/help` / `/עזרה` | הצגת רשימת הפקודות |

---

## פיתוח מקומי ובדיקות

```bash
npm install
cp .env.example .env.local
npm run dev
```

בדיקות טיפוסים, יחידה ובנייה:
```bash
npm run typecheck
npm test
npm run build
```
