"use client";

import {
  AlertTriangle,
  BellRing,
  CalendarCheck,
  Home,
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

  return (
    <div className="space-y-6">
      {/* Banner Gocopet */}
      <div className="rounded-2xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              Phòng khám Thú y & Petshop nội bộ
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Chào mừng đến với Gocopet Workspace
            </h2>
            <p className="mt-1 text-sm text-sky-100">
              Theo dõi lịch hẹn bác sĩ/groomer, hồ sơ thú cưng, lưu chuồng, bán
              hàng và nhắc hẹn khách cũ tập trung tại một nơi.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate("appointments")}
              className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-sky-50"
            >
              + Đặt lịch mới
            </button>
            <button
              onClick={() => onNavigate("pos")}
              className="rounded-xl bg-blue-500/40 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 transition hover:bg-blue-500/60"
            >
              Mở POS bán hàng
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          onClick={() => onNavigate("appointments")}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Lịch hẹn hôm nay
            </span>
            <span className="rounded-xl bg-blue-50 p-2 text-blue-600">
              <CalendarCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {appointments.length}
          </p>
          <p className="mt-1 text-xs text-emerald-600">
            +4 lịch mới đặt qua Zalo/FB
          </p>
        </div>

        <div
          onClick={() => onNavigate("reports")}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Tỉ lệ khách quay lại
            </span>
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">72%</p>
          <p className="mt-1 text-xs text-emerald-600">
            Tăng +15% nhờ tự động nhắc hẹn
          </p>
        </div>

        <div
          onClick={() => onNavigate("boarding")}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Lưu chuồng Pet Hotel
            </span>
            <span className="rounded-xl bg-violet-50 p-2 text-violet-600">
              <Home className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {occupiedRooms}/{rooms.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {rooms.length - occupiedRooms} chuồng sẵn sàng / đang vệ sinh
          </p>
        </div>

        <div
          onClick={() => onNavigate("reports")}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Doanh thu ước tính hôm nay
            </span>
            <span className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">8,6tr</p>
          <p className="mt-1 text-xs text-slate-500">
            Khám + Spa + Petshop + Lưu chuồng
          </p>
        </div>
      </div>

      {/* 2 cột hành động nhanh */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Khách đến kỳ nhắc hẹn */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="h-5 w-5 text-amber-500" />
              <h3 className="font-semibold text-slate-900">
                Khách đến kỳ nhắc hẹn ({dueReminders.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate("reminders")}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              Xem & gửi mã →
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {reminders.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {item.customerName} — Bé {item.petName}
                  </p>
                  <p className="text-xs text-slate-500">{item.reason}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    item.status === "due"
                      ? "bg-amber-100 text-amber-700"
                      : item.status === "sent"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {item.status === "due"
                    ? "Đến kỳ"
                    : item.status === "sent"
                    ? "Đã gửi mã"
                    : "Đã đặt lịch"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Cảnh báo tồn kho Petshop */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-500" />
              <h3 className="font-semibold text-slate-900">
                Cảnh báo sắp hết hàng ({lowStockProducts.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate("pos")}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              Quản lý kho →
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-slate-500">
                Tồn kho tất cả sản phẩm đều đang ở mức an toàn.
              </p>
            ) : (
              lowStockProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/60 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      SKU: {product.sku} • Giá bán: {formatVnd(product.sellPrice)}
                    </p>
                  </div>
                  <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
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
