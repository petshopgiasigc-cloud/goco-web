"use client";

import { useState } from "react";
import { BellRing, Check, Copy, Filter, Sparkles } from "lucide-react";
import { ReminderItem } from "@/types/database";

interface RemindersViewProps {
  reminders: ReminderItem[];
  onUpdateStatus: (id: string, status: ReminderItem["status"]) => void;
}

export default function RemindersView({
  reminders,
  onUpdateStatus,
}: RemindersViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const filteredReminders = reminders.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) return false;
    if (fromDate && item.dueDateIso && item.dueDateIso < fromDate) return false;
    if (toDate && item.dueDateIso && item.dueDateIso > toDate) return false;
    return true;
  });

  const buildZaloMessage = (item: ReminderItem) =>
    `Chào anh/chị ${item.customerName} ạ 🐾 Gocopet xin nhắc nhẹ bé ${item.petName} sắp ${item.reason.toLowerCase()} (dự kiến ${item.dueDate}). Gocopet gửi tặng riêng mã ${item.promoCode} giảm ${item.discountPercent}% khi đặt lịch trong tuần này ạ. Anh/chị nhắn khung giờ tiện ghé để shop giữ chỗ cho bé nhé!`;

  const handleCopy = async (item: ReminderItem) => {
    const text = buildZaloMessage(item);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback
    }
    setCopiedId(item.id);
    if (item.status === "due") {
      onUpdateStatus(item.id, "sent");
    }
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Nhắc hẹn tự động & Gửi mã kéo khách cũ
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tự động lọc khách đến kỳ tiêm phòng, tẩy giun hoặc Spa. Bấm 1 chạm
            để copy mẫu tin nhắn Zalo/FB kèm mã giảm giá.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <BellRing className="h-4 w-4" />
          {reminders.filter((r) => r.status === "due").length} khách cần nhắn
          hôm nay
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Trạng thái nhắc hẹn
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="due">Đến kỳ (Chưa nhắn)</option>
            <option value="sent">Đã gửi mã Zalo</option>
            <option value="booked">Đã đặt lịch quay lại</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Ngày đến hạn (Từ ngày)
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Ngày đến hạn (Đến ngày)
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filteredReminders.map((item) => {
          const isCopied = copiedId === item.id;
          return (
            <div
              key={item.id}
              className="card-interactive rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {item.customerName} — Bé {item.petName}
                    </h3>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {item.phone}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.status === "due"
                          ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                          : item.status === "sent"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      {item.status === "due"
                        ? "Đến kỳ"
                        : item.status === "sent"
                        ? "Đã gửi mã"
                        : "Đã đặt lịch quay lại"}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {item.reason} • Dự kiến: <strong>{item.dueDate}</strong>
                  </p>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Mã ưu đãi: {item.promoCode} (-{item.discountPercent}%)
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleCopy(item)}
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-4 w-4" />
                        Đã copy tin nhắn Zalo!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy tin nhắn & Đánh dấu đã gửi
                      </>
                    )}
                  </button>
                  {item.status !== "booked" && (
                    <button
                      onClick={() => onUpdateStatus(item.id, "booked")}
                      className="btn-press rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      Khách đã đặt lịch ✓
                    </button>
                  )}
                </div>
              </div>

              {/* Preview nội dung tin nhắn */}
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Mẫu tin nhắn Zalo/FB:{" "}
                </span>
                {buildZaloMessage(item)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
