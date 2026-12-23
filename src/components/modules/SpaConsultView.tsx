"use client";

import { useState } from "react";
import {
  Camera,
  Clock,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
} from "lucide-react";
import { SpaStyleItem } from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface SpaConsultViewProps {
  styles: SpaStyleItem[];
  onCreateStyle: (payload: {
    breed: string;
    styleName: string;
    description: string;
    estimatedPrice: number;
    durationMinutes: number;
    imageFile?: File | null;
    imageUrlFallback?: string;
    is3d: boolean;
  }) => Promise<void>;
  onDeleteStyle: (id: string) => Promise<void>;
  onBookStyle: (style: SpaStyleItem) => void;
}

export default function SpaConsultView({
  styles,
  onCreateStyle,
  onDeleteStyle,
  onBookStyle,
}: SpaConsultViewProps) {
  const [breedFilter, setBreedFilter] = useState("all");
  const [previewStyle, setPreviewStyle] = useState<SpaStyleItem | null>(null);
  const [openAddModal, setOpenAddModal] = useState(false);

  const [breed, setBreed] = useState("Poodle");
  const [styleName, setStyleName] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("350000");
  const [duration, setDuration] = useState("90");
  const [is3d, setIs3d] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const breeds = Array.from(new Set(styles.map((s) => s.breed)));
  const filtered =
    breedFilter === "all"
      ? styles
      : styles.filter((s) => s.breed === breedFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Tư vấn Kiểu cắt Spa (Ảnh & Mẫu 3D)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Đưa trực tiếp cho khách chọn kiểu cắt theo giống (Poodle, Phóc sóc,
            Corgi, Mèo...) và tự bổ sung mẫu mới bất cứ lúc nào.
          </p>
        </div>
        <button
          onClick={() => setOpenAddModal(true)}
          className="btn-press inline-flex items-center justify-center gap-1.5 self-start rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Thêm kiểu cắt mới
        </button>
      </div>

      {/* Bộ lọc giống cuộn ngang mượt trên điện thoại */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setBreedFilter("all")}
          className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            breedFilter === "all"
              ? "bg-blue-600 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          }`}
        >
          Tất cả giống ({styles.length})
        </button>
        {breeds.map((b) => (
          <button
            key={b}
            onClick={() => setBreedFilter(b)}
            className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              breedFilter === b
                ? "bg-blue-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {b}
          </button>
        ))}
      </div>

      {/* Lưới ảnh mẫu 3D & thực tế */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="card-interactive flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div
              onClick={() => setPreviewStyle(item)}
              className="relative aspect-square w-full cursor-pointer overflow-hidden bg-sky-50 dark:bg-slate-800"
            >
              <img
                src={item.imageUrl}
                alt={item.styleName}
                className="h-full w-full object-cover transition duration-300 hover:scale-105"
              />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                <Sparkles className="h-3 w-3 text-amber-300" />
                {item.is3d ? "Mẫu 3D" : "Ảnh thực tế"}
              </span>
              <span className="absolute bottom-3 right-3 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-extrabold text-blue-700 shadow-xs">
                {formatVnd(item.estimatedPrice)}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {item.breed}
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] text-slate-500">
                    <Clock className="h-3 w-3" />
                    {item.durationMinutes} phút
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  {item.styleName}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  onClick={() => onBookStyle(item)}
                  className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Scissors className="h-3.5 w-3.5" />
                  Đặt lịch kiểu này
                </button>
                <button
                  onClick={() => onDeleteStyle(item.id)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:border-rose-200 hover:text-rose-500 dark:border-slate-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal phóng to cho khách xem chi tiết */}
      <SpringModal
        open={Boolean(previewStyle)}
        onClose={() => setPreviewStyle(null)}
        title={previewStyle ? `${previewStyle.breed} — ${previewStyle.styleName}` : ""}
      >
        {previewStyle && (
          <div className="space-y-4">
            <img
              src={previewStyle.imageUrl}
              alt={previewStyle.styleName}
              className="aspect-square w-full rounded-2xl object-cover"
            />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {previewStyle.description}
            </p>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <span className="text-xs text-slate-500">
                Thời gian: <strong>{previewStyle.durationMinutes} phút</strong>
              </span>
              <span className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                {formatVnd(previewStyle.estimatedPrice)}
              </span>
            </div>
            <button
              onClick={() => {
                onBookStyle(previewStyle);
                setPreviewStyle(null);
              }}
              className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Chốt kiểu này → Đặt lịch ngay
            </button>
          </div>
        )}
      </SpringModal>

      {/* Modal thêm kiểu cắt mới */}
      <SpringModal
        open={openAddModal}
        onClose={() => setOpenAddModal(false)}
        title="Thêm kiểu cắt Spa mới vào bộ sưu tập"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!styleName.trim()) return;
            setSubmitting(true);
            try {
              await onCreateStyle({
                breed,
                styleName,
                description: desc,
                estimatedPrice: Number(price) || 300000,
                durationMinutes: Number(duration) || 60,
                imageFile,
                imageUrlFallback: "/spa-styles/poodle-teddy.jpg",
                is3d,
              });
              setStyleName("");
              setDesc("");
              setImageFile(null);
              setOpenAddModal(false);
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giống thú cưng *
              </label>
              <input
                required
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Poodle, Phóc sóc, Corgi..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên kiểu cắt *
              </label>
              <input
                required
                value={styleName}
                onChange={(e) => setStyleName(e.target.value)}
                placeholder="VD: Kiểu Hàn Quốc, Chân loe..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giá tham khảo (VNĐ)
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Thời gian (phút)
              </label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Mô tả tư vấn cho khách
            </label>
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Gợi ý độ dài lông, phù hợp thời tiết..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={is3d}
              onChange={(e) => setIs3d(e.target.checked)}
            />
            Đánh dấu là ảnh Mẫu 3D
          </label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 p-3 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
            <Camera className="h-4 w-4" />
            {imageFile
              ? `Đã chọn ảnh: ${imageFile.name}`
              : "Chọn ảnh mẫu từ máy / điện thoại"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Đang tải ảnh & lưu..." : "Lưu kiểu cắt mới"}
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
