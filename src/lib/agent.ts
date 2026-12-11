import { handleSlashCommand } from "./commands";
import { getRequiredEnv } from "./env";
import { generateAgentReply } from "./gemini";
import { getConversationHistory, saveMessage } from "./memory";
import {
  type IncomingWhatsAppMessage,
  isAllowedPhone,
  markWhatsAppMessageRead,
  sendWhatsAppText,
} from "./whatsapp";

export async function processIncomingMessage(
  message: IncomingWhatsAppMessage
): Promise<void> {
  const allowedPhones = getRequiredEnv("ALLOWED_PHONE_NUMBER");

  if (!isAllowedPhone(message.from, allowedPhones)) {
    // Silently ignore messages from unauthorized numbers
    return;
  }

  if (message.type === "reaction" || message.type === "system" || message.type === "unsupported") {
    return;
  }

  // Mark message as read right away (best effort)
  await markWhatsAppMessageRead(message.id);

  if (message.type !== "text" || !message.text) {
    await sendWhatsAppText(
      message.from,
      "כרגע אני תומך בהודעות טקסט בלבד. שלח לי הודעת טקסט ואשמח לעזור!"
    );
    return;
  }

  // Handle slash commands before saving to conversation history
  const commandReply = await handleSlashCommand(message.from, message.text);
  if (commandReply !== null) {
    await sendWhatsAppText(message.from, commandReply);
    return;
  }

  // Atomically store the user message; if Meta retried this webhook, skip duplicate processing
  const inserted = await saveMessage({
    chatId: message.from,
    role: "user",
    content: message.text,
    waMessageId: message.id,
  });

  if (!inserted) {
    return;
  }

  try {
    const history = await getConversationHistory(message.from);
    const reply = await generateAgentReply(history);

    await saveMessage({
      chatId: message.from,
      role: "model",
      content: reply,
    });

    await sendWhatsAppText(message.from, reply);
  } catch (error) {
    console.error("Failed to generate or send agent reply:", error);
    await sendWhatsAppText(
      message.from,
      "אופס, הייתה תקלה זמנית בטיפול בהודעה. נסה לשלוח שוב בעוד רגע."
    );
  }
}
