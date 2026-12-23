"use client";

import { CheckCircle2, Home, Sparkles } from "lucide-react";
import { BoardingRoom } from "@/types/database";
import { formatVnd } from "@/data/mockData";

interface BoardingViewProps {
  rooms: BoardingRoom[];
  onToggleRoomStatus: (roomId: string) => void;
}

export default function BoardingView({
  rooms,
  onToggleRoomStatus,
}: BoardingViewProps) {
  const statusConfig = {
    available: {
      label: "Phòng trống",
      badge: "bg-emerald-100 text-emerald-700",
      border: "border-emerald-200",
    },
    occupied: {
      label: "Đang lưu trú",
      badge: "bg-blue-100 text-blue-700",
      border: "border-blue-200",
    },
    cleaning: {
      label: "Đang khử khuẩn",
      badge: "bg-amber-100 text-amber-700",
      border: "border-amber-200",
    },
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Quản lý Lưu chuồng & Khách sạn thú cưng
        </h2>
        <p className="text-sm text-slate-500">
          Theo dõi trực quan tình trạng từng chuồng, ngày nhận/trả bé và chế độ
          ăn uống riêng.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => {
          const cfg = statusConfig[room.status];
          return (
            <div
              key={room.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs ${cfg.border}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-slate-100 p-2 text-slate-700">
                      <Home className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Phòng {room.roomCode}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {room.roomType === "vip"
                          ? "Phòng VIP Camera"
                          : room.roomType === "isolation"
                          ? "Khu theo dõi cách ly"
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
                  <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
                    <p className="text-sm font-bold text-slate-900">
                      🐾 Bé {room.petName} (Chủ: {room.ownerName})
                    </p>
                    <p>
                      Nhận: <strong>{room.checkIn}</strong> → Trả dự kiến:{" "}
                      <strong>{room.checkOut}</strong>
                    </p>
                    {room.feedingNotes && (
                      <p className="text-slate-600">
                        Ghi chú: {room.feedingNotes}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                    {room.status === "cleaning"
                      ? "Đang vệ sinh & khử trùng chuồng sau khi trả bé."
                      : "Sẵn sàng đón bé check-in."}
                  </div>
                )}
              </div>

              <button
                onClick={() => onToggleRoomStatus(room.id)}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {room.status === "occupied" ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Check-out & chuyển sang dọn chuồng
                  </>
                ) : room.status === "cleaning" ? (
                  <>
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Đánh dấu đã dọn xong (Trống)
                  </>
                ) : (
                  "+ Đánh dấu Check-in nhanh"
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
