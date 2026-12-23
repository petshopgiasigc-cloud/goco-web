"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BellRing,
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
  const todayIso = new Date().toISOString().slice(0, 10);
  const monthStartIso = `${todayIso.slice(0, 7)}-01`;

  const [fromDate, setFromDate] = useState(todayIso);
  const [toDate, setToDate] = useState(todayIso);

  const inRange = (iso?: string) => {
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
  const spaCount = rangeAppointments
    .filter((a) => a.category === "spa")
    .reduce((s, a) => s + (a.petCount || 1), 0);

  const examCount =
    medicalRecords.filter((m) => inRange(m.visitDateIso)).length +
    rangeInvoices.filter((i) => i.serviceTag === "medical").length;

  const manualIncome = cashflowEntries
    .filter((c) => c.entryType === "income" && inRange(c.entryDateIso))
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
      label: "Dịch vụ Spa",
      display: `${spaCount} bé`,
      sub: "Lịch hẹn Spa trong kỳ",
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
      {/* Thanh lọc thời gian & thao tác nhanh */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Thống kê từ ngày
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Đến ngày
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              onClick={() => {
                setFromDate(todayIso);
                setToDate(todayIso);
              }}
              className={`h-10 rounded-xl border px-3 text-xs font-bold transition ${
                fromDate === todayIso && toDate === todayIso
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Hôm nay
            </button>
            <button
              onClick={() => {
                setFromDate(monthStartIso);
                setToDate(todayIso);
              }}
              className={`h-10 rounded-xl border px-3 text-xs font-bold transition ${
                fromDate === monthStartIso && toDate === todayIso
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Tháng này
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate("pos")}
              className="btn-press flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 sm:flex-none"
            >
              + Bán hàng POS
            </button>
            <button
              onClick={() => onNavigate("appointments")}
              className="btn-press flex-1 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 sm:flex-none dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
            >
              + Đặt lịch mới
            </button>
          </div>
        </div>
      </div>

      {/* 5 KPI cards thực tế */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {kpis.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05, duration: 0.25 }}
              onClick={() => onNavigate(item.target)}
              className="card-interactive cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {item.label}
                </span>
                <span className={`rounded-xl p-2 ${item.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 truncate text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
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
