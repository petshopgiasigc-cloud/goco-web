"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Minus,
  Plus,
  Printer,
  Receipt,
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import {
  CashflowEntry,
  Customer,
  InvoiceRecord,
  Product,
  ServiceItem,
  ShopSettings,
} from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";
import MoneyInput from "@/components/ui/MoneyInput";
import SearchableAutocomplete from "@/components/ui/SearchableAutocomplete";

interface EditableInvoiceItem {
  refId?: string;
  itemType: "service" | "product" | "boarding";
  itemName: string;
  qty: number;
  unitPrice: number;
}

interface InvoicesViewProps {
  invoices: InvoiceRecord[];
  customers: Customer[];
  products: Product[];
  services: ServiceItem[];
  cashflowEntries: CashflowEntry[];
  shopSettings: ShopSettings;
  canEdit: boolean;
  canDelete: boolean;
  focusedInvoiceId?: string | null;
  onClearFocusInvoice?: () => void;
  onCreateNewInvoice: () => void;
  onConvertOrderToInvoice: (invoiceId: string) => Promise<void>;
  onUpdateInvoice: (
    invoiceId: string,
    payload: {
      customerId?: string;
      docType: "invoice" | "order";
      serviceTag: "retail" | "medical" | "surgery" | "delivery";
      paymentMethod: "cash" | "transfer" | "card";
      status: "paid" | "unpaid" | "refunded";
      notes?: string;
      discountAmount: number;
      items: EditableInvoiceItem[];
    }
  ) => Promise<void>;
  onDeleteInvoice: (invoiceId: string) => Promise<void>;
  onCopyInvoiceToPos: (invoice: InvoiceRecord) => void;
  onNavigateToCustomer?: (customerId: string) => void;
  onNavigateToCashflow?: (cashflowId: string) => void;
}

const SERVICE_TAG_LABEL: Record<InvoiceRecord["serviceTag"], string> = {
  retail: "Mua hàng",
  medical: "Khám bệnh",
  surgery: "Đặt lịch mổ",
  delivery: "Đặt giao hàng",
};

export default function InvoicesView({
  invoices,
  customers,
  products,
  services,
  cashflowEntries,
  shopSettings,
  canEdit,
  canDelete,
  focusedInvoiceId,
  onClearFocusInvoice,
  onCreateNewInvoice,
  onConvertOrderToInvoice,
  onUpdateInvoice,
  onDeleteInvoice,
  onCopyInvoiceToPos,
  onNavigateToCustomer,
  onNavigateToCashflow,
}: InvoicesViewProps) {
  const toLocalIso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const todayIso = toLocalIso(new Date());
  const [docFilter, setDocFilter] = useState<"all" | "invoice" | "order">("all");
  const [timePreset, setTimePreset] = useState<
    "today" | "yesterday" | "week" | "month" | "all" | "custom"
  >("today");
  const [fromDate, setFromDate] = useState(todayIso);
  const [toDate, setToDate] = useState(todayIso);
  const [search, setSearch] = useState("");

  const applyTimePreset = (
    p: "today" | "yesterday" | "week" | "month" | "all"
  ) => {
    const now = new Date();
    const today = toLocalIso(now);
    setTimePreset(p);
    if (p === "today") {
      setFromDate(today);
      setToDate(today);
    } else if (p === "yesterday") {
      const y = new Date(now);
      y.setDate(now.getDate() - 1);
      const yIso = toLocalIso(y);
      setFromDate(yIso);
      setToDate(yIso);
    } else if (p === "week") {
      const d = new Date(now);
      const day = d.getDay();
      const diff = day === 0 ? 6 : day - 1;
      d.setDate(d.getDate() - diff);
      setFromDate(toLocalIso(d));
      setToDate(today);
    } else if (p === "month") {
      setFromDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
      setToDate(today);
    } else {
      setFromDate("");
      setToDate("");
    }
  };

  const [detailInvoice, setDetailInvoice] = useState<InvoiceRecord | null>(null);
  const [copyTargetInvoice, setCopyTargetInvoice] =
    useState<InvoiceRecord | null>(null);
  const [printInvoice, setPrintInvoice] = useState<InvoiceRecord | null>(null);
  const [printSize, setPrintSize] = useState<"k80" | "a5">("k80");

  // State sửa hóa đơn
  const [editingInvoice, setEditingInvoice] = useState<InvoiceRecord | null>(
    null
  );
  const [editCustomerId, setEditCustomerId] = useState("");
  const [editDocType, setEditDocType] = useState<"invoice" | "order">("invoice");
  const [editServiceTag, setEditServiceTag] =
    useState<InvoiceRecord["serviceTag"]>("retail");
  const [editPaymentMethod, setEditPaymentMethod] =
    useState<InvoiceRecord["paymentMethod"]>("cash");
  const [editStatus, setEditStatus] =
    useState<InvoiceRecord["status"]>("paid");
  const [editDiscount, setEditDiscount] = useState<number>(0);
  const [editNotes, setEditNotes] = useState("");
  const [editItems, setEditItems] = useState<EditableInvoiceItem[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // Tự động mở chi tiết hóa đơn khi điều hướng từ Khách hàng / Sổ quỹ
  useEffect(() => {
    if (!focusedInvoiceId) return;
    const found = invoices.find((i) => i.id === focusedInvoiceId);
    if (found) {
      setDetailInvoice(found);
      onClearFocusInvoice?.();
    }
  }, [focusedInvoiceId, invoices, onClearFocusInvoice]);

  const cashflowByInvoice = new Map(
    cashflowEntries
      .filter((cf) => Boolean(cf.invoiceId))
      .map((cf) => [cf.invoiceId!, cf])
  );

  const openEditModal = (inv: InvoiceRecord) => {
    setEditingInvoice(inv);
    setEditCustomerId(inv.customerId ?? "");
    setEditDocType(inv.docType);
    setEditServiceTag(inv.serviceTag);
    setEditPaymentMethod(inv.paymentMethod);
    setEditStatus(inv.status);
    setEditDiscount(inv.discountAmount);
    setEditNotes(inv.notes ?? "");
    setEditItems(
      inv.items.map((it) => ({
        refId: it.refId,
        itemType: it.itemType,
        itemName: it.itemName,
        qty: it.qty,
        unitPrice: it.unitPrice,
      }))
    );
  };

  const editSubtotal = editItems.reduce(
    (s, it) => s + it.unitPrice * it.qty,
    0
  );
  const editTotal = Math.max(0, editSubtotal - Math.min(editSubtotal, editDiscount));

  const catalogOptions = [
    ...services.map((s) => ({
      id: `svc::${s.id}`,
      label: s.name,
      subLabel: `Dịch vụ • ${formatVnd(s.price)}`,
      badge: "DV",
      searchKeywords: s.name,
    })),
    ...products.map((p) => ({
      id: `prod::${p.id}`,
      label: p.name,
      subLabel: `SKU: ${p.sku} • Tồn: ${p.stockQty} • ${formatVnd(p.sellPrice)}`,
      badge: "SP",
      searchKeywords: `${p.sku} ${p.barcode ?? ""}`,
    })),
  ];

  const customerPhoneMap = new Map(
    customers.map((c) => [c.id, c.phone.replace(/\s+/g, "").toLowerCase()])
  );

  const filtered = invoices.filter((inv) => {
    if (docFilter !== "all" && inv.docType !== docFilter) return false;
    if (fromDate && inv.createdDateIso < fromDate) return false;
    if (toDate && inv.createdDateIso > toDate) return false;
    const q = search.trim().toLowerCase();
    if (q) {
      const qNoSpace = q.replace(/\s+/g, "");
      const cusPhone = inv.customerId
        ? customerPhoneMap.get(inv.customerId) ?? ""
        : "";
      const matchCode = inv.invoiceCode.toLowerCase().includes(q);
      const matchName = inv.customerName.toLowerCase().includes(q);
      const matchPhone = cusPhone.includes(qNoSpace);
      const matchItem = inv.items.some((it) =>
        it.itemName.toLowerCase().includes(q)
      );
      if (!matchCode && !matchName && !matchPhone && !matchItem) return false;
    }
    return true;
  });

  const exportCsv = () => {
    const headers = [
      "Mã đơn",
      "Loại",
      "Tag",
      "Ngày",
      "Khách hàng",
      "Tổng tiền",
      "Thanh toán",
      "Trạng thái",
    ];
    const rows = filtered.map((i) => [
      i.invoiceCode,
      i.docType === "order" ? "Đơn đặt hàng" : "Hóa đơn",
      SERVICE_TAG_LABEL[i.serviceTag],
      i.createdAt,
      i.customerName,
      i.totalAmount,
      i.paymentMethod,
      i.status === "paid" ? "Đã thanh toán" : "Chưa thanh toán",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gocopet-hoa-don-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Hóa đơn & Đơn đặt hàng / Lịch mổ
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Quản lý riêng hóa đơn đã xuất và các đơn khách đặt giao hàng hoặc
            đặt lịch phẫu thuật.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            onClick={onCreateNewInvoice}
            className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Tạo hóa đơn mới
          </button>
          <button
            onClick={exportCsv}
            className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-4 w-4 text-emerald-600" />
            Xuất Excel
          </button>
        </div>
      </div>

      {/* Bộ lọc gọn: Tìm sản phẩm / tên khách / SĐT + Thời gian (mặc định Hôm nay) */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Chọn nhanh thời gian */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: "today", label: "Hôm nay" },
              { id: "yesterday", label: "Hôm qua" },
              { id: "week", label: "Tuần này" },
              { id: "month", label: "Tháng này" },
              { id: "all", label: "Tất cả" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  applyTimePreset(
                    p.id as "today" | "yesterday" | "week" | "month" | "all"
                  )
                }
                className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  timePreset === p.id
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Chuyển nhanh Hóa đơn / Đơn đặt */}
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
            {[
              { id: "all", label: "Tất cả" },
              { id: "invoice", label: "Hóa đơn" },
              { id: "order", label: "Đơn đặt" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDocFilter(t.id as typeof docFilter)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  docFilter === t.id
                    ? "bg-white text-blue-600 shadow-2xs dark:bg-slate-700 dark:text-blue-300"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Tìm sản phẩm, tên khách, SĐT hoặc mã đơn
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Gõ tên sản phẩm, tên khách, SĐT, mã đơn..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Từ ngày
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setTimePreset("custom");
              }}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Đến ngày
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setTimePreset("custom");
              }}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Danh sách đơn */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
            Chưa có hóa đơn / đơn đặt hàng nào khớp bộ lọc.
          </div>
        ) : (
          filtered.map((inv) => (
            <div
              key={inv.id}
              className="card-interactive flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                    {inv.docType === "order" ? (
                      <ClipboardList className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Receipt className="h-4 w-4 text-blue-500" />
                    )}
                    {inv.invoiceCode}
                  </span>
                  <span className="whitespace-nowrap rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {SERVICE_TAG_LABEL[inv.serviceTag]}
                  </span>
                  <span
                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      inv.status === "paid"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    }`}
                  >
                    {inv.status === "paid"
                      ? "Đã thanh toán"
                      : inv.docType === "order"
                      ? "Đơn đặt chờ xử lý"
                      : "Ghi nợ"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>{inv.createdAt} •</span>
                  {inv.customerId && onNavigateToCustomer ? (
                    <button
                      type="button"
                      onClick={() => onNavigateToCustomer(inv.customerId!)}
                      className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      <User className="h-3 w-3" />
                      {inv.customerName}
                      <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                    </button>
                  ) : (
                    <strong>{inv.customerName}</strong>
                  )}
                  {cashflowByInvoice.has(inv.id) && onNavigateToCashflow && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateToCashflow(cashflowByInvoice.get(inv.id)!.id)
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <Wallet className="h-3 w-3" />
                      Phiếu thu Sổ quỹ
                    </button>
                  )}
                </div>
                <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                  {inv.items.map((i) => `${i.itemName} (x${i.qty})`).join(" • ")}
                </p>
                {inv.notes && (
                  <p className="text-[11px] italic text-slate-500">
                    Ghi chú: {inv.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                <span className="whitespace-nowrap text-base font-extrabold text-blue-600 dark:text-blue-400">
                  {formatVnd(inv.totalAmount)}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setDetailInvoice(inv)}
                    className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Chi tiết
                  </button>
                  <button
                    onClick={() => setCopyTargetInvoice(inv)}
                    title="Sao chép sang POS để tính tiền tiếp (VD: bé chích liên tục)"
                    className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/60 dark:text-violet-300"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Sao chép
                  </button>
                  {canEdit && (
                    <button
                      onClick={() => openEditModal(inv)}
                      className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                      Sửa
                    </button>
                  )}
                  {inv.docType === "order" && (
                    <button
                      onClick={() => onConvertOrderToInvoice(inv.id)}
                      className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Chuyển HĐ
                    </button>
                  )}
                  <button
                    onClick={() => setPrintInvoice(inv)}
                    className="btn-press inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    In
                  </button>
                  {canDelete && (
                    <button
                      onClick={async () => {
                        if (
                          window.confirm(
                            `Xóa hóa đơn ${inv.invoiceCode}? Hệ thống sẽ tự hoàn tồn kho và xóa phiếu thu liên kết trên Sổ quỹ.`
                          )
                        ) {
                          await onDeleteInvoice(inv.id);
                        }
                      }}
                      title="Xóa hóa đơn"
                      className="btn-press inline-flex items-center justify-center rounded-xl border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Xem chi tiết đầy đủ Hóa đơn / Đơn đặt */}
      <SpringModal
        open={Boolean(detailInvoice)}
        onClose={() => setDetailInvoice(null)}
        title={
          detailInvoice
            ? `Chi tiết ${
                detailInvoice.docType === "order" ? "Đơn đặt hàng" : "Hóa đơn"
              } ${detailInvoice.invoiceCode}`
            : ""
        }
      >
        {detailInvoice && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <div>
                <p className="text-slate-500">Khách hàng</p>
                {detailInvoice.customerId && onNavigateToCustomer ? (
                  <button
                    type="button"
                    onClick={() => {
                      const cid = detailInvoice.customerId!;
                      setDetailInvoice(null);
                      onNavigateToCustomer(cid);
                    }}
                    className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {detailInvoice.customerName}
                    <ExternalLink className="h-3 w-3" />
                  </button>
                ) : (
                  <p className="font-bold text-slate-900 dark:text-white">
                    {detailInvoice.customerName}
                  </p>
                )}
              </div>
              <div>
                <p className="text-slate-500">Ngày lập</p>
                <p className="font-bold text-slate-900 dark:text-white">
                  {detailInvoice.createdAt}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Phân loại</p>
                <p className="font-bold text-blue-600 dark:text-blue-400">
                  {SERVICE_TAG_LABEL[detailInvoice.serviceTag]}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Hình thức thanh toán</p>
                <p className="font-bold uppercase text-slate-900 dark:text-white">
                  {detailInvoice.paymentMethod === "transfer"
                    ? "VietQR / CK"
                    : detailInvoice.paymentMethod === "card"
                    ? "Quẹt thẻ"
                    : "Tiền mặt"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-bold text-slate-700 dark:text-slate-300">
                Danh sách sản phẩm & dịch vụ ({detailInvoice.items.length})
              </p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                {detailInvoice.items.map((it, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {it.itemName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatVnd(it.unitPrice)} x {it.qty}
                      </p>
                    </div>
                    <span className="whitespace-nowrap font-bold text-slate-900 dark:text-white">
                      {formatVnd(it.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {detailInvoice.notes && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <strong>Ghi chú:</strong> {detailInvoice.notes}
              </div>
            )}

            <div className="space-y-1 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500">Tạm tính</span>
                <span>{formatVnd(detailInvoice.subtotal)}</span>
              </div>
              {detailInvoice.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Giảm giá</span>
                  <span>-{formatVnd(detailInvoice.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-blue-600 dark:text-blue-400">
                <span>Tổng cộng</span>
                <span>{formatVnd(detailInvoice.totalAmount)}</span>
              </div>
            </div>

            {/* Liên kết Sổ Quỹ nếu đã tạo phiếu thu */}
            {cashflowByInvoice.has(detailInvoice.id) && onNavigateToCashflow && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs dark:border-emerald-900 dark:bg-emerald-950/30">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  <Wallet className="h-4 w-4" />
                  Đã ghi nhận Phiếu Thu trên Sổ Quỹ
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const cfId = cashflowByInvoice.get(detailInvoice.id)!.id;
                    setDetailInvoice(null);
                    onNavigateToCashflow(cfId);
                  }}
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                >
                  Xem phiếu thu
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const inv = detailInvoice;
                  setDetailInvoice(null);
                  setCopyTargetInvoice(inv);
                }}
                className="btn-press inline-flex items-center justify-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300"
              >
                <Copy className="h-3.5 w-3.5" />
                Sao chép HĐ
              </button>
              {canEdit && (
                <button
                  onClick={() => {
                    const inv = detailInvoice;
                    setDetailInvoice(null);
                    openEditModal(inv);
                  }}
                  className="btn-press inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                  Sửa HĐ
                </button>
              )}
              {detailInvoice.docType === "order" && (
                <button
                  onClick={async () => {
                    await onConvertOrderToInvoice(detailInvoice.id);
                    setDetailInvoice(null);
                  }}
                  className="btn-press flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Chuyển thành Hóa đơn đã thu
                </button>
              )}
              <button
                onClick={() => {
                  const inv = detailInvoice;
                  setDetailInvoice(null);
                  setPrintInvoice(inv);
                }}
                className="btn-press flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Mở giao diện In bill
              </button>
            </div>
          </div>
        )}
      </SpringModal>

      {/* Modal Xác nhận Sao chép Hóa đơn → chuyển sang POS Bán hàng */}
      <SpringModal
        open={Boolean(copyTargetInvoice)}
        onClose={() => setCopyTargetInvoice(null)}
        title="Sao chép tạo hóa đơn mới"
      >
        {copyTargetInvoice && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3.5 text-violet-950 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-100">
              <p className="font-bold">
                Tạo hóa đơn mới giống hóa đơn {copyTargetInvoice.invoiceCode}?
              </p>
              <p className="mt-1 text-[11px] opacity-85">
                Hệ thống sẽ mở trang <strong>POS Bán hàng</strong> với đầy đủ
                thông tin khách hàng và danh sách thuốc/dịch vụ/hàng hóa tương
                tự. Bạn có thể bấm thanh toán ngay hoặc thêm sản phẩm mới nếu
                khách mua thêm.
              </p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="font-bold text-slate-800 dark:text-slate-100">
                Khách hàng: {copyTargetInvoice.customerName}
              </p>
              <div className="max-h-40 space-y-1 overflow-y-auto border-t border-slate-100 pt-2 dark:border-slate-800">
                {copyTargetInvoice.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300"
                  >
                    <span className="truncate">
                      • {it.itemName} <strong>x{it.qty}</strong>
                    </span>
                    <span className="whitespace-nowrap font-semibold">
                      {formatVnd(it.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 font-extrabold text-blue-600 dark:border-slate-800 dark:text-blue-400">
                <span>Tổng dự kiến:</span>
                <span>{formatVnd(copyTargetInvoice.subtotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCopyTargetInvoice(null)}
                className="btn-press rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = copyTargetInvoice;
                  setCopyTargetInvoice(null);
                  onCopyInvoiceToPos(target);
                }}
                className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 py-2.5 text-xs font-bold text-white hover:bg-violet-700"
              >
                <Copy className="h-3.5 w-3.5" />
                Đồng ý, sang POS
              </button>
            </div>
          </div>
        )}
      </SpringModal>

      {/* Modal Sửa Hóa đơn */}
      <SpringModal
        open={Boolean(editingInvoice)}
        onClose={() => setEditingInvoice(null)}
        title={
          editingInvoice
            ? `Chỉnh sửa Hóa đơn ${editingInvoice.invoiceCode}`
            : ""
        }
      >
        {editingInvoice && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editItems.length === 0) return;
              setSavingEdit(true);
              try {
                await onUpdateInvoice(editingInvoice.id, {
                  customerId: editCustomerId || undefined,
                  docType: editDocType,
                  serviceTag: editServiceTag,
                  paymentMethod: editPaymentMethod,
                  status: editStatus,
                  notes: editNotes,
                  discountAmount: editDiscount,
                  items: editItems,
                });
                setEditingInvoice(null);
              } finally {
                setSavingEdit(false);
              }
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Khách hàng (để trống = Khách lẻ)
              </label>
              <select
                value={editCustomerId}
                onChange={(e) => setEditCustomerId(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Khách lẻ</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} — {c.phone}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                  Loại chứng từ
                </label>
                <select
                  value={editDocType}
                  onChange={(e) =>
                    setEditDocType(e.target.value as "invoice" | "order")
                  }
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="invoice">Hóa đơn</option>
                  <option value="order">Đơn đặt hàng / Lịch mổ</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                  Phân loại
                </label>
                <select
                  value={editServiceTag}
                  onChange={(e) =>
                    setEditServiceTag(
                      e.target.value as InvoiceRecord["serviceTag"]
                    )
                  }
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="retail">Mua hàng</option>
                  <option value="medical">Khám bệnh</option>
                  <option value="delivery">Đặt giao hàng</option>
                  <option value="surgery">Đặt lịch mổ</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                  Thanh toán
                </label>
                <select
                  value={editPaymentMethod}
                  onChange={(e) =>
                    setEditPaymentMethod(
                      e.target.value as InvoiceRecord["paymentMethod"]
                    )
                  }
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="cash">Tiền mặt</option>
                  <option value="transfer">Chuyển khoản / VietQR</option>
                  <option value="card">Quẹt thẻ</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                  Trạng thái
                </label>
                <select
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as InvoiceRecord["status"])
                  }
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="paid">Đã thanh toán (tự lưu Sổ quỹ)</option>
                  <option value="unpaid">Chưa thanh toán / Ghi nợ</option>
                  <option value="refunded">Đã hoàn tiền</option>
                </select>
              </div>
            </div>

            {/* Thêm sản phẩm / dịch vụ vào hóa đơn đang sửa */}
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Thêm sản phẩm / dịch vụ vào hóa đơn
              </label>
              <SearchableAutocomplete
                options={catalogOptions}
                value=""
                onChange={(picked) => {
                  if (!picked) return;
                  if (picked.startsWith("svc::")) {
                    const id = picked.slice(5);
                    const svc = services.find((s) => s.id === id);
                    if (!svc) return;
                    setEditItems((prev) => [
                      ...prev,
                      {
                        refId: svc.id,
                        itemType: "service",
                        itemName: svc.name,
                        qty: 1,
                        unitPrice: svc.price,
                      },
                    ]);
                  } else if (picked.startsWith("prod::")) {
                    const id = picked.slice(6);
                    const prod = products.find((p) => p.id === id);
                    if (!prod) return;
                    setEditItems((prev) => [
                      ...prev,
                      {
                        refId: prod.id,
                        itemType: "product",
                        itemName: prod.name,
                        qty: 1,
                        unitPrice: prod.sellPrice,
                      },
                    ]);
                  }
                }}
                placeholder="Gõ tên sản phẩm hoặc dịch vụ để thêm..."
              />
            </div>

            {/* Danh sách dòng hàng */}
            <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              {editItems.map((it, idx) => (
                <div
                  key={`${it.itemName}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800/70"
                >
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-900 dark:text-white">
                    {it.itemName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <MoneyInput
                      value={it.unitPrice}
                      onValueChange={(val) =>
                        setEditItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, unitPrice: val } : row
                          )
                        )
                      }
                      className="h-7 w-24 rounded-lg border border-slate-200 bg-white px-2 text-right text-xs font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditItems((prev) =>
                          prev
                            .map((row, i) =>
                              i === idx ? { ...row, qty: row.qty - 1 } : row
                            )
                            .filter((r) => r.qty > 0)
                        )
                      }
                      className="rounded-md bg-slate-200 p-1 hover:bg-slate-300 dark:bg-slate-700"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center font-bold">{it.qty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, qty: row.qty + 1 } : row
                          )
                        )
                      }
                      className="rounded-md bg-slate-200 p-1 hover:bg-slate-300 dark:bg-slate-700"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
              {editItems.length === 0 && (
                <p className="py-3 text-center text-slate-400">
                  Cần ít nhất 1 sản phẩm hoặc dịch vụ.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                  Giảm giá (VNĐ)
                </label>
                <MoneyInput
                  value={editDiscount}
                  onValueChange={setEditDiscount}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-right text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="flex flex-col justify-end rounded-xl bg-blue-50 px-3 py-1.5 text-right dark:bg-blue-950/40">
                <span className="text-[10px] text-slate-500">Tổng sau sửa</span>
                <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                  {formatVnd(editTotal)}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Ghi chú
              </label>
              <input
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Ghi chú hóa đơn..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingEdit || editItems.length === 0}
              className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {savingEdit ? "Đang lưu..." : "Lưu thay đổi & đồng bộ Sổ quỹ"}
            </button>
          </form>
        )}
      </SpringModal>

      {/* Modal In Hóa đơn K80 / A5 */}
      <SpringModal
        open={Boolean(printInvoice)}
        onClose={() => setPrintInvoice(null)}
        title="Xem trước & In Hóa đơn"
      >
        {printInvoice && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 p-1 dark:border-slate-700">
                <button
                  onClick={() => setPrintSize("k80")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    printSize === "k80"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Khổ K80
                </button>
                <button
                  onClick={() => setPrintSize("a5")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    printSize === "a5"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Khổ A5
                </button>
              </div>
              <button
                onClick={() => window.print()}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Printer className="h-4 w-4" />
                In ngay
              </button>
            </div>

            <div
              id="gocopet-print-receipt"
              className={`mx-auto rounded-xl border border-slate-200 bg-white p-5 text-slate-900 ${
                printSize === "k80" ? "max-w-[320px] text-xs" : "w-full text-sm"
              }`}
            >
              <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                <p className="font-extrabold uppercase">
                  {shopSettings.shopName}
                </p>
                <p className="text-[11px] text-slate-600">
                  {shopSettings.address} • {shopSettings.phone}
                </p>
                <p className="mt-2 font-bold">
                  {printInvoice.docType === "order"
                    ? "PHIẾU ĐẶT HÀNG / ĐẶT LỊCH"
                    : "HÓA ĐƠN THANH TOÁN"}{" "}
                  ({printInvoice.invoiceCode})
                </p>
                <p className="text-[11px] text-slate-500">
                  Ngày: {printInvoice.createdAt} • Khách:{" "}
                  {printInvoice.customerName}
                </p>
              </div>
              <div className="my-3 space-y-1.5 border-b border-dashed border-slate-300 pb-3">
                {printInvoice.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span>
                      {it.itemName} (x{it.qty})
                    </span>
                    <span className="whitespace-nowrap font-semibold">
                      {formatVnd(it.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Tạm tính:</span>
                  <span>{formatVnd(printInvoice.subtotal)}</span>
                </div>
                {printInvoice.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span>Giảm giá:</span>
                    <span>-{formatVnd(printInvoice.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold">
                  <span>TỔNG CỘNG:</span>
                  <span>{formatVnd(printInvoice.totalAmount)}</span>
                </div>
              </div>
              <p className="mt-4 text-center text-[11px] italic text-slate-500">
                Cảm ơn quý khách & chúc các bé luôn khỏe mạnh! 🐾
              </p>
            </div>
          </div>
        )}
      </SpringModal>
    </div>
  );
}
