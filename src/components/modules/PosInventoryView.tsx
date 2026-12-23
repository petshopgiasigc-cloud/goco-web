"use client";

import { useState } from "react";
import {
  Barcode,
  CreditCard,
  Filter,
  Gift,
  History,
  Minus,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Settings,
  ShoppingBag,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  BoardingRoom,
  Customer,
  CustomerPackage,
  InvoiceRecord,
  Product,
  ServiceItem,
  ShopSettings,
} from "@/types/database";
import { UnifiedPosLine } from "@/lib/gocopetService";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";

interface PosInventoryViewProps {
  products: Product[];
  services: ServiceItem[];
  rooms: BoardingRoom[];
  customers: Customer[];
  invoices: InvoiceRecord[];
  packages: CustomerPackage[];
  shopSettings: ShopSettings;
  onUnifiedCheckout: (payload: {
    lines: UnifiedPosLine[];
    customerId?: string;
    discountPercent: number;
    paymentMethod: "cash" | "transfer" | "card";
    isDebt: boolean;
  }) => Promise<InvoiceRecord | null>;
  onCreatePackage: (payload: {
    customerId: string;
    petId?: string;
    packageName: string;
    totalSessions: number;
    pricePaid: number;
    expiresAt?: string;
  }) => Promise<void>;
  onUsePackageSession: (pkg: CustomerPackage) => Promise<void>;
  onSettleDebt: (customer: Customer, payAmount: number) => Promise<void>;
  onSaveShopSettings: (settings: ShopSettings) => Promise<void>;
}

export default function PosInventoryView({
  products,
  services,
  rooms,
  customers,
  invoices,
  packages,
  shopSettings,
  onUnifiedCheckout,
  onCreatePackage,
  onUsePackageSession,
  onSettleDebt,
  onSaveShopSettings,
}: PosInventoryViewProps) {
  const [subTab, setSubTab] = useState<"pos" | "invoices" | "combos">("pos");

  // POS Catalog filters
  const [catalogType, setCatalogType] = useState<
    "all" | "product" | "service" | "boarding"
  >("all");
  const [productCatFilter, setProductCatFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");

  // Cart & Checkout
  const [lines, setLines] = useState<UnifiedPosLine[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "transfer" | "card"
  >("cash");
  const [isDebt, setIsDebt] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Invoice Print Modal
  const [printInvoice, setPrintInvoice] = useState<InvoiceRecord | null>(null);
  const [printSize, setPrintSize] = useState<"k80" | "a5">("k80");

  // Invoice History Filters
  const [invFromDate, setInvFromDate] = useState("");
  const [invToDate, setInvToDate] = useState("");
  const [invMethodFilter, setInvMethodFilter] = useState("all");
  const [invStatusFilter, setInvStatusFilter] = useState("all");

  // Shop Settings Modal (VietQR & Receipt)
  const [openSettingsModal, setOpenSettingsModal] = useState(false);
  const [draftSettings, setDraftSettings] =
    useState<ShopSettings>(shopSettings);

  // New Combo Package Modal
  const [openPkgModal, setOpenPkgModal] = useState(false);
  const [pkgCustomerId, setPkgCustomerId] = useState(customers[0]?.id ?? "");
  const [pkgName, setPkgName] = useState("Gói 10 buổi tắm Spa tiết kiệm");
  const [pkgSessions, setPkgSessions] = useState("10");
  const [pkgPrice, setPkgPrice] = useState("1500000");

  const addLine = (newLine: Omit<UnifiedPosLine, "qty">) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.id === newLine.id);
      if (idx >= 0) {
        const current = prev[idx];
        if (
          current.itemType === "product" &&
          current.currentStock !== undefined &&
          current.qty >= current.currentStock
        ) {
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { ...current, qty: current.qty + 1 };
        return copy;
      }
      return [...prev, { ...newLine, qty: 1 }];
    });
  };

  const updateLineQty = (id: string, delta: number) => {
    setLines((prev) =>
      prev
        .map((line) => {
          if (line.id !== id) return line;
          const next = line.qty + delta;
          if (
            line.itemType === "product" &&
            line.currentStock !== undefined &&
            next > line.currentStock
          ) {
            return line;
          }
          return { ...line, qty: next };
        })
        .filter((l) => l.qty > 0)
    );
  };

  // Quét mã vạch USB / Gõ mã SKU rồi Enter
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;
    const found = products.find(
      (p) =>
        p.barcode?.toLowerCase() === code || p.sku.toLowerCase() === code
    );
    if (found && found.stockQty > 0) {
      addLine({
        id: `prod-${found.id}`,
        itemType: "product",
        refId: found.id,
        itemName: found.name,
        unitPrice: found.sellPrice,
        currentStock: found.stockQty,
      });
      setBarcodeInput("");
    }
  };

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const total = subtotal - discountAmount;

  const qrMemo = encodeURIComponent(`GOCOPET ${Date.now().toString().slice(-4)}`);
  const vietQrUrl =
    shopSettings.bankAccount && total > 0
      ? `https://img.vietqr.io/image/${shopSettings.bankCode}-${shopSettings.bankAccount}-compact2.png?amount=${total}&addInfo=${qrMemo}&accountName=${encodeURIComponent(
          shopSettings.bankOwner
        )}`
      : null;

  const handleCheckout = async () => {
    if (lines.length === 0) return;
    if (isDebt && !selectedCustomerId) return;
    setSubmitting(true);
    try {
      const inv = await onUnifiedCheckout({
        lines,
        customerId: selectedCustomerId || undefined,
        discountPercent,
        paymentMethod,
        isDebt,
      });
      setLines([]);
      setDiscountPercent(0);
      setIsDebt(false);
      if (inv) {
        const cus = customers.find((c) => c.id === selectedCustomerId);
        setPrintInvoice({
          ...inv,
          customerName: cus?.fullName ?? "Khách lẻ",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (productCatFilter !== "all" && p.category !== productCatFilter)
      return false;
    if (
      searchQuery &&
      !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    )
      return false;
    return true;
  });

  const filteredServices = services.filter(
    (s) =>
      !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredInvoices = invoices.filter((inv) => {
    if (invFromDate && inv.createdDateIso < invFromDate) return false;
    if (invToDate && inv.createdDateIso > invToDate) return false;
    if (invMethodFilter !== "all" && inv.paymentMethod !== invMethodFilter)
      return false;
    if (invStatusFilter !== "all" && inv.status !== invStatusFilter)
      return false;
    return true;
  });

  const debtCustomers = customers.filter((c) => (c.debtAmount ?? 0) > 0);

  return (
    <div className="space-y-5">
      {/* Header & Sub-tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            POS Bán hàng Gộp, VietQR, In Hóa đơn & Combo
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tính tiền gộp Dịch vụ + Lưu chuồng + Sản phẩm, quét mã vạch, tạo
            VietQR động và in bill K80/A5.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {[
              { id: "pos", label: "Thu ngân POS", icon: ShoppingBag },
              { id: "invoices", label: `Hóa đơn (${invoices.length})`, icon: History },
              { id: "combos", label: "Combo & Nợ", icon: Gift },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setSubTab(t.id as typeof subTab)}
                  className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    subTab === t.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => {
              setDraftSettings(shopSettings);
              setOpenSettingsModal(true);
            }}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Settings className="h-4 w-4" />
            Cài VietQR
          </button>
        </div>
      </div>

      {/* TAB 1: POS THU NGÂN GỘP */}
      {subTab === "pos" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Danh mục chọn nhanh + Quét mã vạch + Lọc thuộc tính */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Quét mã vạch */}
                <form onSubmit={handleBarcodeSubmit} className="relative">
                  <Barcode className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-blue-500" />
                  <input
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Quét mã vạch / SKU + Enter..."
                    className="w-full rounded-xl border border-blue-200 bg-blue-50/40 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-blue-900 dark:bg-blue-950/30 dark:text-white"
                  />
                </form>

                {/* Tìm kiếm */}
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên sản phẩm, dịch vụ..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* Bộ lọc thuộc tính */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[
                  { id: "all", label: "Tất cả" },
                  { id: "product", label: "Sản phẩm Petshop" },
                  { id: "service", label: "Dịch vụ Khám / Spa" },
                  { id: "boarding", label: "Phí Lưu chuồng" },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() =>
                      setCatalogType(c.id as typeof catalogType)
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      catalogType === c.id
                        ? "bg-slate-900 text-white dark:bg-blue-600"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}

                {(catalogType === "all" || catalogType === "product") && (
                  <select
                    value={productCatFilter}
                    onChange={(e) => setProductCatFilter(e.target.value)}
                    className="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="all">Mọi loại hàng</option>
                    <option value="food">Thức ăn</option>
                    <option value="medicine">Thuốc thú y</option>
                    <option value="accessory">Phụ kiện</option>
                    <option value="hygiene">Vệ sinh / Sữa tắm</option>
                  </select>
                )}
              </div>
            </div>

            {/* Dịch vụ Khám / Tiêm / Spa */}
            {(catalogType === "all" || catalogType === "service") && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Dịch vụ Phòng khám & Spa
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredServices.map((svc) => (
                    <button
                      key={svc.id}
                      onClick={() =>
                        addLine({
                          id: `svc-${svc.id}`,
                          itemType: "service",
                          refId: svc.id,
                          itemName: svc.name,
                          unitPrice: svc.price,
                        })
                      }
                      className="card-interactive btn-press flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {svc.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {svc.durationMinutes} phút
                        </p>
                      </div>
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        + {formatVnd(svc.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Phí Lưu chuồng */}
            {(catalogType === "all" || catalogType === "boarding") && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tính tiền Lưu chuồng (theo ngày)
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {rooms.map((rm) => (
                    <button
                      key={rm.id}
                      onClick={() =>
                        addLine({
                          id: `brd-${rm.id}`,
                          itemType: "boarding",
                          refId: rm.id,
                          itemName: `Lưu chuồng ${rm.roomCode}${
                            rm.petName ? ` (${rm.petName})` : ""
                          }`,
                          unitPrice: rm.dailyRate,
                        })
                      }
                      className="card-interactive btn-press rounded-2xl border border-violet-200/80 bg-white p-3 text-left dark:border-violet-900/50 dark:bg-slate-900"
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Phòng {rm.roomCode}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {rm.petName ? `Bé ${rm.petName}` : "Tính theo ngày"}
                      </p>
                      <p className="mt-1 text-xs font-bold text-violet-600 dark:text-violet-400">
                        + {formatVnd(rm.dailyRate)}/ngày
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sản phẩm Petshop */}
            {(catalogType === "all" || catalogType === "product") && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Sản phẩm Petshop & Thuốc thú y
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredProducts.map((product) => {
                    const isLow = product.stockQty <= product.lowStockThreshold;
                    return (
                      <div
                        key={product.id}
                        className="card-interactive flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {product.sku}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                isLow
                                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              }`}
                            >
                              Kho: {product.stockQty} {product.unit}
                            </span>
                          </div>
                          <h4 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                            {product.name}
                          </h4>
                          <p className="mt-1 text-sm font-bold text-blue-600 dark:text-blue-400">
                            {formatVnd(product.sellPrice)}
                          </p>
                        </div>

                        <button
                          disabled={product.stockQty <= 0}
                          onClick={() =>
                            addLine({
                              id: `prod-${product.id}`,
                              itemType: "product",
                              refId: product.id,
                              itemName: product.name,
                              unitPrice: product.sellPrice,
                              currentStock: product.stockQty,
                            })
                          }
                          className="btn-press mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Thêm vào hóa đơn
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Cột phải: Hóa đơn gộp + VietQR động */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    Hóa đơn gộp ({lines.length})
                  </h3>
                </div>
                {lines.length > 0 && (
                  <button
                    onClick={() => setLines([])}
                    className="text-xs font-semibold text-rose-500 hover:underline"
                  >
                    Xóa hết
                  </button>
                )}
              </div>

              {/* Chọn khách hàng */}
              <div className="mt-3">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Khách hàng (bắt buộc nếu ghi nợ)
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">— Khách lẻ vãng lai —</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>

              {/* Danh sách dòng hóa đơn */}
              <div className="mt-4 max-h-60 space-y-2.5 overflow-y-auto pr-1">
                {lines.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Chọn dịch vụ, lưu chuồng hoặc sản phẩm bên trái để gộp vào
                    hóa đơn.
                  </p>
                ) : (
                  lines.map((line) => (
                    <div
                      key={line.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {line.itemName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatVnd(line.unitPrice)} x {line.qty}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateLineQty(line.id, -1)}
                          className="rounded-md border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center font-bold">
                          {line.qty}
                        </span>
                        <button
                          onClick={() => updateLineQty(line.id, 1)}
                          className="rounded-md border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => updateLineQty(line.id, -line.qty)}
                          className="ml-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Tổng tiền, Giảm giá & Phương thức thanh toán */}
              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Mã giảm giá</span>
                  <select
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Number(e.target.value))}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value={0}>Không áp dụng (0%)</option>
                    <option value={10}>VACCINE10 (-10%)</option>
                    <option value={15}>GOCOPET15 (-15%)</option>
                    <option value={20}>SPA20 (-20%)</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {[
                    { id: "cash", label: "Tiền mặt", icon: Wallet },
                    { id: "transfer", label: "VietQR", icon: QrCode },
                    { id: "card", label: "Thẻ", icon: CreditCard },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() =>
                          setPaymentMethod(pm.id as typeof paymentMethod)
                        }
                        className={`btn-press flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold ${
                          paymentMethod === pm.id
                            ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                            : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {pm.label}
                      </button>
                    );
                  })}
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isDebt}
                    onChange={(e) => setIsDebt(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Ghi công nợ cho khách (chưa thu tiền ngay)
                </label>

                {/* Hiển thị mã VietQR động */}
                {paymentMethod === "transfer" && !isDebt && vietQrUrl && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-3 text-center dark:border-blue-900 dark:bg-blue-950/30">
                    <p className="text-xs font-semibold text-blue-800 dark:text-blue-200">
                      Quét VietQR — Tự điền {formatVnd(total)}
                    </p>
                    <img
                      src={vietQrUrl}
                      alt="VietQR Gocopet"
                      className="mx-auto mt-2 h-44 w-44 rounded-xl bg-white p-1.5 shadow-xs"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-base font-bold dark:border-slate-800">
                  <span>Tổng thanh toán</span>
                  <span className="text-blue-600 dark:text-blue-400">
                    {formatVnd(total)}
                  </span>
                </div>
              </div>

              <button
                disabled={
                  lines.length === 0 ||
                  submitting ||
                  (isDebt && !selectedCustomerId)
                }
                onClick={handleCheckout}
                className="btn-press mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-40"
              >
                <Printer className="h-4 w-4" />
                {submitting
                  ? "Đang xuất hóa đơn..."
                  : isDebt
                  ? "Ghi công nợ & Xuất hóa đơn"
                  : "Thanh toán & In hóa đơn"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LỊCH SỬ HÓA ĐƠN (CÓ LỌC THEO THỜI GIAN & THUỘC TÍNH) */}
      {subTab === "invoices" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
              <Filter className="h-4 w-4 text-blue-500" />
              Lọc hóa đơn:
            </span>
            <input
              type="date"
              value={invFromDate}
              onChange={(e) => setInvFromDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <span className="text-xs text-slate-400">đến</span>
            <input
              type="date"
              value={invToDate}
              onChange={(e) => setInvToDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={invMethodFilter}
              onChange={(e) => setInvMethodFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Mọi hình thức</option>
              <option value="cash">Tiền mặt</option>
              <option value="transfer">Chuyển khoản VietQR</option>
              <option value="card">Thẻ</option>
            </select>
            <select
              value={invStatusFilter}
              onChange={(e) => setInvStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="paid">Đã thanh toán</option>
              <option value="unpaid">Ghi nợ (Chưa trả)</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredInvoices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                Chưa có hóa đơn nào khớp bộ lọc.
              </div>
            ) : (
              filteredInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="card-interactive flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {inv.invoiceCode}
                      </span>
                      <span className="text-xs text-slate-500">
                        {inv.createdAt} • {inv.customerName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          inv.status === "paid"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                      >
                        {inv.status === "paid" ? "Đã thanh toán" : "Ghi nợ"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {inv.items
                        .map((i) => `${i.itemName} (x${i.qty})`)
                        .join(" • ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-blue-600 dark:text-blue-400">
                      {formatVnd(inv.totalAmount)}
                    </span>
                    <button
                      onClick={() => setPrintInvoice(inv)}
                      className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      In lại
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GÓI COMBO TRẢ TRƯỚC & CÔNG NỢ */}
      {subTab === "combos" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Gói Combo */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                Gói Combo / Thẻ trả trước ({packages.length})
              </h3>
              <button
                onClick={() => {
                  setPkgCustomerId(customers[0]?.id ?? "");
                  setOpenPkgModal(true);
                }}
                className="btn-press rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                + Bán gói mới
              </button>
            </div>
            {packages.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Chưa có gói combo nào. Bấm &quot;+ Bán gói mới&quot; để tạo gói
                tắm 10 buổi...
              </p>
            ) : (
              packages.map((pkg) => {
                const remaining = pkg.totalSessions - pkg.usedSessions;
                return (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {pkg.packageName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {pkg.customerName} • Đã dùng {pkg.usedSessions}/
                        {pkg.totalSessions} buổi
                      </p>
                    </div>
                    <button
                      disabled={remaining <= 0}
                      onClick={() => onUsePackageSession(pkg)}
                      className="btn-press rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                      {remaining > 0 ? `Trừ 1 buổi (Còn ${remaining})` : "Hết buổi"}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Công nợ khách hàng */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Công nợ khách hàng ({debtCustomers.length})
            </h3>
            {debtCustomers.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Hiện không có khách hàng nào đang nợ tiền.
              </p>
            ) : (
              debtCustomers.map((cus) => (
                <div
                  key={cus.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/60 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/30"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {cus.fullName}
                    </p>
                    <p className="text-xs text-slate-500">{cus.phone}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                      {formatVnd(cus.debtAmount ?? 0)}
                    </span>
                    <button
                      onClick={() => onSettleDebt(cus, cus.debtAmount ?? 0)}
                      className="btn-press rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Thu đủ nợ ✓
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal In Hóa đơn K80 / A5 */}
      <SpringModal
        open={Boolean(printInvoice)}
        onClose={() => setPrintInvoice(null)}
        title="Xem trước & In Hóa đơn"
      >
        {printInvoice && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-xl border border-slate-200 p-1 dark:border-slate-700">
                <button
                  onClick={() => setPrintSize("k80")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    printSize === "k80"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Khổ K80 (In nhiệt)
                </button>
                <button
                  onClick={() => setPrintSize("a5")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    printSize === "a5"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Khổ A5 (In văn phòng)
                </button>
              </div>
              <button
                onClick={() => window.print()}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Printer className="h-4 w-4" />
                In hóa đơn ngay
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
                  HÓA ĐƠN THANH TOÁN ({printInvoice.invoiceCode})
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
                    <span className="font-semibold">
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

      {/* Modal Cài đặt VietQR & Thông tin in hóa đơn */}
      <SpringModal
        open={openSettingsModal}
        onClose={() => setOpenSettingsModal(false)}
        title="Cài đặt VietQR & Thông tin Hóa đơn"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveShopSettings(draftSettings);
            setOpenSettingsModal(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên cửa hàng in trên hóa đơn
            </label>
            <input
              value={draftSettings.shopName}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, shopName: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Hotline
              </label>
              <input
                value={draftSettings.phone}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, phone: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ngân hàng (VietQR)
              </label>
              <select
                value={draftSettings.bankCode}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    bankCode: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="MB">MB Bank</option>
                <option value="VCB">Vietcombank</option>
                <option value="TCB">Techcombank</option>
                <option value="ACB">ACB</option>
                <option value="BIDV">BIDV</option>
                <option value="VPB">VPBank</option>
                <option value="TPB">TPBank</option>
                <option value="ICB">VietinBank</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số tài khoản nhận tiền
              </label>
              <input
                value={draftSettings.bankAccount}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    bankAccount: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên chủ tài khoản
              </label>
              <input
                value={draftSettings.bankOwner}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    bankOwner: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Địa chỉ cửa hàng
            </label>
            <input
              value={draftSettings.address}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, address: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Lưu cấu hình VietQR & Hóa đơn
          </button>
        </form>
      </SpringModal>

      {/* Modal Bán Gói Combo mới */}
      <SpringModal
        open={openPkgModal}
        onClose={() => setOpenPkgModal(false)}
        title="Bán gói Combo / Thẻ trả trước"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!pkgCustomerId) return;
            await onCreatePackage({
              customerId: pkgCustomerId,
              packageName: pkgName,
              totalSessions: Number(pkgSessions) || 10,
              pricePaid: Number(pkgPrice) || 0,
            });
            setOpenPkgModal(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chọn khách hàng
            </label>
            <select
              required
              value={pkgCustomerId}
              onChange={(e) => setPkgCustomerId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
              Tên gói dịch vụ
            </label>
            <input
              required
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tổng số buổi
              </label>
              <input
                type="number"
                required
                value={pkgSessions}
                onChange={(e) => setPkgSessions(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giá gói (VNĐ)
              </label>
              <input
                type="number"
                required
                value={pkgPrice}
                onChange={(e) => setPkgPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Tạo gói Combo cho khách
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
