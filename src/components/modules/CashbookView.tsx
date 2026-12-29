"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  Receipt,
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import { CashflowEntry, InvoiceRecord } from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";
import MoneyInput from "@/components/ui/MoneyInput";

interface CashbookViewProps {
  cashflowEntries: CashflowEntry[];
  invoices: InvoiceRecord[];
  canEdit: boolean;
  canDelete: boolean;
  onCreateCashflow: (payload: {
    entryType: "income" | "expense";
    category: string;
    amount: number;
    description: string;
    entryDate: string;
  }) => Promise<void>;
  onUpdateCashflow: (
    id: string,
    payload: {
      entryType: "income" | "expense";
      category: string;
      amount: number;
      description: string;
      entryDate: string;
    }
  ) => Promise<void>;
  onDeleteCashflow: (id: string) => Promise<void>;
  focusedCashflowId?: string | null;
  onClearFocusCashflow?: () => void;
  onNavigateToInvoice?: (invoiceId: string) => void;
  onNavigateToCustomer?: (customerId: string) => void;
}

const CATEGORIES = [
  { id: "sales", label: "Thu bán hàng / dịch vụ" },
  { id: "inventory", label: "Chi nhập hàng Petshop / Thuốc" },
  { id: "rent", label: "Chi thuê mặt bằng" },
  { id: "utilities", label: "Chi điện, nước, internet" },
  { id: "ads", label: "Chi quảng cáo (FB/TikTok/Zalo)" },
  { id: "salary", label: "Chi lương & thưởng nhân viên" },
  { id: "other", label: "Thu / Chi khác" },
];

export default function CashbookView({
  cashflowEntries,
  invoices,
  canEdit,
  canDelete,
  onCreateCashflow,
  onUpdateCashflow,
  onDeleteCashflow,
  focusedCashflowId,
  onClearFocusCashflow,
  onNavigateToInvoice,
  onNavigateToCustomer,
}: CashbookViewProps) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [detailEntry, setDetailEntry] = useState<CashflowEntry | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openModal, setOpenModal] = useState(false);
  const [entryType, setEntryType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("rent");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [entryDate, setEntryDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    if (!focusedCashflowId) return;
    const found = cashflowEntries.find((c) => c.id === focusedCashflowId);
    if (found) {
      setDetailEntry(found);
      onClearFocusCashflow?.();
    }
  }, [focusedCashflowId, cashflowEntries, onClearFocusCashflow]);

  const filtered = cashflowEntries.filter((e) => {
    if (typeFilter !== "all" && e.entryType !== typeFilter) return false;
    if (catFilter !== "all" && e.category !== catFilter) return false;
    if (fromDate && e.entryDateIso < fromDate) return false;
    if (toDate && e.entryDateIso > toDate) return false;
    return true;
  });

  // Tránh cộng trùng: các hóa đơn đã thanh toán đã được lưu thành Phiếu Thu trên cashflow_entries
  const linkedInvoiceIds = new Set(
    cashflowEntries.map((e) => e.invoiceId).filter(Boolean)
  );
  const legacyUnlinkedPosIncome = invoices
    .filter((i) => i.status === "paid" && !linkedInvoiceIds.has(i.id))
    .reduce((s, i) => s + i.totalAmount, 0);
  const cashflowIncome = filtered
    .filter((e) => e.entryType === "income")
    .reduce((s, e) => s + e.amount, 0);
  const totalExpense = filtered
    .filter((e) => e.entryType === "expense")
    .reduce((s, e) => s + e.amount, 0);
  const totalIncome = cashflowIncome + legacyUnlinkedPosIncome;
  const balance = totalIncome - totalExpense;

  const exportCsv = () => {
    const rows = [
      ["Ngày", "Loại", "Khoản mục", "Số tiền", "Ghi chú"],
      ...filtered.map((e) => [
        e.entryDate,
        e.entryType === "income" ? "Phiếu Thu" : "Phiếu Chi",
        CATEGORIES.find((c) => c.id === e.category)?.label ?? e.category,
        e.amount,
        e.description,
      ]),
    ]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    const blob = new Blob(["\uFEFF" + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gocopet-so-quy-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Sổ Quỹ & Phiếu Thu - Chi
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Lập phiếu thu/chi hằng ngày và theo dõi tồn quỹ tiền mặt của cửa
            hàng.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2">
          <button
            onClick={exportCsv}
            className="btn-press inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:px-3.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            onClick={() => {
              setEditingId(null);
              setEntryType("income");
              setCategory("sales");
              setOpenModal(true);
            }}
            className="btn-press inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 sm:px-3.5"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>Phiếu Thu</span>
          </button>
          <button
            onClick={() => {
              setEditingId(null);
              setEntryType("expense");
              setCategory("rent");
              setOpenModal(true);
            }}
            className="btn-press inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-rose-600 px-2.5 text-xs font-bold text-white hover:bg-rose-700 sm:px-3.5"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>Phiếu Chi</span>
          </button>
        </div>
      </div>

      {/* 3 thẻ tổng hợp quỹ */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Tổng Thu (Hóa đơn + Phiếu thu)</p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            +{formatVnd(totalIncome)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Tổng Chi cửa hàng</p>
          <p className="mt-1.5 text-xl font-extrabold text-rose-600 dark:text-rose-400">
            -{formatVnd(totalExpense)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Wallet className="h-3.5 w-3.5 text-blue-500" />
            Tồn quỹ hiện tại
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-blue-600 dark:text-blue-400">
            {formatVnd(balance)}
          </p>
        </div>
      </div>

      {/* Bộ lọc gọn trên Mobile — 1 cột tránh chồng ô ngày */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Loại phiếu
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Tất cả Thu & Chi</option>
            <option value="income">Chỉ Phiếu Thu (+)</option>
            <option value="expense">Chỉ Phiếu Chi (-)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Khoản mục
          </label>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Mọi khoản mục</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Lọc từ ngày
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Đến ngày
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Danh sách phiếu */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
            Chưa có phiếu thu/chi nào. Bấm &quot;Lập Phiếu Thu&quot; hoặc
            &quot;Lập Phiếu Chi&quot; ở trên để ghi nhận.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex min-w-0 items-center gap-3">
                {item.entryType === "income" ? (
                  <ArrowUpCircle className="h-5 w-5 shrink-0 text-emerald-500" />
                ) : (
                  <ArrowDownCircle className="h-5 w-5 shrink-0 text-rose-500" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 dark:text-white">
                    {CATEGORIES.find((c) => c.id === item.category)?.label ??
                      item.category}
                  </p>
                  <p className="truncate text-slate-500">
                    {item.entryDate}
                    {item.description ? ` • ${item.description}` : ""}
                  </p>
                  {(item.invoiceId || item.customerId) && (
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {item.invoiceId && onNavigateToInvoice && (
                        <button
                          type="button"
                          onClick={() => onNavigateToInvoice(item.invoiceId!)}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                        >
                          <Receipt className="h-2.5 w-2.5" />
                          HĐ {item.invoiceCode ?? "Chi tiết"}
                          <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                        </button>
                      )}
                      {item.customerId && onNavigateToCustomer && (
                        <button
                          type="button"
                          onClick={() => onNavigateToCustomer(item.customerId!)}
                          className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700 hover:bg-violet-100 dark:bg-violet-950/60 dark:text-violet-300"
                        >
                          <User className="h-2.5 w-2.5" />
                          {item.customerName ?? "Khách hàng"}
                          <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`whitespace-nowrap text-sm font-extrabold ${
                    item.entryType === "income"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {item.entryType === "income" ? "+" : "-"}
                  {formatVnd(item.amount)}
                </span>
                <button
                  onClick={() => setDetailEntry(item)}
                  title="Xem chi tiết phiếu"
                  className="rounded-lg border border-slate-200 p-1.5 text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                {canEdit && (
                  <button
                    onClick={() => {
                      setEditingId(item.id);
                      setEntryType(item.entryType);
                      setCategory(item.category);
                      setAmount(String(item.amount));
                      setDescription(item.description);
                      setEntryDate(item.entryDateIso);
                      setOpenModal(true);
                    }}
                    title="Sửa phiếu"
                    className="rounded-lg p-1 text-slate-400 hover:text-blue-600"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                )}
                {canDelete && (
                  <button
                    onClick={() => onDeleteCashflow(item.id)}
                    className="rounded-lg p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal xem chi tiết Phiếu Thu / Chi */}
      <SpringModal
        open={Boolean(detailEntry)}
        onClose={() => setDetailEntry(null)}
        title={
          detailEntry?.entryType === "income"
            ? "Chi tiết Phiếu Thu (+)"
            : "Chi tiết Phiếu Chi (-)"
        }
      >
        {detailEntry && (
          <div className="space-y-3 text-sm">
            <div className="rounded-2xl bg-slate-50 p-4 text-center dark:bg-slate-800/70">
              <p className="text-xs text-slate-500">Số tiền ghi nhận</p>
              <p
                className={`mt-1 text-2xl font-extrabold ${
                  detailEntry.entryType === "income"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {detailEntry.entryType === "income" ? "+" : "-"}
                {formatVnd(detailEntry.amount)}
              </p>
            </div>
            <div className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Ngày lập phiếu:</span>
                <span className="font-bold">{detailEntry.entryDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Khoản mục:</span>
                <span className="font-bold">
                  {CATEGORIES.find((c) => c.id === detailEntry.category)
                    ?.label ?? detailEntry.category}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                <p className="text-slate-500">Diễn giải / Ghi chú:</p>
                <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                  {detailEntry.description || "Không có ghi chú thêm"}
                </p>
              </div>
              {(detailEntry.invoiceId || detailEntry.customerId) && (
                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  {detailEntry.invoiceId && onNavigateToInvoice && (
                    <button
                      type="button"
                      onClick={() => {
                        const invId = detailEntry.invoiceId!;
                        setDetailEntry(null);
                        onNavigateToInvoice(invId);
                      }}
                      className="btn-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      Mở Hóa đơn {detailEntry.invoiceCode ?? ""}
                    </button>
                  )}
                  {detailEntry.customerId && onNavigateToCustomer && (
                    <button
                      type="button"
                      onClick={() => {
                        const cid = detailEntry.customerId!;
                        setDetailEntry(null);
                        onNavigateToCustomer(cid);
                      }}
                      className="btn-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300"
                    >
                      <User className="h-3.5 w-3.5" />
                      Hồ sơ {detailEntry.customerName ?? "Khách"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </SpringModal>

      {/* Modal lập / sửa phiếu */}
      <SpringModal
        open={openModal}
        onClose={() => {
          setEditingId(null);
          setOpenModal(false);
        }}
        title={
          editingId
            ? "Chỉnh sửa Phiếu Thu / Chi"
            : entryType === "income"
            ? "Lập Phiếu Thu mới (+)"
            : "Lập Phiếu Chi mới (-)"
        }
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!amount) return;
            const payload = {
              entryType,
              category,
              amount: Number(amount) || 0,
              description,
              entryDate,
            };
            if (editingId) {
              await onUpdateCashflow(editingId, payload);
            } else {
              await onCreateCashflow(payload);
            }
            setEditingId(null);
            setAmount("");
            setDescription("");
            setOpenModal(false);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEntryType("income")}
              className={`rounded-xl border py-2 text-xs font-bold ${
                entryType === "income"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              Phiếu Thu (+)
            </button>
            <button
              type="button"
              onClick={() => setEntryType("expense")}
              className={`rounded-xl border py-2 text-xs font-bold ${
                entryType === "expense"
                  ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              Phiếu Chi (-)
            </button>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Khoản mục
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số tiền (VNĐ) *
              </label>
              <MoneyInput
                required
                allowEmptyZero
                value={Number(amount) || 0}
                onValueChange={(val) => setAmount(val ? String(val) : "")}
                placeholder="500.000"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ngày lập phiếu
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Nội dung / Diễn giải
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="VD: Trả tiền điện nước tháng 12..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Lưu vào Sổ Quỹ
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
