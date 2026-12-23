"use client";

import { useState } from "react";
import { CheckCircle2, Home, Sparkles } from "lucide-react";
import { BoardingRoom, Customer } from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface BoardingViewProps {
  rooms: BoardingRoom[];
  customers: Customer[];
  onToggleRoomStatus: (roomId: string) => void;
  onCheckInRoom: (payload: {
    roomId: string;
    customerId: string;
    petId: string;
    expectedCheckOutDate: string;
    feedingNotes: string;
  }) => Promise<void>;
}

export default function BoardingView({
  rooms,
  customers,
  onToggleRoomStatus,
  onCheckInRoom,
}: BoardingViewProps) {
  const [checkInRoomId, setCheckInRoomId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    customers[0]?.id ?? ""
  );
  const [selectedPetId, setSelectedPetId] = useState(
    customers[0]?.pets[0]?.id ?? ""
  );
  const [checkOutDate, setCheckOutDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [feedingNotes, setFeedingNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  const openCheckInModal = (roomId: string) => {
    setCheckInRoomId(roomId);
    const firstCus = customers.find((c) => c.pets.length > 0) ?? customers[0];
    if (firstCus) {
      setSelectedCustomerId(firstCus.id);
      setSelectedPetId(firstCus.pets[0]?.id ?? "");
    }
  };

  const handleSubmitCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInRoomId || !selectedCustomerId || !selectedPetId) return;
    setSubmitting(true);
    try {
      await onCheckInRoom({
        roomId: checkInRoomId,
        customerId: selectedCustomerId,
        petId: selectedPetId,
        expectedCheckOutDate: checkOutDate,
        feedingNotes,
      });
      setFeedingNotes("");
      setCheckInRoomId(null);
    } finally {
      setSubmitting(false);
    }
  };

  const statusConfig = {
    available: {
      label: "Phòng trống",
      badge:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      border: "border-emerald-200 dark:border-emerald-900/60",
    },
    occupied: {
      label: "Đang lưu trú",
      badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
      border: "border-blue-200 dark:border-blue-900/60",
    },
    cleaning: {
      label: "Đang khử khuẩn",
      badge:
        "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
      border: "border-amber-200 dark:border-amber-900/60",
    },
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Quản lý Lưu chuồng & Khách sạn thú cưng
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Theo dõi trực quan từng chuồng, check-in gắn đúng thú cưng và ghi chú
          chế độ ăn uống.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => {
          const cfg = statusConfig[room.status];
          return (
            <div
              key={room.id}
              className={`card-interactive flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs dark:bg-slate-900 ${cfg.border}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-xl bg-slate-100 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <Home className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        Phòng {room.roomCode}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {room.roomType === "vip"
                          ? "Phòng VIP Camera"
                          : room.roomType === "isolation"
                          ? "Khu cách ly"
                          : "Chuồng tiêu chuẩn"}{" "}
                        • {formatVnd(room.dailyRate)}/ngày
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.badge}`}
                  >
                    {cfg.label}
                  </span>
                </div>

                {room.status === "occupied" ? (
                  <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      🐾 Bé {room.petName} (Chủ: {room.ownerName})
                    </p>
                    <p>
                      Nhận: <strong>{room.checkIn}</strong> → Trả dự kiến:{" "}
                      <strong>{room.checkOut}</strong>
                    </p>
                    {room.feedingNotes && (
                      <p className="text-slate-600 dark:text-slate-400">
                        Ghi chú: {room.feedingNotes}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-slate-700">
                    {room.status === "cleaning"
                      ? "Đang vệ sinh & khử trùng chuồng sau khi trả bé."
                      : "Sẵn sàng đón bé check-in."}
                  </div>
                )}
              </div>

              {room.status === "available" ? (
                <button
                  onClick={() => openCheckInModal(room.id)}
                  className="btn-press mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  + Check-in thú cưng vào phòng
                </button>
              ) : (
                <button
                  onClick={() => onToggleRoomStatus(room.id)}
                  className="btn-press mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {room.status === "occupied" ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Check-out & chuyển sang dọn chuồng
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      Đánh dấu đã khử khuẩn xong (Trống)
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Check-in gắn thú cưng thật */}
      <SpringModal
        open={Boolean(checkInRoomId)}
        onClose={() => setCheckInRoomId(null)}
        title="Check-in thú cưng lưu chuồng"
      >
        <form onSubmit={handleSubmitCheckIn} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chọn chủ nuôi
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => {
                const cid = e.target.value;
                setSelectedCustomerId(cid);
                const cus = customers.find((c) => c.id === cid);
                setSelectedPetId(cus?.pets[0]?.id ?? "");
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.phone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chọn thú cưng
            </label>
            <select
              required
              value={selectedPetId}
              onChange={(e) => setSelectedPetId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {(selectedCustomer?.pets ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.breed})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Ngày trả bé dự kiến
            </label>
            <input
              type="date"
              required
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Ghi chú ăn uống / thuốc riêng
            </label>
            <textarea
              rows={2}
              value={feedingNotes}
              onChange={(e) => setFeedingNotes(e.target.value)}
              placeholder="VD: Ăn hạt 2 bữa 8h và 18h, dắt đi dạo chiều..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !selectedPetId}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Đang check-in..." : "Xác nhận Check-in"}
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
