"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  BellRing,
  CalendarCheck,
  Home,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Appointment,
  BoardingRoom,
  Product,
  ReminderItem,
} from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { AnimatedNumber } from "@/components/ui/MotionPrimitives";

interface DashboardViewProps {
  appointments: Appointment[];
  rooms: BoardingRoom[];
  products: Product[];
  reminders: ReminderItem[];
  onNavigate: (tab: string) => void;
}

export default function DashboardView({
  appointments,
  rooms,
  products,
  reminders,
  onNavigate,
}: DashboardViewProps) {
  const occupiedRooms = rooms.filter((r) => r.status === "occupied").length;
  const lowStockProducts = products.filter(
    (p) => p.stockQty <= p.lowStockThreshold
  );
  const dueReminders = reminders.filter((r) => r.status === "due");

  const kpis = [
    {
      label: "Lịch hẹn hôm nay",
      value: appointments.length,
      suffix: "",
      decimals: 0,
      sub: "Đặt qua Zalo / FB / Trực tiếp",
      icon: CalendarCheck,
      iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400",
      target: "appointments",
    },
    {
      label: "Tỉ lệ khách quay lại",
      value: 72,
      suffix: "%",
      decimals: 0,
      sub: "+15% nhờ tự động nhắc hẹn",
      icon: TrendingUp,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400",
      target: "reports",
    },
    {
      label: "Lưu chuồng Pet Hotel",
      value: occupiedRooms,
      suffix: `/${rooms.length}`,
      decimals: 0,
      sub: `${rooms.length - occupiedRooms} chuồng sẵn sàng / vệ sinh`,
      icon: Home,
      iconBg:
        "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400",
      target: "boarding",
    },
    {
      label: "Doanh thu ước tính hôm nay",
      value: 8.6,
      suffix: "tr",
      decimals: 1,
      sub: "Khám + Spa + Petshop + Chuồng",
      icon: Wallet,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400",
      target: "reports",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner Gocopet */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 p-5 text-white shadow-lg shadow-blue-600/20 sm:p-6"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-36 w-36 rounded-full bg-sky-300/15 blur-2xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              Phòng khám Thú y & Petshop nội bộ
            </span>
            <h2 className="mt-2.5 text-xl font-bold tracking-tight sm:text-2xl">
              Chào mừng đến với Gocopet Workspace
            </h2>
            <p className="mt-1 text-xs text-sky-100 sm:text-sm">
              Quản lý lịch hẹn, bệnh án thú cưng, lưu chuồng, POS bán hàng và
              nhắc hẹn khách cũ đồng bộ Realtime.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate("appointments")}
              className="btn-press rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm hover:bg-sky-50"
            >
              + Đặt lịch mới
            </button>
            <button
              onClick={() => onNavigate("pos")}
              className="btn-press rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm hover:bg-white/25"
            >
              Mở POS bán hàng
            </button>
          </div>
        </div>
      </motion.div>

      {/* 4 KPI cards với hiệu ứng Stagger + AnimatedNumber */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06, duration: 0.28 }}
              onClick={() => onNavigate(item.target)}
              className="card-interactive cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                  {item.label}
                </span>
                <span className={`rounded-xl p-2 ${item.iconBg}`}>
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                <AnimatedNumber
                  value={item.value}
                  suffix={item.suffix}
                  decimals={item.decimals}
                />
              </p>
              <p className="mt-1 line-clamp-1 text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                {item.sub}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* 2 cột hành động nhanh */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Khách đến kỳ nhắc hẹn */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="h-5 w-5 text-amber-500" />
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Khách đến kỳ nhắc hẹn ({dueReminders.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate("reminders")}
              className="text-xs font-semibold text-blue-600 hover:underline sm:text-sm dark:text-blue-400"
            >
              Xem & gửi mã →
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {reminders.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {item.customerName} — Bé {item.petName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {item.reason}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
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
                    ? "Đã gửi"
                    : "Đã đặt"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Cảnh báo tồn kho Petshop */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-500" />
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Cảnh báo sắp hết hàng ({lowStockProducts.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate("inventory")}
              className="text-xs font-semibold text-blue-600 hover:underline sm:text-sm dark:text-blue-400"
            >
              Mở Kho & Nhập hàng →
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Tồn kho tất cả sản phẩm đều đang ở mức an toàn.
              </p>
            ) : (
              lowStockProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/70 p-3 dark:border-rose-900/50 dark:bg-rose-950/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      SKU: {product.sku} • {formatVnd(product.sellPrice)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-900/70 dark:text-rose-200">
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
