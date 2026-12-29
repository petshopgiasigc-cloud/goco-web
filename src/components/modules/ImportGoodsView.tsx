"use client";

import { useState } from "react";
import {
  ArrowDownToLine,
  Eye,
  History,
  PackagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { Product, PurchaseOrderRecord, Supplier } from "@/types/database";
import { formatVnd } from "@/data/mockData";
import SearchableAutocomplete from "@/components/ui/SearchableAutocomplete";
import { SpringModal } from "@/components/ui/MotionPrimitives";
import MoneyInput from "@/components/ui/MoneyInput";

interface ImportGoodsViewProps {
  products: Product[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrderRecord[];
  onCreateMultiImport: (payload: {
    supplierId?: string;
    notes?: string;
    items: {
      productId: string;
      currentStock: number;
      qty: number;
      costPrice: number;
      batchCode: string;
      expiryDate?: string;
    }[];
  }) => Promise<void>;
}

interface ImportRowDraft {
  key: string;
  productId: string;
  qty: number;
  costPrice: number;
  batchCode: string;
  expiryDate: string;
}

export default function ImportGoodsView({
  products,
  suppliers,
  purchaseOrders,
  onCreateMultiImport,
}: ImportGoodsViewProps) {
  const [subTab, setSubTab] = useState<"create" | "history">("create");
  const [histFrom, setHistFrom] = useState("");
  const [histTo, setHistTo] = useState("");
  const [detailPo, setDetailPo] = useState<PurchaseOrderRecord | null>(null);
  const defaultBatch = `LO-${new Date()
    .toISOString()
    .slice(2, 10)
    .replace(/-/g, "")}`;

  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [rows, setRows] = useState<ImportRowDraft[]>([
    {
      key: "row-1",
      productId: "",
      qty: 10,
      costPrice: 0,
      batchCode: defaultBatch,
      expiryDate: "",
    },
  ]);

  const productOptions = products.map((p) => ({
    id: p.id,
    label: p.name,
    subLabel: `SKU: ${p.sku} • Giá vốn: ${formatVnd(p.costPrice)}`,
    badge: `Tồn: ${p.stockQty} ${p.unit}`,
    searchKeywords: `${p.sku} ${p.barcode ?? ""}`,
  }));

  const supplierOptions = suppliers.map((s) => ({
    id: s.id,
    label: s.name,
    subLabel: s.phone || s.address || "Nhà cung cấp",
  }));

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        key: `row-${Date.now()}-${Math.random()}`,
        productId: "",
        qty: 5,
        costPrice: 0,
        batchCode: defaultBatch,
        expiryDate: "",
      },
    ]);
  };

  const updateRow = (key: string, patch: Partial<ImportRowDraft>) => {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, ...patch } : r))
    );
  };

  const removeRow = (key: string) => {
    setRows((prev) => prev.filter((r) => r.key !== key));
  };

  const validCount = rows.filter((r) => r.productId && r.qty > 0).length;
  const totalQty = rows.reduce((s, r) => s + (r.productId ? r.qty : 0), 0);
  const totalCost = rows.reduce(
    (s, r) => s + (r.productId ? r.qty * r.costPrice : 0),
    0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = rows.filter((r) => r.productId && r.qty > 0);
    if (valid.length === 0) return;
    setSubmitting(true);
    try {
      await onCreateMultiImport({
        supplierId: supplierId || undefined,
        notes,
        items: valid.map((r) => ({
          productId: r.productId,
          currentStock:
            products.find((p) => p.id === r.productId)?.stockQty ?? 0,
          qty: r.qty,
          costPrice: r.costPrice,
          batchCode: r.batchCode,
          expiryDate: r.expiryDate || undefined,
        })),
      });
      setNotes("");
      setRows([
        {
          key: `row-${Date.now()}`,
          productId: "",
          qty: 10,
          costPrice: 0,
          batchCode: defaultBatch,
          expiryDate: "",
        },
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = purchaseOrders.filter((po) => {
    if (histFrom && po.createdDateIso < histFrom) return false;
    if (histTo && po.createdDateIso > histTo) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setSubTab("create")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "create"
              ? "bg-blue-600 text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <PackagePlus className="h-4 w-4" />
          Tạo phiếu nhập mới
        </button>
        <button
          type="button"
          onClick={() => setSubTab("history")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "history"
              ? "bg-blue-600 text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <History className="h-4 w-4" />
          Lịch sử Phiếu nhập ({purchaseOrders.length})
        </button>
      </div>

      {subTab === "history" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:max-w-md sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Nhập từ ngày
              </label>
              <input
                type="date"
                value={histFrom}
                onChange={(e) => setHistFrom(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Đến ngày
              </label>
              <input
                type="date"
                value={histTo}
                onChange={(e) => setHistTo(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
              Chưa có phiếu nhập hàng nào.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredOrders.map((po) => (
                <div
                  key={po.id}
                  className="card-interactive flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {po.orderCode}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        {po.items.length} sản phẩm
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Ngày nhập: <strong>{po.createdAt}</strong> • NCC:{" "}
                      <strong>{po.supplierName}</strong>
                    </p>
                    {po.notes && (
                      <p className="text-[11px] italic text-slate-500">
                        Ghi chú: {po.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="whitespace-nowrap text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                      {formatVnd(po.totalCost)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailPo(po)}
                      className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Xem chi tiết
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <SpringModal
            open={Boolean(detailPo)}
            onClose={() => setDetailPo(null)}
            title={detailPo ? `Chi tiết Phiếu nhập ${detailPo.orderCode}` : ""}
          >
            {detailPo && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div>
                    <p className="text-slate-500">Nhà cung cấp</p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {detailPo.supplierName}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Ngày nhập hàng</p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {detailPo.createdAt}
                    </p>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                  {detailPo.items.map((it, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          #{idx + 1} {it.productName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Lô: {it.batchCode}
                          {it.expiryDate ? ` • HSD: ${it.expiryDate}` : ""} • SL:{" "}
                          {it.qty} x {formatVnd(it.costPrice)}
                        </p>
                      </div>
                      <span className="whitespace-nowrap font-bold text-emerald-600 dark:text-emerald-400">
                        {formatVnd(it.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
                {detailPo.notes && (
                  <p className="rounded-xl bg-amber-50 p-2.5 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                    <strong>Ghi chú:</strong> {detailPo.notes}
                  </p>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-emerald-600 dark:border-slate-800 dark:text-emerald-400">
                  <span>Tổng tiền nhập</span>
                  <span>{formatVnd(detailPo.totalCost)}</span>
                </div>
              </div>
            )}
          </SpringModal>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
      {/* Đầu trang cố định bộ đếm số sản phẩm đã thêm */}
      <div className="glass-surface sticky top-16 z-20 flex flex-col gap-3 rounded-2xl border border-slate-200/90 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
              Phiếu Nhập Hàng Nhiều Món
            </h2>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-blue-600 px-3 py-1 text-xs font-extrabold text-white shadow-xs">
              <PackagePlus className="h-3.5 w-3.5" />
              Đã thêm: {rows.length} dòng ({validCount} SP hợp lệ)
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Gõ tên sản phẩm vào ô tìm kiếm để hiện gợi ý giống nhất • Tổng SL:{" "}
            <strong>{totalQty}</strong> • Tổng tiền:{" "}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {formatVnd(totalCost)}
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={addRow}
          className="btn-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Thêm sản phẩm #{rows.length + 1}
        </button>
      </div>

      {/* Chọn Nhà cung cấp & Ghi chú */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Nhà cung cấp (gõ tên để tìm)
          </label>
          <SearchableAutocomplete
            options={supplierOptions}
            value={supplierId}
            onChange={setSupplierId}
            placeholder="Gõ tên nhà cung cấp..."
            emptyText="Chưa có NCC khớp — tạo ở mục Nhà cung cấp"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Ghi chú phiếu nhập
          </label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="VD: Đợt hàng T12, thanh toán chuyển khoản..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Danh sách các dòng sản phẩm — HIGHLIGHT rõ Sản phẩm #1, #2, #3 */}
      <div className="space-y-3.5">
        {rows.map((row, idx) => {
          const lineTotal = row.productId ? row.qty * row.costPrice : 0;
          return (
            <div
              key={row.key}
              className="rounded-2xl border-l-4 border-blue-600 border-y border-r border-y-slate-200 border-r-slate-200 bg-white p-4 shadow-xs dark:border-y-slate-800 dark:border-r-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 items-center rounded-lg bg-blue-600 px-2.5 text-xs font-extrabold text-white shadow-2xs">
                    Sản phẩm #{idx + 1}
                  </span>
                  {row.productId && (
                    <span className="whitespace-nowrap rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      Thành tiền: {formatVnd(lineTotal)}
                    </span>
                  )}
                </div>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    className="btn-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa dòng
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Tên sản phẩm (nhập bàn phím để hiện gợi ý) *
                  </label>
                  <SearchableAutocomplete
                    options={productOptions}
                    value={row.productId}
                    onChange={(pid) => {
                      const prod = products.find((p) => p.id === pid);
                      updateRow(row.key, {
                        productId: pid,
                        costPrice: prod?.costPrice ?? 0,
                      });
                    }}
                    placeholder="Gõ tên sản phẩm hoặc mã SKU..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:col-span-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Số lượng nhập
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={row.qty}
                      onChange={(e) =>
                        updateRow(row.key, {
                          qty: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Giá nhập / ĐV (VNĐ)
                    </label>
                    <MoneyInput
                      value={row.costPrice}
                      onValueChange={(val) =>
                        updateRow(row.key, {
                          costPrice: val,
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-right text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:col-span-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Mã lô
                    </label>
                    <input
                      value={row.batchCode}
                      onChange={(e) =>
                        updateRow(row.key, { batchCode: e.target.value })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Hạn sử dụng (Date)
                    </label>
                    <input
                      type="date"
                      value={row.expiryDate}
                      onChange={(e) =>
                        updateRow(row.key, { expiryDate: e.target.value })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Thanh xác nhận cuối trang */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-xs text-slate-500">
            Tổng cộng <strong>{validCount} sản phẩm</strong> • Tổng SL:{" "}
            <strong>{totalQty}</strong>
          </p>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatVnd(totalCost)}
          </p>
        </div>
        <button
          type="submit"
          disabled={submitting || validCount === 0}
          className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
        >
          <ArrowDownToLine className="h-4 w-4" />
          {submitting
            ? "Đang nhập kho..."
            : `Xác nhận Nhập ${validCount} sản phẩm vào Kho`}
        </button>
      </div>
    </form>
      )}
    </div>
  );
}
