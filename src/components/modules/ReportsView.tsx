"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Calculator,
  Download,
  Filter,
  Plus,
  Printer,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import {
  Appointment,
  CashflowEntry,
  InvoiceRecord,
  Product,
  StaffMember,
} from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface ReportsViewProps {
  invoices: InvoiceRecord[];
  products: Product[];
  appointments: Appointment[];
  staff: StaffMember[];
  cashflowEntries: CashflowEntry[];
  onCreateCashflow: (payload: {
    entryType: "income" | "expense";
    category: string;
    amount: number;
    description: string;
    entryDate: string;
  }) => Promise<void>;
  onDeleteCashflow: (id: string) => Promise<void>;
  onUpdateStaffComp: (
    staffId: string,
    baseSalary: number,
    commissionRate: number
  ) => Promise<void>;
}

function downloadExcelCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvBody = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\r\n");
  // UTF-8 BOM để mở bằng Excel tiếng Việt không bị lỗi dấu
  const blob = new Blob(["\uFEFF" + csvBody], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const CASHFLOW_CATEGORIES = [
  { id: "sales", label: "Doanh thu bán hàng / dịch vụ" },
  { id: "inventory", label: "Nhập hàng Petshop / Thuốc" },
  { id: "rent", label: "Tiền thuê mặt bằng" },
  { id: "utilities", label: "Điện, nước, internet" },
  { id: "ads", label: "Chi phí Quảng cáo (FB/TikTok/Zalo)" },
  { id: "salary", label: "Chi lương & thưởng nhân viên" },
  { id: "other", label: "Thu / Chi khác" },
];

export default function ReportsView({
  invoices,
  products,
  appointments,
  staff,
  cashflowEntries,
  onCreateCashflow,
  onDeleteCashflow,
  onUpdateStaffComp,
}: ReportsViewProps) {
  const [subTab, setSubTab] = useState<
    "overview" | "cashflow" | "payroll" | "shift"
  >("overview");

  // Cashflow filters & modal
  const [cfTypeFilter, setCfTypeFilter] = useState("all");
  const [cfCatFilter, setCfCatFilter] = useState("all");
  const [cfFromDate, setCfFromDate] = useState("");
  const [cfToDate, setCfToDate] = useState("");
  const [openCfModal, setOpenCfModal] = useState(false);
  const [cfType, setCfType] = useState<"income" | "expense">("expense");
  const [cfCat, setCfCat] = useState("rent");
  const [cfAmount, setCfAmount] = useState("");
  const [cfDesc, setCfDesc] = useState("");
  const [cfDate, setCfDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  // Staff payroll edit modal
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [draftBaseSalary, setDraftBaseSalary] = useState("7000000");
  const [draftCommRate, setDraftCommRate] = useState("10");

  // Shift close date
  const [shiftDate, setShiftDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  // Tính biểu đồ Thu - Chi thực tế theo tháng từ dữ liệu Supabase
  const monthlyMap = new Map<
    string,
    { month: string; revenueMillion: number; expenseMillion: number }
  >();
  for (const inv of invoices) {
    if (inv.status !== "paid") continue;
    const mk = inv.createdDateIso.slice(0, 7);
    const cur = monthlyMap.get(mk) ?? {
      month: mk,
      revenueMillion: 0,
      expenseMillion: 0,
    };
    cur.revenueMillion = Number(
      (cur.revenueMillion + inv.totalAmount / 1000000).toFixed(2)
    );
    monthlyMap.set(mk, cur);
  }
  for (const cf of cashflowEntries) {
    const mk = cf.entryDateIso.slice(0, 7);
    const cur = monthlyMap.get(mk) ?? {
      month: mk,
      revenueMillion: 0,
      expenseMillion: 0,
    };
    if (cf.entryType === "income" && !cf.invoiceId) {
      cur.revenueMillion = Number(
        (cur.revenueMillion + cf.amount / 1000000).toFixed(2)
      );
    } else if (cf.entryType === "expense") {
      cur.expenseMillion = Number(
        (cur.expenseMillion + cf.amount / 1000000).toFixed(2)
      );
    }
    monthlyMap.set(mk, cur);
  }
  const chartData = Array.from(monthlyMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  // Tổng hợp Sổ Thu-Chi
  const filteredCashflow = cashflowEntries.filter((e) => {
    if (cfTypeFilter !== "all" && e.entryType !== cfTypeFilter) return false;
    if (cfCatFilter !== "all" && e.category !== cfCatFilter) return false;
    if (cfFromDate && e.entryDateIso < cfFromDate) return false;
    if (cfToDate && e.entryDateIso > cfToDate) return false;
    return true;
  });

  const paidInvoicesTotal = invoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.totalAmount, 0);

  const manualIncome = filteredCashflow
    .filter((e) => e.entryType === "income" && !e.invoiceId)
    .reduce((s, e) => s + e.amount, 0);

  const totalExpense = filteredCashflow
    .filter((e) => e.entryType === "expense")
    .reduce((s, e) => s + e.amount, 0);

  const totalIncomeAll = paidInvoicesTotal + manualIncome;
  const netProfit = totalIncomeAll - totalExpense;

  // Tổng hợp Lương & Hoa hồng theo nhân viên
  const payrollRows = staff.map((member) => {
    const staffAppts = appointments.filter((a) => a.staffId === member.id);
    // Ước tính doanh số dịch vụ trung bình 250.000đ/lượt (có thể gắn thẳng vào hóa đơn sau)
    const estimatedRevenue = staffAppts.length * 250000;
    const baseSalary = member.baseSalary ?? 7000000;
    const commissionRate = member.commissionRate ?? 10;
    const commissionAmount = Math.round(
      (estimatedRevenue * commissionRate) / 100
    );
    return {
      member,
      apptCount: staffAppts.length,
      estimatedRevenue,
      baseSalary,
      commissionRate,
      commissionAmount,
      totalPay: baseSalary + commissionAmount,
    };
  });

  // Đóng ca thu ngân theo ngày chọn
  const shiftInvoices = invoices.filter((i) => i.createdDateIso === shiftDate);
  const shiftCash = shiftInvoices
    .filter((i) => i.status === "paid" && i.paymentMethod === "cash")
    .reduce((s, i) => s + i.totalAmount, 0);
  const shiftTransfer = shiftInvoices
    .filter((i) => i.status === "paid" && i.paymentMethod === "transfer")
    .reduce((s, i) => s + i.totalAmount, 0);
  const shiftCard = shiftInvoices
    .filter((i) => i.status === "paid" && i.paymentMethod === "card")
    .reduce((s, i) => s + i.totalAmount, 0);
  const shiftDebt = shiftInvoices
    .filter((i) => i.status === "unpaid")
    .reduce((s, i) => s + i.totalAmount, 0);
  const shiftExpense = cashflowEntries
    .filter((e) => e.entryDateIso === shiftDate && e.entryType === "expense")
    .reduce((s, e) => s + e.amount, 0);
  const shiftCashInDrawer = shiftCash - shiftExpense;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Báo cáo Tài chính, Thu-Chi, Lương & Đóng ca
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Quản lý lãi ròng, hoa hồng nhân viên, đóng ca thu ngân và xuất file
            Excel (dành riêng cho Chủ shop).
          </p>
        </div>

        {/* Nút xuất Excel nhanh */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              downloadExcelCsv(
                `gocopet-hoa-don-${new Date().toISOString().slice(0, 10)}.csv`,
                ["Mã HĐ", "Ngày", "Khách hàng", "Tổng tiền", "Hình thức", "Trạng thái"],
                invoices.map((i) => [
                  i.invoiceCode,
                  i.createdAt,
                  i.customerName,
                  i.totalAmount,
                  i.paymentMethod,
                  i.status,
                ])
              )
            }
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            Xuất Excel Hóa đơn
          </button>
          <button
            onClick={() =>
              downloadExcelCsv(
                `gocopet-ton-kho-${new Date().toISOString().slice(0, 10)}.csv`,
                ["SKU", "Tên sản phẩm", "Giá vốn", "Giá bán", "Tồn kho", "Đơn vị"],
                products.map((p) => [
                  p.sku,
                  p.name,
                  p.costPrice,
                  p.sellPrice,
                  p.stockQty,
                  p.unit,
                ])
              )
            }
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5 text-blue-600" />
            Xuất Excel Tồn kho
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: "overview", label: "Tổng quan & Ads", icon: Wallet },
          { id: "cashflow", label: `Sổ Thu - Chi (${cashflowEntries.length})`, icon: ArrowUpCircle },
          { id: "payroll", label: "Lương & Hoa hồng", icon: Users },
          { id: "shift", label: "Đóng ca Thu ngân", icon: Calculator },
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

      {/* TAB 1: TỔNG QUAN & CHI PHÍ ADS */}
      {subTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card-interactive rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tổng Thu thực tế (POS + Thu khác)
              </p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatVnd(totalIncomeAll)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Tổng hóa đơn đã thu: {invoices.filter((i) => i.status === "paid").length}
              </p>
            </div>
            <div className="card-interactive rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tổng Chi cửa hàng (Sổ Thu-Chi)
              </p>
              <p className="mt-2 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {formatVnd(totalExpense)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {cashflowEntries.filter((c) => c.entryType === "expense").length} phiếu chi
              </p>
            </div>
            <div className="card-interactive rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Lãi ròng ghi nhận
              </p>
              <p
                className={`mt-2 text-2xl font-extrabold ${
                  netProfit >= 0
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {formatVnd(netProfit)}
              </p>
              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                Số liệu thực tế từ Supabase
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
                Doanh thu thực tế theo tháng (triệu VNĐ)
              </h3>
              <div className="h-64 w-full">
                {chartData.length === 0 ? (
                  <p className="flex h-full items-center justify-center text-xs text-slate-400">
                    Chưa có dữ liệu doanh thu theo tháng.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#94a3b8"
                        opacity={0.25}
                      />
                      <XAxis dataKey="month" fontSize={12} stroke="#94a3b8" />
                      <YAxis unit="tr" fontSize={12} stroke="#94a3b8" />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #334155",
                          backgroundColor: "rgba(15, 23, 42, 0.9)",
                          color: "#f8fafc",
                        }}
                        formatter={(val) => [`${val} triệu`, "Doanh thu"]}
                      />
                      <Bar
                        dataKey="revenueMillion"
                        fill="#2563eb"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
                Chi phí thực tế theo tháng (triệu VNĐ)
              </h3>
              <div className="h-64 w-full">
                {chartData.length === 0 ? (
                  <p className="flex h-full items-center justify-center text-xs text-slate-400">
                    Chưa có dữ liệu chi phí theo tháng.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#94a3b8"
                        opacity={0.25}
                      />
                      <XAxis dataKey="month" fontSize={12} stroke="#94a3b8" />
                      <YAxis unit="tr" fontSize={12} stroke="#94a3b8" />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #334155",
                          backgroundColor: "rgba(15, 23, 42, 0.9)",
                          color: "#f8fafc",
                        }}
                        formatter={(val) => [`${val} triệu`, "Chi phí"]}
                      />
                      <Bar
                        dataKey="expenseMillion"
                        fill="#f43f5e"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SỔ THU - CHI */}
      {subTab === "cashflow" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end dark:border-slate-800 dark:bg-slate-900">
            <div className="min-w-0">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Loại phiếu
              </label>
              <select
                value={cfTypeFilter}
                onChange={(e) => setCfTypeFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">Tất cả Thu & Chi</option>
                <option value="income">Chỉ Phiếu Thu (+)</option>
                <option value="expense">Chỉ Phiếu Chi (-)</option>
              </select>
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Khoản mục
              </label>
              <select
                value={cfCatFilter}
                onChange={(e) => setCfCatFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">Mọi khoản mục</option>
                {CASHFLOW_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Từ ngày
              </label>
              <input
                type="date"
                value={cfFromDate}
                onChange={(e) => setCfFromDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Đến ngày
              </label>
              <input
                type="date"
                value={cfToDate}
                onChange={(e) => setCfToDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  downloadExcelCsv(
                    `gocopet-thu-chi-${new Date().toISOString().slice(0, 10)}.csv`,
                    ["Ngày", "Loại", "Khoản mục", "Số tiền", "Ghi chú"],
                    filteredCashflow.map((e) => [
                      e.entryDate,
                      e.entryType === "income" ? "Thu" : "Chi",
                      e.category,
                      e.amount,
                      e.description,
                    ])
                  )
                }
                className="btn-press inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold dark:border-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Excel
              </button>
              <button
                onClick={() => setOpenCfModal(true)}
                className="btn-press inline-flex h-10 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Ghi phiếu
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredCashflow.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                Chưa có khoản thu/chi nào. Bấm &quot;+ Ghi Thu / Chi&quot; để
                ghi tiền mặt bằng, điện nước, chi phí Ads...
              </div>
            ) : (
              filteredCashflow.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center gap-3">
                    {item.entryType === "income" ? (
                      <ArrowUpCircle className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <ArrowDownCircle className="h-5 w-5 text-rose-500" />
                    )}
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {CASHFLOW_CATEGORIES.find((c) => c.id === item.category)
                          ?.label ?? item.category}
                      </p>
                      <p className="text-slate-500">
                        {item.entryDate}{" "}
                        {item.description ? `• ${item.description}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-extrabold ${
                        item.entryType === "income"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {item.entryType === "income" ? "+" : "-"}
                      {formatVnd(item.amount)}
                    </span>
                    <button
                      onClick={() => onDeleteCashflow(item.id)}
                      className="rounded-lg p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LƯƠNG & HOA HỒNG NHÂN VIÊN */}
      {subTab === "payroll" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tự động tổng hợp lượt phục vụ theo từng Bác sĩ & Groomer để tính
              hoa hồng + lương cứng.
            </p>
            <button
              onClick={() =>
                downloadExcelCsv(
                  `gocopet-bang-luong-${new Date().toISOString().slice(0, 10)}.csv`,
                  [
                    "Nhân viên",
                    "Vai trò",
                    "Số lượt",
                    "Lương cứng",
                    "% Hoa hồng",
                    "Tiền hoa hồng",
                    "Tổng thực nhận",
                  ],
                  payrollRows.map((r) => [
                    r.member.fullName,
                    r.member.role,
                    r.apptCount,
                    r.baseSalary,
                    `${r.commissionRate}%`,
                    r.commissionAmount,
                    r.totalPay,
                  ])
                )
              }
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất Excel Bảng lương
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nhân viên</th>
                  <th className="px-4 py-3 font-semibold">Lượt làm</th>
                  <th className="px-4 py-3 font-semibold">Lương cứng</th>
                  <th className="px-4 py-3 font-semibold">Hoa hồng</th>
                  <th className="px-4 py-3 font-semibold">Tổng thực nhận</th>
                  <th className="px-4 py-3 text-right font-semibold">Cài đặt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payrollRows.map((row) => (
                  <tr key={row.member.id}>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                      {row.member.fullName}
                    </td>
                    <td className="px-4 py-3">{row.apptCount} lượt</td>
                    <td className="px-4 py-3">{formatVnd(row.baseSalary)}</td>
                    <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">
                      +{formatVnd(row.commissionAmount)} ({row.commissionRate}%)
                    </td>
                    <td className="px-4 py-3 text-sm font-extrabold text-blue-600 dark:text-blue-400">
                      {formatVnd(row.totalPay)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditingStaff(row.member);
                          setDraftBaseSalary(String(row.baseSalary));
                          setDraftCommRate(String(row.commissionRate));
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        Sửa mức lương
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ĐÓNG CA THU NGÂN CUỐI NGÀY */}
      {subTab === "shift" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Chọn ngày đóng ca:
              </span>
              <input
                type="date"
                value={shiftDate}
                onChange={(e) => setShiftDate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              onClick={() => window.print()}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Printer className="h-4 w-4" />
              In biên bản đóng ca
            </button>
          </div>

          <div
            id="gocopet-print-receipt"
            className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-center text-base font-extrabold uppercase text-slate-900 dark:text-white">
              Biên bản Đóng ca Thu ngân — GOCOPET
            </h3>
            <p className="mt-1 text-center text-xs text-slate-500">
              Ngày: {new Date(shiftDate).toLocaleDateString("vi-VN")} • Tổng số
              hóa đơn: {shiftInvoices.length}
            </p>

            <div className="mt-5 space-y-2.5 border-y border-dashed border-slate-200 py-4 text-sm dark:border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Thu Tiền mặt:</span>
                <span className="font-bold">{formatVnd(shiftCash)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Thu Chuyển khoản (VietQR):</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {formatVnd(shiftTransfer)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Thu Quẹt thẻ:</span>
                <span className="font-bold">{formatVnd(shiftCard)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Khách ghi công nợ trong ca:</span>
                <span className="font-bold text-amber-600">
                  {formatVnd(shiftDebt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Chi phí rút két trong ngày:</span>
                <span className="font-bold text-rose-600">
                  -{formatVnd(shiftExpense)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-base font-extrabold">
              <span>TIỀN MẶT BÀN GIAO TẠI KÉT:</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {formatVnd(shiftCashInDrawer)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ghi Phiếu Thu / Chi */}
      <SpringModal
        open={openCfModal}
        onClose={() => setOpenCfModal(false)}
        title="Ghi phiếu Thu / Chi cửa hàng"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!cfAmount) return;
            await onCreateCashflow({
              entryType: cfType,
              category: cfCat,
              amount: Number(cfAmount) || 0,
              description: cfDesc,
              entryDate: cfDate,
            });
            setCfAmount("");
            setCfDesc("");
            setOpenCfModal(false);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCfType("expense")}
              className={`rounded-xl border py-2 text-xs font-bold ${
                cfType === "expense"
                  ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              Phiếu Chi (-)
            </button>
            <button
              type="button"
              onClick={() => setCfType("income")}
              className={`rounded-xl border py-2 text-xs font-bold ${
                cfType === "income"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              Phiếu Thu (+)
            </button>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Khoản mục
            </label>
            <select
              value={cfCat}
              onChange={(e) => setCfCat(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {CASHFLOW_CATEGORIES.map((c) => (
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
              <input
                type="number"
                required
                value={cfAmount}
                onChange={(e) => setCfAmount(e.target.value)}
                placeholder="500000"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ngày ghi nhận
              </label>
              <input
                type="date"
                required
                value={cfDate}
                onChange={(e) => setCfDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Ghi chú chi tiết
            </label>
            <input
              value={cfDesc}
              onChange={(e) => setCfDesc(e.target.value)}
              placeholder="VD: Đóng tiền điện tháng 12..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Lưu phiếu Thu / Chi
          </button>
        </form>
      </SpringModal>

      {/* Modal Chỉnh lương & hoa hồng nhân viên */}
      <SpringModal
        open={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title={`Cài đặt lương — ${editingStaff?.fullName ?? ""}`}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!editingStaff) return;
            await onUpdateStaffComp(
              editingStaff.id,
              Number(draftBaseSalary) || 0,
              Number(draftCommRate) || 0
            );
            setEditingStaff(null);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Lương cứng hàng tháng (VNĐ)
            </label>
            <input
              type="number"
              required
              value={draftBaseSalary}
              onChange={(e) => setDraftBaseSalary(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tỉ lệ hoa hồng dịch vụ (%)
            </label>
            <input
              type="number"
              step="0.5"
              required
              value={draftCommRate}
              onChange={(e) => setDraftCommRate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Lưu mức lương & hoa hồng
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
