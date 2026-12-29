"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  Receipt,
  Scissors,
  Stethoscope,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Appointment,
  CashflowEntry,
  InvoiceRecord,
  MedicalRecord,
  Product,
  ReminderItem,
} from "@/types/database";
import { formatVnd } from "@/data/mockData";

interface DashboardViewProps {
  appointments: Appointment[];
  invoices: InvoiceRecord[];
  medicalRecords: MedicalRecord[];
  cashflowEntries: CashflowEntry[];
  products: Product[];
  reminders: ReminderItem[];
  onNavigate: (tab: string) => void;
}

export default function DashboardView({
  appointments,
  invoices,
  medicalRecords,
  cashflowEntries,
  products,
  reminders,
  onNavigate,
}: DashboardViewProps) {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const monthStartIso = `${todayIso.slice(0, 7)}-01`;

  // Tính thứ 2 đầu tuần
  const dayOfWeek = now.getDay(); // 0 = CN, 1 = T2...
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMonday);
  const weekStartIso = monday.toISOString().slice(0, 10);

  const [preset, setPreset] = useState<"today" | "week" | "month" | "all" | "custom">("today");
  const [fromDate, setFromDate] = useState(todayIso);
  const [toDate, setToDate] = useState(todayIso);

  const applyPreset = (p: "today" | "week" | "month" | "all") => {
    setPreset(p);
    if (p === "today") {
      setFromDate(todayIso);
      setToDate(todayIso);
    } else if (p === "week") {
      setFromDate(weekStartIso);
      setToDate(todayIso);
    } else if (p === "month") {
      setFromDate(monthStartIso);
      setToDate(todayIso);
    } else {
      setFromDate("");
      setToDate("");
    }
  };

  const inRange = (iso?: string) => {
    if (preset === "all") return true;
    if (!iso) return false;
    if (fromDate && iso < fromDate) return false;
    if (toDate && iso > toDate) return false;
    return true;
  };

  const rangeInvoices = invoices.filter(
    (i) => i.docType === "invoice" && inRange(i.createdDateIso)
  );
  const revenue = rangeInvoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.totalAmount, 0);

  const invoiceCount = rangeInvoices.length;

  const rangeAppointments = appointments.filter((a) =>
    inRange(a.appointmentDate)
  );
  const appointmentCount = rangeAppointments.length;
  const spaCount = rangeAppointments
    .filter((a) => a.category === "spa")
    .reduce((s, a) => s + (a.petCount || 1), 0);

  const examCount =
    medicalRecords.filter((m) => inRange(m.visitDateIso)).length +
    rangeInvoices.filter((i) => i.serviceTag === "medical").length;

  const manualIncome = cashflowEntries
    .filter(
      (c) =>
        c.entryType === "income" && !c.invoiceId && inRange(c.entryDateIso)
    )
    .reduce((s, c) => s + c.amount, 0);

  const totalExpense = cashflowEntries
    .filter((c) => c.entryType === "expense" && inRange(c.entryDateIso))
    .reduce((s, c) => s + c.amount, 0);

  const profit = revenue + manualIncome - totalExpense;

  const lowStockProducts = products.filter(
    (p) => p.stockQty <= p.lowStockThreshold
  );
  const dueReminders = reminders.filter((r) => r.status === "due");

  const kpis = [
    {
      label: "Doanh thu",
      display: formatVnd(revenue),
      sub: `${invoiceCount} hóa đơn đã lập`,
      icon: Wallet,
      iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400",
      target: "invoices",
    },
    {
      label: "Lợi nhuận",
      display: formatVnd(profit),
      sub: `Chi phí: ${formatVnd(totalExpense)}`,
      icon: TrendingUp,
      iconBg:
        profit >= 0
          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
          : "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400",
      target: "cashbook",
    },
    {
      label: "Số hóa đơn",
      display: String(invoiceCount),
      sub: "Hóa đơn bán hàng & dịch vụ",
      icon: Receipt,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400",
      target: "invoices",
    },
    {
      label: "Số lượng Đặt lịch",
      display: `${appointmentCount} lịch`,
      sub: "Lịch hẹn đã đặt trong kỳ",
      icon: CalendarClock,
      iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400",
      target: "appointments",
    },
    {
      label: "Dịch vụ Spa",
      display: `${spaCount} bé`,
      sub: "Tổng bé làm Spa trong kỳ",
      icon: Scissors,
      iconBg: "bg-pink-50 text-pink-600 dark:bg-pink-950/70 dark:text-pink-400",
      target: "appointments",
    },
    {
      label: "Lượt Khám bệnh",
      display: `${examCount} ca`,
      sub: "Hồ sơ khám & đơn khám",
      icon: Stethoscope,
      iconBg:
        "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400",
      target: "customers",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Bộ lọc thời gian chuẩn đẹp không vỡ trên cả Mobile & Desktop */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Hàng 1: 4 nút chọn nhanh thời gian */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { id: "today", label: "Hôm nay" },
            { id: "week", label: "Tuần này" },
            { id: "month", label: "Tháng này" },
            { id: "all", label: "Toàn thời gian" },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() =>
                applyPreset(p.id as "today" | "week" | "month" | "all")
              }
              className={`btn-press h-10 whitespace-nowrap rounded-xl border text-xs font-bold transition ${
                preset === p.id
                  ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Hàng 2: Chọn khoảng ngày tùy chỉnh + Nút thao tác nhanh */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div className="min-w-0">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Từ ngày
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPreset("custom");
              }}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Đến ngày
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPreset("custom");
              }}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            onClick={() => onNavigate("pos")}
            className="btn-press h-10 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
          >
            + Bán hàng POS
          </button>
          <button
            onClick={() => onNavigate("appointments")}
            className="btn-press h-10 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
          >
            + Đặt lịch mới
          </button>
        </div>
      </div>

      {/* 6 KPI cards cân đối (2x3 trên mobile, 3x2 trên desktop) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {kpis.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.22 }}
              onClick={() => onNavigate(item.target)}
              className="card-interactive cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {item.label}
                </span>
                <span className={`shrink-0 rounded-xl p-2 ${item.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 truncate text-lg font-extrabold text-slate-900 sm:text-2xl dark:text-white">
                {item.display}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {item.sub}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* 2 cột cảnh báo thực tế */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="h-5 w-5 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Khách đến kỳ nhắc hẹn ({dueReminders.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate("reminders")}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Xem tất cả →
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {dueReminders.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                Chưa có lịch nhắc hẹn nào đến kỳ.
              </p>
            ) : (
              dueReminders.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                      {item.customerName} — {item.petName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.reason}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                    {item.dueDate}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Cảnh báo sắp hết hàng ({lowStockProducts.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate("inventory")}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Mở Kho hàng →
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {lowStockProducts.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                Tồn kho đang ổn định.
              </p>
            ) : (
              lowStockProducts.slice(0, 4).map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/70 p-3 dark:border-rose-900/50 dark:bg-rose-950/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {product.sku} • {formatVnd(product.sellPrice)}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-900/70 dark:text-rose-200">
                    Còn {product.stockQty} {product.unit}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
