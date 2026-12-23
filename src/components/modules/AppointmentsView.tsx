"use client";

import { useState } from "react";
import { Calendar, Filter, MapPin, Plus, UserCheck } from "lucide-react";
import { Appointment, StaffMember } from "@/types/database";
import { TIME_SLOTS } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface AppointmentsViewProps {
  staff: StaffMember[];
  appointments: Appointment[];
  onAddAppointment: (item: Appointment) => void;
}

export default function AppointmentsView({
  staff,
  appointments,
  onAddAppointment,
}: AppointmentsViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [petName, setPetName] = useState("");
  const [petSpecies, setPetSpecies] = useState<"dog" | "cat">("dog");
  const [serviceName, setServiceName] = useState("Khám tổng quát");
  const [category, setCategory] = useState<"clinic" | "vaccine" | "spa">(
    "clinic"
  );
  const [selectedStaffId, setSelectedStaffId] = useState(staff[0]?.id ?? "");
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [mapLink, setMapLink] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");

  // Bộ lọc thời gian & thuộc tính
  const [filterDate, setFilterDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const filteredAppointments = appointments.filter((a) => {
    if (filterDate && a.appointmentDate && a.appointmentDate !== filterDate)
      return false;
    if (filterCategory !== "all" && a.category !== filterCategory) return false;
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    return true;
  });

  const openQuickSlot = (staffId: string, slot: string) => {
    setSelectedStaffId(staffId);
    setSelectedSlot(slot);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !petName.trim()) return;

    onAddAppointment({
      id: `ap-${Date.now()}`,
      appointmentDate: filterDate,
      timeSlot: selectedSlot,
      staffId: selectedStaffId,
      customerName: customerName.trim(),
      phone: phone.trim() || "0900 000 000",
      petName: petName.trim(),
      petSpecies,
      serviceName,
      category,
      status: "scheduled",
      mapLink: mapLink.trim() || undefined,
      pickupAddress: pickupAddress.trim() || undefined,
    });

    setCustomerName("");
    setPhone("");
    setPetName("");
    setMapLink("");
    setPickupAddress("");
    setIsModalOpen(false);
  };

  const getCardStyle = (cat: Appointment["category"]) => {
    if (cat === "vaccine")
      return "border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-800/70 dark:bg-violet-950/60 dark:text-violet-100";
    if (cat === "spa")
      return "border-pink-200 bg-pink-50 text-pink-900 dark:border-pink-800/70 dark:bg-pink-950/60 dark:text-pink-100";
    return "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-100";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Lịch hẹn theo Bác sĩ & Groomer
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bấm trực tiếp vào ô TRỐNG để xếp lịch ngay — đồng bộ tức thì giữa
            các máy.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Đặt lịch nhanh
        </button>
      </div>

      {/* Thanh lọc gọn gàng trên cả Mobile & Desktop có nhãn thời gian */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-4 sm:items-end dark:border-slate-800 dark:bg-slate-900">
        <div>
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
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Nhóm dịch vụ
          </label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Mọi nhóm dịch vụ</option>
            <option value="clinic">Khám bệnh</option>
            <option value="vaccine">Tiêm phòng / Tẩy giun</option>
            <option value="spa">Spa / Cắt tỉa</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Trạng thái lịch
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="scheduled">Đã hẹn</option>
            <option value="checked_in">Đang làm</option>
            <option value="completed">Hoàn tất</option>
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
          Về lịch Hôm nay
        </button>
      </div>

      {/* Chú thích màu */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-sky-200 ring-1 ring-sky-400 dark:bg-sky-800" />
          Khám bệnh
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-violet-200 ring-1 ring-violet-400 dark:bg-violet-800" />
          Tiêm phòng / Tẩy giun
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-pink-200 ring-1 ring-pink-400 dark:bg-pink-800" />
          Spa / Cắt tỉa lông
        </span>
      </div>

      {/* Bảng lưới lịch hẹn */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60">
              <th className="w-24 px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Khung giờ
              </th>
              {staff.map((member) => (
                <th key={member.id} className="px-3 py-3.5 text-left">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                      style={{ backgroundColor: member.avatarColor }}
                    >
                      {member.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {member.fullName}
                      </p>
                      <p className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {member.role === "vet" ? "Bác sĩ thú y" : "Groomer Spa"}
                      </p>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {TIME_SLOTS.map((slot) => (
              <tr
                key={slot}
                className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
              >
                <td className="px-4 py-3 align-top text-sm font-semibold text-slate-700 dark:text-slate-300">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
                    <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    {slot}
                  </div>
                </td>
                {staff.map((member) => {
                  const appt = filteredAppointments.find(
                    (a) => a.staffId === member.id && a.timeSlot === slot
                  );
                  return (
                    <td key={member.id} className="p-2 align-top">
                      {appt ? (
                        <div
                          className={`card-interactive rounded-xl border p-3 shadow-2xs ${getCardStyle(
                            appt.category
                          )}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold">
                              {appt.petSpecies === "dog" ? "🐶" : "🐱"}{" "}
                              {appt.petName}
                            </p>
                            <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 dark:bg-slate-900/70 dark:text-slate-200">
                              {appt.status === "completed"
                                ? "Xong"
                                : appt.status === "checked_in"
                                ? "Đang làm"
                                : "Đã hẹn"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium opacity-90">
                            {appt.serviceName}
                          </p>
                          <p className="mt-1 text-[11px] opacity-75">
                            {appt.customerName} • {appt.phone}
                          </p>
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
                              className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-blue-700 shadow-2xs hover:bg-white dark:bg-slate-900/90 dark:text-blue-300"
                            >
                              <MapPin className="h-3 w-3 shrink-0" />
                              Ghim Maps đưa đón
                            </a>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => openQuickSlot(member.id, slot)}
                          className="btn-press flex h-[78px] w-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs font-medium text-slate-400 transition hover:border-blue-400 hover:bg-blue-50/40 hover:text-blue-600 dark:border-slate-700 dark:hover:border-blue-500 dark:hover:bg-blue-950/30 dark:hover:text-blue-400"
                        >
                          + TRỐNG
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Đặt lịch mới */}
      <SpringModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Đặt lịch hẹn mới"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên chủ nuôi *
              </label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="VD: Anh Minh Tuấn"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số điện thoại
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên thú cưng *
              </label>
              <input
                required
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="VD: Milo"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Loài
              </label>
              <select
                value={petSpecies}
                onChange={(e) => setPetSpecies(e.target.value as "dog" | "cat")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="dog">🐶 Chó</option>
                <option value="cat">🐱 Mèo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Khung giờ
              </label>
              <select
                value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
                Bác sĩ / Groomer
              </label>
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {staff.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Dịch vụ
            </label>
            <select
              value={serviceName}
              onChange={(e) => {
                const val = e.target.value;
                setServiceName(val);
                if (val.includes("Vaccine") || val.includes("Tẩy giun"))
                  setCategory("vaccine");
                else if (val.includes("Spa") || val.includes("Tắm"))
                  setCategory("spa");
                else setCategory("clinic");
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option>Khám tổng quát</option>
              <option>Tiêm Vaccine 7 bệnh (Chó)</option>
              <option>Tiêm Vaccine 4 bệnh (Mèo)</option>
              <option>Tẩy giun & Nhỏ ve rận</option>
              <option>Tắm vệ sinh & Sấy chải</option>
              <option>Combo Cắt tỉa Spa</option>
            </select>
          </div>

          <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/20">
            <label className="flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300">
              <MapPin className="h-3.5 w-3.5" />
              Đưa đón thú cưng (Ghim Google Maps cho nhân viên)
            </label>
            <input
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="Địa chỉ nhà khách (VD: 123 Nguyễn Trãi, Q1)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              value={mapLink}
              onChange={(e) => setMapLink(e.target.value)}
              placeholder="Dán link Google Maps (https://maps.app.goo.gl/...)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <UserCheck className="h-4 w-4" />
            Xác nhận xếp lịch
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
