"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  Boxes,
  CalendarClock,
  Edit3,
  Filter,
  History,
  Plus,
  Trash2,
  Truck,
} from "lucide-react";
import {
  InventoryLogItem,
  Product,
  ProductBatch,
  Supplier,
} from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface InventoryViewProps {
  products: Product[];
  suppliers: Supplier[];
  batches: ProductBatch[];
  inventoryLogs: InventoryLogItem[];
  onSaveProduct: (payload: {
    id?: string;
    sku: string;
    barcode?: string;
    name: string;
    category: "food" | "accessory" | "medicine" | "hygiene";
    costPrice: number;
    sellPrice: number;
    stockQty: number;
    lowStockThreshold: number;
    unit: string;
  }) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onCreateSupplier: (payload: {
    name: string;
    phone: string;
    address: string;
  }) => Promise<void>;
  onCreateImport: (payload: {
    supplierId?: string;
    productId: string;
    currentStock: number;
    qty: number;
    costPrice: number;
    batchCode: string;
    expiryDate?: string;
    notes?: string;
  }) => Promise<void>;
}

export default function InventoryView({
  products,
  suppliers,
  batches,
  inventoryLogs,
  onSaveProduct,
  onDeleteProduct,
  onCreateSupplier,
  onCreateImport,
}: InventoryViewProps) {
  const [subTab, setSubTab] = useState<"products" | "expiry" | "suppliers" | "logs">("products");

  // Filters
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [logTypeFilter, setLogTypeFilter] = useState("all");
  const [logFromDate, setLogFromDate] = useState("");
  const [logToDate, setLogToDate] = useState("");

  // Modals
  const [openProdModal, setOpenProdModal] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [pName, setPName] = useState("");
  const [pSku, setPSku] = useState("");
  const [pBarcode, setPBarcode] = useState("");
  const [pCat, setPCat] = useState<"food" | "accessory" | "medicine" | "hygiene">("food");
  const [pCost, setPCost] = useState("100000");
  const [pSell, setPSell] = useState("150000");
  const [pStock, setPStock] = useState("10");
  const [pLow, setPLow] = useState("5");
  const [pUnit, setPUnit] = useState("cái");

  const [openImportModal, setOpenImportModal] = useState(false);
  const [impProductId, setImpProductId] = useState(products[0]?.id ?? "");
  const [impSupplierId, setImpSupplierId] = useState(suppliers[0]?.id ?? "");
  const [impQty, setImpQty] = useState("10");
  const [impCost, setImpCost] = useState("100000");
  const [impBatch, setImpBatch] = useState("");
  const [impExpiry, setImpExpiry] = useState("");
  const [impNotes, setImpNotes] = useState("");

  const [openSupModal, setOpenSupModal] = useState(false);
  const [supName, setSupName] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supAddr, setSupAddr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const openNewProduct = () => {
    setEditingId(undefined);
    setPName("");
    setPSku("");
    setPBarcode("");
    setPCat("food");
    setPCost("0");
    setPSell("0");
    setPStock("0");
    setPLow("5");
    setPUnit("cái");
    setOpenProdModal(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingId(p.id);
    setPName(p.name);
    setPSku(p.sku);
    setPBarcode(p.barcode ?? "");
    setPCat(p.category);
    setPCost(String(p.costPrice));
    setPSell(String(p.sellPrice));
    setPStock(String(p.stockQty));
    setPLow(String(p.lowStockThreshold));
    setPUnit(p.unit);
    setOpenProdModal(true);
  };

  const openQuickImport = (product?: Product) => {
    const target = product ?? products[0];
    if (target) {
      setImpProductId(target.id);
      setImpCost(String(target.costPrice || 0));
    }
    setImpSupplierId(suppliers[0]?.id ?? "");
    setImpQty("10");
    setImpBatch(`LO-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}`);
    setImpExpiry("");
    setImpNotes("");
    setOpenImportModal(true);
  };

  const getDaysUntilExpiry = (iso?: string) => {
    if (!iso) return null;
    const diff = new Date(iso).getTime() - new Date().setHours(0, 0, 0, 0);
    return Math.ceil(diff / 86400000);
  };

  const filteredProducts = products.filter((p) => {
    if (catFilter !== "all" && p.category !== catFilter) return false;
    if (stockFilter === "low" && p.stockQty > p.lowStockThreshold) return false;
    if (stockFilter === "out" && p.stockQty > 0) return false;
    if (
      search &&
      !p.name.toLowerCase().includes(search.toLowerCase()) &&
      !p.sku.toLowerCase().includes(search.toLowerCase())
    )
      return false;
    return true;
  });

  const filteredBatches = batches.filter((b) => {
    const days = getDaysUntilExpiry(b.expiryDateIso);
    if (expiryFilter === "expired") return days !== null && days < 0;
    if (expiryFilter === "soon") return days !== null && days >= 0 && days <= 30;
    if (expiryFilter === "ok") return days === null || days > 30;
    return true;
  });

  const filteredLogs = inventoryLogs.filter((l) => {
    if (logTypeFilter === "in" && l.changeQty <= 0) return false;
    if (logTypeFilter === "out" && l.changeQty >= 0) return false;
    if (logFromDate && l.createdDateIso < logFromDate) return false;
    if (logToDate && l.createdDateIso > logToDate) return false;
    return true;
  });

  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.costPrice * p.stockQty,
    0
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Kho hàng, Phiếu nhập, Nhà cung cấp & Hạn sử dụng
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tổng giá trị tồn kho (theo giá vốn):{" "}
            <strong className="text-blue-600 dark:text-blue-400">
              {formatVnd(totalInventoryValue)}
            </strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => openQuickImport()}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <ArrowDownToLine className="h-4 w-4" />
            Tạo phiếu nhập hàng
          </button>
          <button
            onClick={openNewProduct}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: "products", label: `Sản phẩm (${products.length})`, icon: Boxes },
          { id: "expiry", label: `Hạn sử dụng / Date (${batches.length})`, icon: CalendarClock },
          { id: "suppliers", label: `Nhà cung cấp (${suppliers.length})`, icon: Truck },
          { id: "logs", label: "Lịch sử Nhập-Xuất", icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                subTab === t.id
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DANH MỤC SẢN PHẨM & GIÁ VỐN / LÃI */}
      {subTab === "products" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <Filter className="h-4 w-4 text-blue-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên hàng, SKU..."
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Mọi nhóm hàng</option>
              <option value="food">Thức ăn</option>
              <option value="medicine">Thuốc thú y</option>
              <option value="accessory">Phụ kiện</option>
              <option value="hygiene">Vệ sinh / Sữa tắm</option>
            </select>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Mọi mức tồn</option>
              <option value="low">Sắp hết hàng</option>
              <option value="out">Đã hết hàng (0)</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Sản phẩm / SKU</th>
                  <th className="px-4 py-3 font-semibold">Giá vốn</th>
                  <th className="px-4 py-3 font-semibold">Giá bán</th>
                  <th className="px-4 py-3 font-semibold">Lãi gộp</th>
                  <th className="px-4 py-3 font-semibold">Tồn kho</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProducts.map((p) => {
                  const profit = p.sellPrice - p.costPrice;
                  const isLow = p.stockQty <= p.lowStockThreshold;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                        <p className="text-[11px] text-slate-500">
                          SKU: {p.sku} {p.barcode ? `• Barcode: ${p.barcode}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium">{formatVnd(p.costPrice)}</td>
                      <td className="px-4 py-3 font-bold text-blue-600 dark:text-blue-400">
                        {formatVnd(p.sellPrice)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-600 dark:text-emerald-400">
                        +{formatVnd(profit)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            isLow
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          }`}
                        >
                          {p.stockQty} {p.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openQuickImport(p)}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300"
                          >
                            + Nhập
                          </button>
                          <button
                            onClick={() => openEditProduct(p)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteProduct(p.id)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CẢNH BÁO HẠN SỬ DỤNG (DATE) */}
      {subTab === "expiry" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            {[
              { id: "all", label: "Tất cả lô hàng" },
              { id: "expired", label: "Đã hết hạn" },
              { id: "soon", label: "Sắp hết hạn (≤ 30 ngày)" },
              { id: "ok", label: "Còn hạn dài" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setExpiryFilter(f.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  expiryFilter === f.id
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredBatches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
              Chưa có lô hàng nào có hạn sử dụng. Khi bấm &quot;Tạo phiếu nhập
              hàng&quot;, bạn nhập ngày HSD để hệ thống tự theo dõi cảnh báo!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredBatches.map((b) => {
                const days = getDaysUntilExpiry(b.expiryDateIso);
                const expired = days !== null && days < 0;
                const soon = days !== null && days >= 0 && days <= 30;
                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-4 ${
                      expired
                        ? "border-rose-300 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/40"
                        : soon
                        ? "border-amber-300 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/40"
                        : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {b.productName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Mã lô: {b.batchCode} • SL còn: {b.qtyRemaining}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                          expired
                            ? "bg-rose-600 text-white"
                            : soon
                            ? "bg-amber-500 text-white"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {(expired || soon) && <AlertTriangle className="h-3 w-3" />}
                        {b.expiryDate
                          ? expired
                            ? `Quá hạn ${Math.abs(days!)} ngày`
                            : `HSD: ${b.expiryDate} (${days} ngày)`
                          : "Không giới hạn HSD"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NHÀ CUNG CẤP */}
      {subTab === "suppliers" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setOpenSupModal(true)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Thêm nhà cung cấp
            </button>
          </div>
          {suppliers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
              Chưa có nhà cung cấp nào. Bấm &quot;Thêm nhà cung cấp&quot; để lưu
              danh bạ đại lý thức ăn, thuốc thú y, vắc-xin.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {suppliers.map((s) => (
                <div
                  key={s.id}
                  className="card-interactive rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="font-bold text-slate-900 dark:text-white">{s.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{s.phone || "Chưa có SĐT"}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{s.address || "Chưa có địa chỉ"}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LỊCH SỬ NHẬP - XUẤT KHO */}
      {subTab === "logs" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <Filter className="h-4 w-4 text-blue-500" />
            <select
              value={logTypeFilter}
              onChange={(e) => setLogTypeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Tất cả biến động</option>
              <option value="in">Chỉ Nhập kho (+)</option>
              <option value="out">Chỉ Xuất / Bán (-)</option>
            </select>
            <input
              type="date"
              value={logFromDate}
              onChange={(e) => setLogFromDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <span className="text-xs text-slate-400">→</span>
            <input
              type="date"
              value={logToDate}
              onChange={(e) => setLogToDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="space-y-2.5">
            {filteredLogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                Chưa có lịch sử biến động kho khớp bộ lọc.
              </div>
            ) : (
              filteredLogs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {l.productName}
                    </p>
                    <p className="text-slate-500">
                      {l.createdAt} • {l.reason}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 font-extrabold ${
                      l.changeQty > 0
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                    }`}
                  >
                    {l.changeQty > 0 ? `+${l.changeQty}` : l.changeQty}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal Thêm / Sửa Sản phẩm */}
      <SpringModal
        open={openProdModal}
        onClose={() => setOpenProdModal(false)}
        title={editingId ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm Petshop / Thuốc"}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSubmitting(true);
            try {
              await onSaveProduct({
                id: editingId,
                sku: pSku,
                barcode: pBarcode,
                name: pName,
                category: pCat,
                costPrice: Number(pCost) || 0,
                sellPrice: Number(pSell) || 0,
                stockQty: Number(pStock) || 0,
                lowStockThreshold: Number(pLow) || 5,
                unit: pUnit,
              });
              setOpenProdModal(false);
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên sản phẩm *
            </label>
            <input
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mã SKU
              </label>
              <input
                value={pSku}
                onChange={(e) => setPSku(e.target.value)}
                placeholder="FOOD-03"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mã vạch (Barcode)
              </label>
              <input
                value={pBarcode}
                onChange={(e) => setPBarcode(e.target.value)}
                placeholder="893..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Danh mục
              </label>
              <select
                value={pCat}
                onChange={(e) =>
                  setPCat(e.target.value as "food" | "accessory" | "medicine" | "hygiene")
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="food">Thức ăn</option>
                <option value="medicine">Thuốc thú y</option>
                <option value="accessory">Phụ kiện</option>
                <option value="hygiene">Vệ sinh / Sữa tắm</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Đơn vị tính
              </label>
              <input
                value={pUnit}
                onChange={(e) => setPUnit(e.target.value)}
                placeholder="túi, gói, chai, viên..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giá vốn (VNĐ)
              </label>
              <input
                type="number"
                value={pCost}
                onChange={(e) => setPCost(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giá bán (VNĐ)
              </label>
              <input
                type="number"
                value={pSell}
                onChange={(e) => setPSell(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tồn kho hiện tại
              </label>
              <input
                type="number"
                value={pStock}
                onChange={(e) => setPStock(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Cảnh báo khi tồn ≤
              </label>
              <input
                type="number"
                value={pLow}
                onChange={(e) => setPLow(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {submitting ? "Đang lưu..." : "Lưu sản phẩm"}
          </button>
        </form>
      </SpringModal>

      {/* Modal Phiếu Nhập Hàng + Hạn Sử Dụng */}
      <SpringModal
        open={openImportModal}
        onClose={() => setOpenImportModal(false)}
        title="Tạo Phiếu nhập hàng & Theo dõi Hạn sử dụng (Date)"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const targetProd = products.find((p) => p.id === impProductId);
            if (!targetProd) return;
            setSubmitting(true);
            try {
              await onCreateImport({
                supplierId: impSupplierId || undefined,
                productId: targetProd.id,
                currentStock: targetProd.stockQty,
                qty: Number(impQty) || 1,
                costPrice: Number(impCost) || targetProd.costPrice,
                batchCode: impBatch,
                expiryDate: impExpiry || undefined,
                notes: impNotes,
              });
              setOpenImportModal(false);
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chọn sản phẩm nhập
            </label>
            <select
              required
              value={impProductId}
              onChange={(e) => {
                setImpProductId(e.target.value);
                const p = products.find((x) => x.id === e.target.value);
                if (p) setImpCost(String(p.costPrice));
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Hiện còn {p.stockQty} {p.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Nhà cung cấp
            </label>
            <select
              value={impSupplierId}
              onChange={(e) => setImpSupplierId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">— Chọn nhà cung cấp (tùy chọn) —</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số lượng nhập
              </label>
              <input
                type="number"
                required
                min={1}
                value={impQty}
                onChange={(e) => setImpQty(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giá nhập / đơn vị (VNĐ)
              </label>
              <input
                type="number"
                required
                value={impCost}
                onChange={(e) => setImpCost(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mã lô hàng
              </label>
              <input
                value={impBatch}
                onChange={(e) => setImpBatch(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Hạn sử dụng (Date)
              </label>
              <input
                type="date"
                value={impExpiry}
                onChange={(e) => setImpExpiry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {submitting ? "Đang nhập kho..." : "Xác nhận Nhập kho & Lưu lô Date"}
          </button>
        </form>
      </SpringModal>

      {/* Modal Thêm Nhà cung cấp */}
      <SpringModal
        open={openSupModal}
        onClose={() => setOpenSupModal(false)}
        title="Thêm Nhà cung cấp mới"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!supName.trim()) return;
            await onCreateSupplier({
              name: supName,
              phone: supPhone,
              address: supAddr,
            });
            setSupName("");
            setSupPhone("");
            setSupAddr("");
            setOpenSupModal(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên nhà cung cấp *
            </label>
            <input
              required
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="VD: Công ty Thú y Zoetis / Đại lý Royal Canin"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Số điện thoại
            </label>
            <input
              value={supPhone}
              onChange={(e) => setSupPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Địa chỉ
            </label>
            <input
              value={supAddr}
              onChange={(e) => setSupAddr(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Lưu nhà cung cấp
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
