"use client";

import { useState } from "react";
import {
  Calendar,
  Car,
  Edit3,
  MapPin,
  Plus,
  Receipt,
  Scissors,
  Stethoscope,
  Store,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Appointment, ServiceItem, StaffMember } from "@/types/database";
import { TIME_SLOTS } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface AppointmentsViewProps {
  staff: StaffMember[];
  services: ServiceItem[];
  appointments: Appointment[];
  canEdit: boolean;
  canDelete: boolean;
  onAddAppointment: (item: Appointment) => void;
  onUpdateAppointment: (item: Appointment) => void;
  onUpdateStatus: (id: string, status: Appointment["status"]) => void;
  onDeleteAppointment: (id: string) => void;
  onCreateInvoiceFromAppointment: (appt: Appointment) => void;
}

const STATUS_META: Record<
  Appointment["status"],
  { label: string; badge: string }
> = {
  scheduled: {
    label: "Đã hẹn",
    badge: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100",
  },
  picked_up: {
    label: "Đã đón",
    badge: "bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  },
  checked_in: {
    label: "Đang làm",
    badge: "bg-blue-200 text-blue-900 dark:bg-blue-900 dark:text-blue-100",
  },
  completed: {
    label: "Hoàn thành",
    badge:
      "bg-emerald-200 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100",
  },
};

export default function AppointmentsView({
  services,
  appointments,
  canEdit,
  canDelete,
  onAddAppointment,
  onUpdateAppointment,
  onUpdateStatus,
  onDeleteAppointment,
  onCreateInvoiceFromAppointment,
}: AppointmentsViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [petName, setPetName] = useState("");
  const [petSpecies, setPetSpecies] = useState<"dog" | "cat">("dog");
  const [petCount, setPetCount] = useState("1");
  const [serviceName, setServiceName] = useState("Combo Cắt tỉa Spa");
  const [category, setCategory] = useState<
    "clinic" | "vaccine" | "spa" | "surgery"
  >("spa");
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [selectedSlot, setSelectedSlot] = useState("08:00");
  const [isPickup, setIsPickup] = useState(false);
  const [notes, setNotes] = useState("");
  const [mapLink, setMapLink] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");

  const [filterDate, setFilterDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPickup, setFilterPickup] = useState<"all" | "pickup" | "walkin">(
    "all"
  );

  const dayAppointments = appointments.filter(
    (a) => !filterDate || !a.appointmentDate || a.appointmentDate === filterDate
  );

  const filteredAppointments = dayAppointments.filter((a) => {
    if (filterCategory !== "all" && a.category !== filterCategory) return false;
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    if (filterPickup === "pickup" && !a.isPickup) return false;
    if (filterPickup === "walkin" && a.isPickup) return false;
    return true;
  });

  const spaPetsCount = dayAppointments
    .filter((a) => a.category === "spa")
    .reduce((s, a) => s + (a.petCount || 1), 0);
  const surgeryPetsCount = dayAppointments
    .filter((a) => a.category === "surgery")
    .reduce((s, a) => s + (a.petCount || 1), 0);
  const pickupCount = dayAppointments.filter((a) => a.isPickup).length;

  const openQuickSlot = (slot: string) => {
    setEditingAppt(null);
    setCustomerName("");
    setPhone("");
    setPetName("");
    setPetSpecies("dog");
    setPetCount("1");
    setServiceName("Combo Cắt tỉa Spa");
    setCategory("spa");
    setSelectedDate(filterDate || new Date().toISOString().slice(0, 10));
    setSelectedSlot(slot);
    setIsPickup(false);
    setNotes("");
    setMapLink("");
    setPickupAddress("");
    setIsModalOpen(true);
  };

  const openEditModal = (appt: Appointment) => {
    setEditingAppt(appt);
    setCustomerName(appt.customerName);
    setPhone(appt.phone);
    setPetName(appt.petName === "Chưa rõ tên" ? "" : appt.petName);
    setPetSpecies(appt.petSpecies === "cat" ? "cat" : "dog");
    setPetCount(String(appt.petCount || 1));
    setServiceName(appt.serviceName);
    setCategory(appt.category);
    setSelectedDate(
      appt.appointmentDate || new Date().toISOString().slice(0, 10)
    );
    setSelectedSlot(appt.timeSlot || "08:00");
    setIsPickup(Boolean(appt.isPickup));
    setNotes(appt.notes ?? "");
    setMapLink(appt.mapLink ?? "");
    setPickupAddress(appt.pickupAddress ?? "");
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;

    const payload: Appointment = {
      id: editingAppt ? editingAppt.id : `ap-${Date.now()}`,
      customerId: editingAppt?.customerId,
      petId: editingAppt?.petId,
      appointmentDate:
        selectedDate ||
        editingAppt?.appointmentDate ||
        filterDate ||
        new Date().toISOString().slice(0, 10),
      timeSlot: selectedSlot || "08:00",
      staffId: "",
      customerName: customerName.trim(),
      phone: phone.trim(),
      petName: petName.trim() || "Chưa rõ tên",
      petSpecies,
      petCount: Math.max(1, Number(petCount) || 1),
      serviceName: serviceName.trim() || "Dịch vụ Gocopet",
      category,
      status: editingAppt ? editingAppt.status : "scheduled",
      isPickup,
      notes: notes.trim() || undefined,
      mapLink: isPickup ? mapLink.trim() || undefined : undefined,
      pickupAddress: isPickup ? pickupAddress.trim() || undefined : undefined,
    };

    if (editingAppt) {
      onUpdateAppointment(payload);
    } else {
      onAddAppointment(payload);
    }

    setEditingAppt(null);
    setCustomerName("");
    setPhone("");
    setPetName("");
    setPetCount("1");
    setIsPickup(false);
    setNotes("");
    setMapLink("");
    setPickupAddress("");
    setIsModalOpen(false);
  };

  const getCardStyle = (cat: Appointment["category"]) => {
    if (cat === "surgery")
      return "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-100";
    if (cat === "vaccine")
      return "border-violet-200 bg-violet-50 text-violet-950 dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-100";
    if (cat === "spa")
      return "border-pink-200 bg-pink-50 text-pink-950 dark:border-pink-800/70 dark:bg-pink-950/50 dark:text-pink-100";
    return "border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100";
  };

  // Bao gồm cả các khung giờ lạ nếu có lịch nằm ngoài TIME_SLOTS
  const allSlots = Array.from(
    new Set([...TIME_SLOTS, ...filteredAppointments.map((a) => a.timeSlot)])
  ).sort();

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Bảng Lịch hẹn chung ({dayAppointments.length} lịch)
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-pink-700 dark:bg-pink-950 dark:text-pink-300">
              <Scissors className="h-3.5 w-3.5" />
              Spa trong ngày: {spaPetsCount} bé
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              <Stethoscope className="h-3.5 w-3.5" />
              Lịch mổ trong ngày: {surgeryPetsCount} bé
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              <Car className="h-3.5 w-3.5" />
              Đưa đón: {pickupCount} đơn
            </span>
          </div>
        </div>
        <button
          onClick={() => openQuickSlot("08:00")}
          className="btn-press inline-flex items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Đặt lịch mới
        </button>
      </div>

      {/* Bộ lọc gọn gàng */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Ngày xem lịch hẹn
          </label>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="min-w-0">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Nhóm dịch vụ
          </label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Tất cả dịch vụ</option>
            <option value="spa">Spa / Cắt tỉa</option>
            <option value="surgery">Đặt lịch mổ</option>
            <option value="clinic">Khám bệnh</option>
            <option value="vaccine">Tiêm phòng / Tẩy giun</option>
          </select>
        </div>
        <div className="min-w-0">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Tiến độ lịch hẹn
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Mọi tiến độ</option>
            <option value="scheduled">Đã hẹn</option>
            <option value="picked_up">Đã đón</option>
            <option value="checked_in">Đang làm</option>
            <option value="completed">Hoàn thành</option>
          </select>
        </div>
        <div className="min-w-0">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Hình thức nhận bé
          </label>
          <select
            value={filterPickup}
            onChange={(e) =>
              setFilterPickup(e.target.value as "all" | "pickup" | "walkin")
            }
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Tất cả (Đưa đón & Mang đến)</option>
            <option value="pickup">🚗 Chỉ đơn Đưa đón</option>
            <option value="walkin">🏠 Khách mang đến</option>
          </select>
        </div>
        <button
          onClick={() => {
            setFilterDate(new Date().toISOString().slice(0, 10));
            setFilterCategory("all");
            setFilterStatus("all");
            setFilterPickup("all");
          }}
          className="h-10 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-600 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
        >
          Hôm nay
        </button>
      </div>

      {/* BẢNG LỊCH HẸN CHUNG DUY NHẤT (Không phân cột theo nhân viên) */}
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {allSlots.map((slot) => {
          const slotAppts = filteredAppointments.filter(
            (a) => a.timeSlot === slot
          );
          return (
            <div
              key={slot}
              className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-start sm:gap-4"
            >
              {/* Cột khung giờ bên trái */}
              <div className="flex shrink-0 items-center justify-between sm:w-24 sm:flex-col sm:items-start sm:gap-1.5">
                <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  <Calendar className="h-3.5 w-3.5 text-blue-500" />
                  {slot}
                </div>
                <button
                  onClick={() => openQuickSlot(slot)}
                  className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-blue-300 px-2.5 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-950/40"
                >
                  <Plus className="h-3 w-3" />
                  Thêm
                </button>
              </div>

              {/* Danh sách lịch hẹn chung trong khung giờ */}
              <div className="min-w-0 flex-1">
                {slotAppts.length === 0 ? (
                  <button
                    onClick={() => openQuickSlot(slot)}
                    className="flex h-11 w-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs font-medium text-slate-400 transition hover:border-blue-400 hover:bg-blue-50/30 hover:text-blue-600 dark:border-slate-800"
                  >
                    Chưa có lịch hẹn — Bấm để đặt lịch khung {slot}
                  </button>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                    {slotAppts.map((appt) => (
                      <div
                        key={appt.id}
                        className={`card-interactive rounded-xl border p-3 text-xs shadow-2xs ${getCardStyle(
                          appt.category
                        )}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold">
                            {appt.petSpecies === "dog" ? "🐶" : "🐱"}{" "}
                            {appt.petName}
                            {appt.petCount > 1 && (
                              <span className="ml-1.5 whitespace-nowrap rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700 dark:bg-slate-900 dark:text-blue-300">
                                x{appt.petCount} bé
                              </span>
                            )}
                          </p>
                          <div className="flex shrink-0 items-center gap-1">
                            {canEdit && (
                              <button
                                onClick={() => openEditModal(appt)}
                                title="Sửa lịch / Đổi tag"
                                className="rounded p-1 opacity-70 hover:bg-white/60 hover:opacity-100"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => onDeleteAppointment(appt.id)}
                                title="Xóa lịch"
                                className="rounded p-1 opacity-70 hover:bg-white/60 hover:opacity-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold opacity-95">
                            {appt.serviceName}
                          </span>
                          {appt.isPickup ? (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                              <Car className="h-3 w-3" />
                              Đưa đón
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                              <Store className="h-2.5 w-2.5" />
                              Khách mang đến
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {appt.customerName}
                          {appt.phone ? ` • ${appt.phone}` : ""}
                        </p>
                        {appt.isPickup && appt.pickupAddress && (
                          <p className="mt-1 truncate text-[11px] font-medium text-amber-900 dark:text-amber-200">
                            📍 {appt.pickupAddress}
                          </p>
                        )}

                        {appt.notes && (
                          <p className="mt-1.5 rounded-lg bg-white/65 px-2 py-1 text-[11px] italic dark:bg-slate-900/40">
                            {appt.notes}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
                          <select
                            value={appt.status}
                            onChange={(e) =>
                              onUpdateStatus(
                                appt.id,
                                e.target.value as Appointment["status"]
                              )
                            }
                            className={`rounded-lg px-2 py-1 text-[11px] font-bold focus:outline-none ${
                              STATUS_META[appt.status].badge
                            }`}
                          >
                            <option value="scheduled">Đã hẹn</option>
                            <option value="picked_up">Đã đón</option>
                            <option value="checked_in">Đang làm</option>
                            <option value="completed">Hoàn thành</option>
                          </select>

                          {appt.isPickup &&
                            (appt.mapLink || appt.pickupAddress) && (
                              <a
                                href={
                                  appt.mapLink ||
                                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                    appt.pickupAddress || ""
                                  )}`
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-bold text-blue-700 shadow-2xs dark:bg-slate-900 dark:text-blue-300"
                              >
                                <MapPin className="h-3 w-3" />
                                Ghim Maps
                              </a>
                            )}

                          {appt.status === "completed" && (
                            <button
                              type="button"
                              onClick={() => onCreateInvoiceFromAppointment(appt)}
                              className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-blue-700"
                            >
                              <Receipt className="h-3 w-3" />
                              Tạo hóa đơn → POS
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Đặt / Sửa lịch hẹn (Tên bé có thể bỏ trống) */}
      <SpringModal
        open={isModalOpen}
        onClose={() => {
          setEditingAppt(null);
          setIsModalOpen(false);
        }}
        title={editingAppt ? "Chỉnh sửa lịch hẹn & Tag" : "Đặt lịch hẹn mới"}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên chủ nuôi *
              </label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số điện thoại
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên bé (có thể bỏ trống)
              </label>
              <input
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="Bỏ trống nếu chưa biết"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Loài
              </label>
              <select
                value={petSpecies}
                onChange={(e) => setPetSpecies(e.target.value as "dog" | "cat")}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="dog">Chó</option>
                <option value="cat">Mèo</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số lượng bé
              </label>
              <input
                type="number"
                min={1}
                value={petCount}
                onChange={(e) => setPetCount(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base font-bold sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ngày hẹn
              </label>
              <input
                type="date"
                required
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giờ hẹn (nhập bất kỳ giờ nào)
              </label>
              <input
                type="time"
                required
                value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base font-bold sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Phân nhóm lịch
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(
                    e.target.value as "clinic" | "vaccine" | "spa" | "surgery"
                  )
                }
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="spa">Spa / Cắt tỉa</option>
                <option value="surgery">Đặt lịch mổ</option>
                <option value="clinic">Khám bệnh</option>
                <option value="vaccine">Tiêm phòng / Tẩy giun</option>
              </select>
            </div>
          </div>

          {/* Chọn nhanh khung giờ phổ biến */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {TIME_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  selectedSlot === slot
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {slot}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên dịch vụ (chọn gợi ý hoặc gõ tự do)
            </label>
            <input
              list="gocopet-appointment-services"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="VD: Tắm cắt 2 bé Poodle, Triệt sản mèo cái..."
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <datalist id="gocopet-appointment-services">
              {services.map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Mô tả chi tiết (kiểu cắt, tình trạng các bé...)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Tag hình thức nhận bé: Mặc định Khách mang đến | Bật Đưa đón */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Hình thức nhận bé
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPickup(false)}
                className={`btn-press flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                  !isPickup
                    ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                Khách mang đến (Mặc định)
              </button>
              <button
                type="button"
                onClick={() => setIsPickup(true)}
                className={`btn-press flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                  isPickup
                    ? "border-amber-500 bg-amber-500 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                <Car className="h-3.5 w-3.5" />
                Đưa đón tận nhà
              </button>
            </div>

            {isPickup && (
              <div className="space-y-2 pt-1">
                <input
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="Địa chỉ nhà khách cần rước..."
                  className="h-10 w-full rounded-lg border border-amber-200 bg-white px-3 text-base sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  value={mapLink}
                  onChange={(e) => setMapLink(e.target.value)}
                  placeholder="Link Google Maps (https://maps.app.goo.gl/...)"
                  className="h-10 w-full rounded-lg border border-amber-200 bg-white px-3 text-base sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <UserCheck className="h-4 w-4" />
            Lưu lịch hẹn
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
