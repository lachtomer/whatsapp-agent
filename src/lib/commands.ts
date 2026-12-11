import { clearConversationHistory } from "./memory";

export async function handleSlashCommand(
  chatId: string,
  text: string
): Promise<string | null> {
  const normalized = text.trim().toLowerCase();

  if (normalized === "/reset" || normalized === "/clear" || normalized === "/איפוס") {
    await clearConversationHistory(chatId);
    return "היסטוריית השיחה נוקתה. מתחילים דף חדש!";
  }

  if (normalized === "/ping") {
    return "Pong! הסוכן פעיל ומוכן.";
  }

  if (normalized === "/help" || normalized === "/עזרה") {
    return [
      "פקודות זמינות:",
      "• /reset או /איפוס – ניקוי היסטוריית השיחה",
      "• /ping – בדיקה שהסוכן פעיל",
      "• /help או /עזרה – הצגת רשימת הפקודות",
      "",
      "בכל הודעה אחרת פשוט כתוב לי רגיל בעברית או באנגלית.",
    ].join("\n");
  }

  return null;
}
