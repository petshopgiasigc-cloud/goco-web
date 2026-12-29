import { ShopSettings, TelegramEventConfig } from "@/types/database";
import { formatVnd } from "@/data/mockData";

function escHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function fmtMoney(n: number): string {
  return formatVnd(n);
}

export async function postTelegramMessage(
  settings: ShopSettings,
  message: string,
  eventType?: keyof TelegramEventConfig,
  force = false
): Promise<{ ok: boolean; error?: string }> {
  if (!force) {
    if (!settings.telegramEnabled) return { ok: false, error: "disabled" };
    if (eventType && settings.telegramEvents && !settings.telegramEvents[eventType]) {
      return { ok: false, error: "event_disabled" };
    }
  }
  const botToken = settings.telegramBotToken?.trim();
  const chatId = settings.telegramChatId?.trim();
  if (!botToken || !chatId) {
    return { ok: false, error: "Chưa cấu hình Bot Token hoặc Chat ID" };
  }
  try {
    const res = await fetch("/api/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ botToken, chatId, message }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: Boolean(res.ok && data?.ok), error: data?.error };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Lỗi kết nối mạng",
    };
  }
}

export function formatInvoiceTelegramMessage(params: {
  invoiceCode: string;
  docType: "invoice" | "order";
  serviceTag: string;
  customerName: string;
  items: { itemName: string; qty: number; unitPrice: number }[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: "cash" | "transfer" | "card";
  isDebt: boolean;
  notes?: string;
  staffName?: string;
}): string {
  const titleMap: Record<string, string> = {
    order_surgery: "🩺 ĐẶT LỊCH MỔ MỚI",
    order_delivery: "📦 ĐƠN ĐẶT HÀNG MỚI",
    invoice_medical: "🏥 HÓA ĐƠN KHÁM BỆNH",
    invoice_retail: "🧾 HÓA ĐƠN BÁN HÀNG",
  };
  const key = `${params.docType}_${params.serviceTag}`;
  const title = titleMap[key] || (params.docType === "order" ? "📦 ĐƠN ĐẶT HÀNG" : "🧾 HÓA ĐƠN MỚI");
  const pmLabel =
    params.paymentMethod === "cash"
      ? "Tiền mặt"
      : params.paymentMethod === "transfer"
      ? "Chuyển khoản"
      : "Thẻ";

  const linesText = params.items
    .slice(0, 15)
    .map(
      (i) =>
        `  • ${escHtml(i.itemName)} x${i.qty} = <b>${fmtMoney(i.unitPrice * i.qty)}</b>`
    )
    .join("\n");
  const more = params.items.length > 15 ? `\n  <i>...và ${params.items.length - 15} món khác</i>` : "";

  const parts = [
    `<b>${title} — ${escHtml(params.invoiceCode)}</b>`,
    `👤 Khách: <b>${escHtml(params.customerName)}</b>`,
    params.staffName ? `👨‍⚕️ NV lập: ${escHtml(params.staffName)}` : "",
    `\n<b>Chi tiết (${params.items.length} món):</b>\n${linesText}${more}`,
    "",
    params.discountAmount > 0
      ? `🏷️ Tạm tính: ${fmtMoney(params.subtotal)} | Giảm: -${fmtMoney(params.discountAmount)}`
      : "",
    `💰 <b>TỔNG CỘNG: ${fmtMoney(params.totalAmount)}</b>`,
    `💳 Thanh toán: ${pmLabel}${params.isDebt ? " ⚠️ <b>(GHI CÔNG NỢ)</b>" : ""}`,
    params.notes ? `📝 Ghi chú: ${escHtml(params.notes)}` : "",
  ];
  return parts.filter((p) => p !== "").join("\n");
}

export function formatCashflowTelegramMessage(params: {
  entryType: "income" | "expense";
  category: string;
  amount: number;
  description: string;
  entryDate: string;
  staffName?: string;
}): string {
  const icon = params.entryType === "income" ? "💵 PHIẾU THU MỚI" : "💸 PHIẾU CHI MỚI";
  return [
    `<b>${icon}</b>`,
    `📂 Hạng mục: <b>${escHtml(params.category)}</b>`,
    `💰 Số tiền: <b>${params.entryType === "income" ? "+" : "-"}${fmtMoney(params.amount)}</b>`,
    `📅 Ngày: ${escHtml(params.entryDate)}`,
    params.description ? `📝 Nội dung: ${escHtml(params.description)}` : "",
    params.staffName ? `👤 Thực hiện: ${escHtml(params.staffName)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatAppointmentTelegramMessage(params: {
  action: "created" | "status";
  customerName: string;
  phone: string;
  petName: string;
  petCount: number;
  serviceName: string;
  date: string;
  timeSlot: string;
  statusLabel: string;
  notes?: string;
}): string {
  const header =
    params.action === "created"
      ? "📅 <b>LỊCH HẸN MỚI</b>"
      : "🔄 <b>CẬP NHẬT TRẠNG THÁI LỊCH HẸN</b>";
  return [
    header,
    `👤 Khách: <b>${escHtml(params.customerName)}</b> (${escHtml(params.phone)})`,
    `🐾 Bé: <b>${escHtml(params.petName)}</b> (${params.petCount} bé)`,
    `✂️ Dịch vụ: ${escHtml(params.serviceName)}`,
    `🕒 Thời gian: <b>${escHtml(params.timeSlot)} • ${escHtml(params.date)}</b>`,
    `📌 Trạng thái: <b>${escHtml(params.statusLabel)}</b>`,
    params.notes ? `📝 Ghi chú: ${escHtml(params.notes)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatLowStockTelegramMessage(
  items: { name: string; sku: string; remaining: number; unit: string }[]
): string {
  const lines = items
    .map(
      (p) =>
        `  • <b>${escHtml(p.name)}</b> (${escHtml(p.sku)}): còn <b>${p.remaining} ${escHtml(p.unit)}</b>`
    )
    .join("\n");
  return `⚠️ <b>CẢNH BÁO TỒN KHO THẤP</b>\n${lines}`;
}
