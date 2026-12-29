import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      botToken?: string;
      chatId?: string;
      message?: string;
    };

    const botToken = (body.botToken || process.env.TELEGRAM_BOT_TOKEN || "").trim();
    const chatId = (body.chatId || process.env.TELEGRAM_CHAT_ID || "").trim();
    const message = (body.message || "").trim();

    if (!botToken || !chatId || !message) {
      return NextResponse.json(
        { ok: false, error: "Thiếu Bot Token, Chat ID hoặc nội dung tin nhắn." },
        { status: 400 }
      );
    }

    const tgRes = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    );

    const data = await tgRes.json().catch(() => ({}));
    if (!tgRes.ok || !data?.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: data?.description || "Telegram từ chối gửi tin nhắn. Kiểm tra lại Bot Token & Chat ID.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Lỗi máy chủ Telegram" },
      { status: 500 }
    );
  }
}
