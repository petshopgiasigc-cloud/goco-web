"use client";

import { useState } from "react";
import { Edit3, MapPin, Phone, Plus, Search, Trash2, Truck } from "lucide-react";
import { Supplier } from "@/types/database";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface SuppliersViewProps {
  suppliers: Supplier[];
  canEdit: boolean;
  canDelete: boolean;
  onCreateSupplier: (payload: {
    name: string;
    phone: string;
    address: string;
  }) => Promise<void>;
  onUpdateSupplier: (
    id: string,
    payload: { name: string; phone: string; address: string }
  ) => Promise<void>;
  onDeleteSupplier: (id: string) => Promise<void>;
}

export default function SuppliersView({
  suppliers,
  canEdit,
  canDelete,
  onCreateSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
}: SuppliersViewProps) {
  const [query, setQuery] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const filtered = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.phone.includes(query) ||
      s.address.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Quản lý Nhà cung cấp ({suppliers.length})
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Danh bạ đại lý thức ăn, phụ kiện, thuốc thú y và vắc-xin.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setName("");
            setPhone("");
            setAddress("");
            setOpenModal(true);
          }}
          className="btn-press inline-flex items-center justify-center gap-1.5 self-start rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Thêm nhà cung cấp
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo tên nhà cung cấp, số điện thoại, địa chỉ..."
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
          Chưa có nhà cung cấp nào. Bấm &quot;+ Thêm nhà cung cấp&quot; để lưu
          mới.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="card-interactive flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                    <Truck className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {s.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1">
                  {canEdit && (
                    <button
                      onClick={() => {
                        setEditingId(s.id);
                        setName(s.name);
                        setPhone(s.phone);
                        setAddress(s.address);
                        setOpenModal(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => onDeleteSupplier(s.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  {s.phone || "Chưa có SĐT"}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {s.address || "Chưa có địa chỉ"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <SpringModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title={editingId ? "Chỉnh sửa Nhà cung cấp" : "Thêm Nhà cung cấp mới"}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            if (editingId) {
              await onUpdateSupplier(editingId, { name, phone, address });
            } else {
              await onCreateSupplier({ name, phone, address });
            }
            setEditingId(null);
            setName("");
            setPhone("");
            setAddress("");
            setOpenModal(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên nhà cung cấp *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Công ty Thú y Zoetis / Đại lý Royal Canin"
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Địa chỉ
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Quận / Thành phố..."
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Lưu nhà cung cấp
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
