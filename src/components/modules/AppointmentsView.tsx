"use client";

import { useState } from "react";
import { Calendar, Plus, UserCheck, X } from "lucide-react";
import { Appointment, StaffMember } from "@/types/database";
import { TIME_SLOTS } from "@/data/mockData";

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
      timeSlot: selectedSlot,
      staffId: selectedStaffId,
      customerName: customerName.trim(),
      phone: phone.trim() || "0900 000 000",
      petName: petName.trim(),
      petSpecies,
      serviceName,
      category,
      status: "scheduled",
    });

    setCustomerName("");
    setPhone("");
    setPetName("");
    setIsModalOpen(false);
  };

  const getCardStyle = (cat: Appointment["category"]) => {
    if (cat === "vaccine")
      return "border-violet-200 bg-violet-50 text-violet-900";
    if (cat === "spa") return "border-pink-200 bg-pink-50 text-pink-900";
    return "border-sky-200 bg-sky-50 text-sky-900";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Lịch hẹn theo Bác sĩ & Groomer
          </h2>
          <p className="text-sm text-slate-500">
            Nhìn nhanh khung giờ trống khi khách nhắn Zalo/FB, bấm trực tiếp vào
            ô TRỐNG để xếp lịch ngay.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Đặt lịch nhanh
        </button>
      </div>

      {/* Chú thích màu */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-sky-200 ring-1 ring-sky-400" />
          Khám bệnh
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-violet-200 ring-1 ring-violet-400" />
          Tiêm phòng / Tẩy giun
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-pink-200 ring-1 ring-pink-400" />
          Spa / Cắt tỉa lông
        </span>
      </div>

      {/* Bảng lưới lịch hẹn giống video */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="w-24 px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                Khung giờ
              </th>
              {staff.map((member) => (
                <th key={member.id} className="px-3 py-3.5 text-left">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: member.avatarColor }}
                    >
                      {member.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {member.fullName}
                      </p>
                      <p className="text-xs font-normal text-slate-500">
                        {member.role === "vet" ? "Bác sĩ thú y" : "Groomer Spa"}
                      </p>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {TIME_SLOTS.map((slot) => (
              <tr key={slot} className="hover:bg-slate-50/50">
                <td className="px-4 py-3 align-top text-sm font-semibold text-slate-700">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    {slot}
                  </div>
                </td>
                {staff.map((member) => {
                  const appt = appointments.find(
                    (a) => a.staffId === member.id && a.timeSlot === slot
                  );
                  return (
                    <td key={member.id} className="p-2 align-top">
                      {appt ? (
                        <div
                          className={`rounded-xl border p-3 shadow-2xs ${getCardStyle(
                            appt.category
                          )}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold">
                              {appt.petSpecies === "dog" ? "🐶" : "🐱"}{" "}
                              {appt.petName}
                            </p>
                            <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold">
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
                        </div>
                      ) : (
                        <button
                          onClick={() => openQuickSlot(member.id, slot)}
                          className="flex h-[78px] w-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs font-medium text-slate-400 transition hover:border-blue-400 hover:bg-blue-50/40 hover:text-blue-600"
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
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Đặt lịch hẹn mới
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Tên chủ nuôi *
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="VD: Anh Minh Tuấn"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Số điện thoại
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Tên thú cưng *
                  </label>
                  <input
                    required
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                    placeholder="VD: Milo"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Loài
                  </label>
                  <select
                    value={petSpecies}
                    onChange={(e) =>
                      setPetSpecies(e.target.value as "dog" | "cat")
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="dog">🐶 Chó</option>
                    <option value="cat">🐱 Mèo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Khung giờ
                  </label>
                  <select
                    value={selectedSlot}
                    onChange={(e) => setSelectedSlot(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Bác sĩ / Groomer
                  </label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
                <label className="text-xs font-semibold text-slate-600">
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
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option>Khám tổng quát</option>
                  <option>Tiêm Vaccine 7 bệnh (Chó)</option>
                  <option>Tiêm Vaccine 4 bệnh (Mèo)</option>
                  <option>Tẩy giun & Nhỏ ve rận</option>
                  <option>Tắm vệ sinh & Sấy chải</option>
                  <option>Combo Cắt tỉa Spa</option>
                </select>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <UserCheck className="h-4 w-4" />
                Xác nhận xếp lịch
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
