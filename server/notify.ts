/**
 * Telegram notification helper.
 * Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in your environment
 * to enable admin alerts for manual payments, contact submissions, etc.
 */

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

export async function sendTelegramAlert(message: string): Promise<void> {
  if (!BOT_TOKEN || !CHAT_ID) {
    console.log(`[Notify] Telegram not configured. Message: ${message}`);
    return;
  }
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: message,
        parse_mode: "HTML",
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`[Notify] Telegram API error: ${res.status} ${body}`);
    }
  } catch (err) {
    console.error("[Notify] Failed to send Telegram alert:", err);
  }
}
