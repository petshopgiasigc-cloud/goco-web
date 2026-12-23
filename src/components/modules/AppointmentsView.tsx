"use client";

import { useState } from "react";
import {
  Calendar,
  Edit3,
  MapPin,
  Plus,
  Scissors,
  Stethoscope,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Appointment, StaffMember } from "@/types/database";
import { TIME_SLOTS } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface AppointmentsViewProps {
  staff: StaffMember[];
  appointments: Appointment[];
  canEdit: boolean;
  canDelete: boolean;
  onAddAppointment: (item: Appointment) => void;
  onUpdateAppointment: (item: Appointment) => void;
  onUpdateStatus: (id: string, status: Appointment["status"]) => void;
  onDeleteAppointment: (id: string) => void;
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
  appointments,
  canEdit,
  canDelete,
  onAddAppointment,
  onUpdateAppointment,
  onUpdateStatus,
  onDeleteAppointment,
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
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [mapLink, setMapLink] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");

  const [filterDate, setFilterDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const dayAppointments = appointments.filter(
    (a) => !filterDate || !a.appointmentDate || a.appointmentDate === filterDate
  );

  const filteredAppointments = dayAppointments.filter((a) => {
    if (filterCategory !== "all" && a.category !== filterCategory) return false;
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    return true;
  });

  const spaPetsCount = dayAppointments
    .filter((a) => a.category === "spa")
    .reduce((s, a) => s + (a.petCount || 1), 0);
  const surgeryPetsCount = dayAppointments
    .filter((a) => a.category === "surgery")
    .reduce((s, a) => s + (a.petCount || 1), 0);

  const openQuickSlot = (slot: string) => {
    setEditingAppt(null);
    setCustomerName("");
    setPhone("");
    setPetName("");
    setPetSpecies("dog");
    setPetCount("1");
    setServiceName("Combo Cắt tỉa Spa");
    setCategory("spa");
    setSelectedSlot(slot);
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
    setSelectedSlot(appt.timeSlot);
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
      appointmentDate: editingAppt ? editingAppt.appointmentDate : filterDate,
      timeSlot: selectedSlot,
      staffId: "",
      customerName: customerName.trim(),
      phone: phone.trim(),
      petName: petName.trim() || "Chưa rõ tên",
      petSpecies,
      petCount: Math.max(1, Number(petCount) || 1),
      serviceName: serviceName.trim() || "Dịch vụ Gocopet",
      category,
      status: editingAppt ? editingAppt.status : "scheduled",
      notes: notes.trim() || undefined,
      mapLink: mapLink.trim() || undefined,
      pickupAddress: pickupAddress.trim() || undefined,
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
          </div>
        </div>
        <button
          onClick={() => openQuickSlot(TIME_SLOTS[0])}
          className="btn-press inline-flex items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Đặt lịch mới
        </button>
      </div>

      {/* Bộ lọc gọn gàng */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end dark:border-slate-800 dark:bg-slate-900">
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
        <button
          onClick={() => {
            setFilterDate(new Date().toISOString().slice(0, 10));
            setFilterCategory("all");
            setFilterStatus("all");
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

                        <p className="mt-1 font-semibold opacity-95">
                          {appt.serviceName}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {appt.customerName}
                          {appt.phone ? ` • ${appt.phone}` : ""}
                        </p>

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

                          {(appt.mapLink || appt.pickupAddress) && (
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Khung giờ hẹn
              </label>
              <select
                value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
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
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="spa">Spa / Cắt tỉa</option>
                <option value="surgery">Đặt lịch mổ</option>
                <option value="clinic">Khám bệnh</option>
                <option value="vaccine">Tiêm phòng / Tẩy giun</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên dịch vụ
            </label>
            <input
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="VD: Tắm cắt 2 bé Poodle"
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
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

          <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/20">
            <label className="flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300">
              <MapPin className="h-3.5 w-3.5" />
              Đưa đón (Ghim Google Maps)
            </label>
            <input
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="Địa chỉ nhà khách"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              value={mapLink}
              onChange={(e) => setMapLink(e.target.value)}
              placeholder="Link Google Maps (https://maps.app.goo.gl/...)"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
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
