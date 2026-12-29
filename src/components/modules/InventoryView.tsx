"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  Boxes,
  CalendarClock,
  Edit3,
  History,
  Minus,
  Plus,
  Scissors,
  Syringe,
  Trash2,
  Truck,
} from "lucide-react";
import {
  InventoryLogItem,
  PrescriptionTemplate,
  PrescriptionTemplateItem,
  Product,
  ProductBatch,
  ServiceItem,
  Supplier,
} from "@/types/database";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";
import MoneyInput from "@/components/ui/MoneyInput";
import { getWeightGroupedBaseServices } from "@/lib/prescriptionMatcher";

interface InventoryViewProps {
  products: Product[];
  services: ServiceItem[];
  suppliers: Supplier[];
  batches: ProductBatch[];
  inventoryLogs: InventoryLogItem[];
  prescriptionTemplates: PrescriptionTemplate[];
  onSavePrescriptionTemplate: (payload: {
    id?: string;
    name: string;
    diseaseGroup: string;
    notes?: string;
    items: PrescriptionTemplateItem[];
  }) => Promise<void>;
  onDeletePrescriptionTemplate: (id: string) => Promise<void>;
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
  onSaveService: (payload: {
    id?: string;
    name: string;
    category: "clinic" | "vaccine" | "injection" | "spa" | "boarding";
    price: number;
    durationMinutes: number;
  }) => Promise<void>;
  onDeleteService: (serviceId: string) => Promise<void>;
  onCreateSupplier: (payload: {
    name: string;
    phone: string;
    address: string;
  }) => Promise<void>;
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

export default function InventoryView({
  products,
  services,
  suppliers,
  batches,
  inventoryLogs,
  prescriptionTemplates,
  onSavePrescriptionTemplate,
  onDeletePrescriptionTemplate,
  onSaveProduct,
  onDeleteProduct,
  onSaveService,
  onDeleteService,
  onCreateSupplier,
  onCreateMultiImport,
}: InventoryViewProps) {
  const [subTab, setSubTab] = useState<
    "products" | "services" | "prescriptions" | "import" | "expiry" | "suppliers" | "logs"
  >("products");

  // Prescription Template Modal state
  const [openRxModal, setOpenRxModal] = useState(false);
  const [editingRxId, setEditingRxId] = useState<string | undefined>(undefined);
  const [rxName, setRxName] = useState("");
  const [rxGroup, setRxGroup] = useState("Nội khoa");
  const [rxNotes, setRxNotes] = useState("");
  const [rxItems, setRxItems] = useState<PrescriptionTemplateItem[]>([]);
  const [rxPickerSource, setRxPickerSource] = useState<"service_group" | "service" | "product">("service_group");
  const [rxPickerQuery, setRxPickerQuery] = useState("");
  const weightGroupedServices = getWeightGroupedBaseServices(services);

  const openNewRx = () => {
    setEditingRxId(undefined);
    setRxName("");
    setRxGroup("Nội khoa");
    setRxNotes("");
    setRxItems([]);
    setRxPickerQuery("");
    setOpenRxModal(true);
  };

  const openEditRx = (tpl: PrescriptionTemplate) => {
    setEditingRxId(tpl.id);
    setRxName(tpl.name);
    setRxGroup(tpl.diseaseGroup);
    setRxNotes(tpl.notes ?? "");
    setRxItems(tpl.items.map((it) => ({ ...it })));
    setRxPickerQuery("");
    setOpenRxModal(true);
  };

  const addRxItem = (item: PrescriptionTemplateItem) => {
    setRxItems((prev) => {
      const idx = prev.findIndex(
        (x) =>
          x.itemType === item.itemType &&
          x.baseName === item.baseName &&
          x.refId === item.refId
      );
      if (idx >= 0) {
        return prev.map((x, i) => (i === idx ? { ...x, qty: x.qty + 1 } : x));
      }
      return [...prev, item];
    });
  };

  const handleSubmitRx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rxName.trim() || rxItems.length === 0) return;
    setSubmitting(true);
    try {
      await onSavePrescriptionTemplate({
        id: editingRxId,
        name: rxName,
        diseaseGroup: rxGroup,
        notes: rxNotes,
        items: rxItems,
      });
      setOpenRxModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  // Filters
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [prodLimit, setProdLimit] = useState(60);
  const [svcSearch, setSvcSearch] = useState("");
  const [svcCatFilter, setSvcCatFilter] = useState("all");
  const [svcLimit, setSvcLimit] = useState(60);
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [logTypeFilter, setLogTypeFilter] = useState("all");
  const [logFromDate, setLogFromDate] = useState("");
  const [logToDate, setLogToDate] = useState("");

  // Product Modal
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

  // Service Modal
  const [openSvcModal, setOpenSvcModal] = useState(false);
  const [editingSvcId, setEditingSvcId] = useState<string | undefined>(undefined);
  const [sName, setSName] = useState("");
  const [sCat, setSCat] = useState<"clinic" | "vaccine" | "injection" | "spa" | "boarding">("spa");
  const [sPrice, setSPrice] = useState("200000");
  const [sDuration, setSDuration] = useState("60");

  // Form lớn: Phiếu nhập nhiều sản phẩm cùng lúc từ 1 nhà cung cấp
  const [impSupplierId, setImpSupplierId] = useState(suppliers[0]?.id ?? "");
  const [impNotes, setImpNotes] = useState("");
  const [importRows, setImportRows] = useState<ImportRowDraft[]>(() => [
    {
      key: `row-1`,
      productId: products[0]?.id ?? "",
      qty: 10,
      costPrice: products[0]?.costPrice ?? 0,
      batchCode: `LO-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}`,
      expiryDate: "",
    },
  ]);

  // Supplier Modal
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

  const openNewService = () => {
    setEditingSvcId(undefined);
    setSName("");
    setSCat("spa");
    setSPrice("200000");
    setSDuration("60");
    setOpenSvcModal(true);
  };

  const openEditService = (s: ServiceItem) => {
    setEditingSvcId(s.id);
    setSName(s.name);
    setSCat(s.category);
    setSPrice(String(s.price));
    setSDuration(String(s.durationMinutes));
    setOpenSvcModal(true);
  };

  const addImportRow = () => {
    const first = products[0];
    setImportRows((prev) => [
      ...prev,
      {
        key: `row-${Date.now()}-${Math.random()}`,
        productId: first?.id ?? "",
        qty: 5,
        costPrice: first?.costPrice ?? 0,
        batchCode: `LO-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}`,
        expiryDate: "",
      },
    ]);
  };

  const updateImportRow = (
    key: string,
    patch: Partial<ImportRowDraft>
  ) => {
    setImportRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );
  };

  const removeImportRow = (key: string) => {
    setImportRows((prev) => prev.filter((r) => r.key !== key));
  };

  const totalImportCost = importRows.reduce(
    (sum, r) => sum + r.qty * r.costPrice,
    0
  );

  const handleSubmitMultiImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const validRows = importRows.filter((r) => r.productId && r.qty > 0);
    if (validRows.length === 0) return;
    setSubmitting(true);
    try {
      await onCreateMultiImport({
        supplierId: impSupplierId || undefined,
        notes: impNotes,
        items: validRows.map((r) => ({
          productId: r.productId,
          currentStock:
            products.find((p) => p.id === r.productId)?.stockQty ?? 0,
          qty: r.qty,
          costPrice: r.costPrice,
          batchCode: r.batchCode,
          expiryDate: r.expiryDate || undefined,
        })),
      });
      setImpNotes("");
      setImportRows([
        {
          key: `row-${Date.now()}`,
          productId: products[0]?.id ?? "",
          qty: 10,
          costPrice: products[0]?.costPrice ?? 0,
          batchCode: `LO-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}`,
          expiryDate: "",
        },
      ]);
      setSubTab("products");
    } finally {
      setSubmitting(false);
    }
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
      !p.sku.toLowerCase().includes(search.toLowerCase()) &&
      !(p.barcode ?? "").toLowerCase().includes(search.toLowerCase())
    )
      return false;
    return true;
  });

  const filteredServices = services.filter((s) => {
    if (svcCatFilter !== "all" && s.category !== svcCatFilter) return false;
    if (svcSearch && !s.name.toLowerCase().includes(svcSearch.toLowerCase()))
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

  const SERVICE_CAT_LABELS: Record<ServiceItem["category"], string> = {
    spa: "Dịch vụ Spa",
    clinic: "Khám bệnh",
    vaccine: "Tiêm Vaccine",
    injection: "Thuốc chích",
    boarding: "Lưu chuồng",
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Kho hàng, Dịch vụ & Phiếu nhập nhiều món
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Giá trị tồn kho:{" "}
            <strong className="whitespace-nowrap text-blue-600 dark:text-blue-400">
              {formatVnd(totalInventoryValue)}
            </strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubTab("import")}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <ArrowDownToLine className="h-4 w-4" />
            Phiếu nhập hàng
          </button>
          <button
            onClick={openNewProduct}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Thêm hàng hóa
          </button>
          <button
            onClick={openNewService}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
          >
            <Scissors className="h-4 w-4" />
            Thêm dịch vụ
          </button>
        </div>
      </div>

      {/* Sub-tabs cuộn ngang mượt trên điện thoại */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: "products", label: `Hàng hóa (${products.length})`, icon: Boxes },
          { id: "services", label: `Dịch vụ (${services.length})`, icon: Scissors },
          { id: "prescriptions", label: `Toa thuốc mẫu (${prescriptionTemplates.length})`, icon: Syringe },
          { id: "import", label: "Nhập hàng nhiều món", icon: ArrowDownToLine },
          { id: "expiry", label: `Hạn sử dụng (${batches.length})`, icon: CalendarClock },
          { id: "suppliers", label: `Nhà cung cấp (${suppliers.length})`, icon: Truck },
          { id: "logs", label: "Lịch sử kho", icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`btn-press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition ${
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

      {/* TAB 1: HÀNG HÓA PETSHOP */}
      {subTab === "products" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên hàng, SKU..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Mọi nhóm hàng</option>
              <option value="food">Thức ăn / Pate</option>
              <option value="medicine">Thuốc thú y</option>
              <option value="accessory">Phụ kiện</option>
              <option value="hygiene">Vệ sinh / Sữa tắm</option>
            </select>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Mọi mức tồn</option>
              <option value="low">Sắp hết hàng</option>
              <option value="out">Đã hết hàng (0)</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Sản phẩm / SKU</th>
                  <th className="px-4 py-3 font-semibold">Giá vốn</th>
                  <th className="px-4 py-3 font-semibold">Giá bán</th>
                  <th className="px-4 py-3 font-semibold">Tồn kho</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProducts.slice(0, prodLimit).map((p) => {
                  const isLow = p.stockQty <= p.lowStockThreshold;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                        <p className="text-[11px] text-slate-500">
                          SKU: {p.sku} {p.barcode ? `• ${p.barcode}` : ""}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {formatVnd(p.costPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-blue-600 dark:text-blue-400">
                        {formatVnd(p.sellPrice)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`whitespace-nowrap rounded-full px-2.5 py-0.5 font-bold ${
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
          {filteredProducts.length > prodLimit && (
            <div className="flex justify-center">
              <button
                onClick={() => setProdLimit((prev) => prev + 60)}
                className="btn-press rounded-xl border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Xem thêm ({Math.min(60, filteredProducts.length - prodLimit)} / còn{" "}
                {filteredProducts.length - prodLimit} sản phẩm)
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUẢN LÝ & ĐIỀU CHỈNH GIÁ DỊCH VỤ */}
      {subTab === "services" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thêm mới hoặc điều chỉnh giá dịch vụ Spa, Khám bệnh, Tiêm Vaccine
              và Thuốc chích — tự đồng bộ sang POS Bán hàng.
            </p>
            <button
              onClick={openNewService}
              className="btn-press inline-flex items-center gap-1.5 self-start whitespace-nowrap rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Thêm dịch vụ
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
            <input
              value={svcSearch}
              onChange={(e) => {
                setSvcSearch(e.target.value);
                setSvcLimit(60);
              }}
              placeholder="Tìm tên dịch vụ, thuốc chích, phẫu thuật..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={svcCatFilter}
              onChange={(e) => {
                setSvcCatFilter(e.target.value);
                setSvcLimit(60);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Mọi nhóm dịch vụ ({services.length})</option>
              <option value="spa">Dịch vụ Spa</option>
              <option value="clinic">Khám bệnh & Phẫu thuật</option>
              <option value="injection">Thuốc chích & Điều trị</option>
              <option value="vaccine">Tiêm Vaccine</option>
              <option value="boarding">Lưu chuồng / Khách sạn</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.slice(0, svcLimit).map((s) => (
              <div
                key={s.id}
                className="card-interactive flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="whitespace-nowrap rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {SERVICE_CAT_LABELS[s.category]}
                    </span>
                    <span className="whitespace-nowrap text-xs text-slate-500">
                      {s.durationMinutes} phút
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {s.name}
                  </h3>
                  <p className="mt-1 text-base font-extrabold text-blue-600 dark:text-blue-400">
                    {formatVnd(s.price)}
                  </p>
                </div>
                <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <button
                    onClick={() => openEditService(s)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Edit3 className="h-3 w-3" /> Sửa giá
                  </button>
                  <button
                    onClick={() => onDeleteService(s.id)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          {filteredServices.length > svcLimit && (
            <div className="flex justify-center">
              <button
                onClick={() => setSvcLimit((prev) => prev + 60)}
                className="btn-press rounded-xl border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Xem thêm ({Math.min(60, filteredServices.length - svcLimit)} / còn{" "}
                {filteredServices.length - svcLimit} dịch vụ)
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2B: TOA THUỐC MẪU THÔNG MINH THEO CÂN NẶNG */}
      {subTab === "prescriptions" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 rounded-2xl border border-violet-200/80 bg-violet-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-violet-900/60 dark:bg-violet-950/30">
            <div>
              <h3 className="text-sm font-bold text-violet-900 dark:text-violet-200">
                Toa thuốc mẫu thông minh (Tự khớp giá theo cân nặng bé)
              </h3>
              <p className="text-xs text-violet-700/90 dark:text-violet-300/80">
                Lưu sẵn phác đồ thuốc chích theo bệnh thường gặp. Khi bác sĩ bấm
                chọn toa trên POS, hệ thống tự động khớp đúng mức giá theo kg của
                bé chỉ trong 1 bấm!
              </p>
            </div>
            <button
              onClick={openNewRx}
              className="btn-press inline-flex shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              Tạo toa thuốc mẫu
            </button>
          </div>

          {prescriptionTemplates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <Syringe className="mx-auto h-8 w-8 text-violet-400" />
              <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                Chưa có toa thuốc mẫu nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Bấm &quot;Tạo toa thuốc mẫu&quot; để lưu sẵn các toa hay dùng (VD:
                Viêm phổi, Parvo/Tiêu chảy, Hậu phẫu triệt sản...).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {prescriptionTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="card-interactive flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        {tpl.diseaseGroup}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {tpl.items.length} thuốc / DV
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                      {tpl.name}
                    </h4>
                    {tpl.notes && (
                      <p className="mt-0.5 text-xs italic text-slate-500">
                        {tpl.notes}
                      </p>
                    )}
                    <ul className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {tpl.items.map((it, i) => (
                        <li key={i} className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            • {it.baseName}{" "}
                            {it.itemType === "service_group" && (
                              <span className="rounded bg-emerald-100 px-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                Theo kg
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 font-bold text-slate-500">
                            x{it.qty}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <button
                      onClick={() => openEditRx(tpl)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Edit3 className="h-3 w-3" /> Sửa toa
                    </button>
                    <button
                      onClick={() => onDeletePrescriptionTemplate(tpl.id)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FORM LỚN NHẬP CÙNG LÚC NHIỀU SẢN PHẨM TỪ 1 NHÀ CUNG CẤP */}
      {subTab === "import" && (
        <form
          onSubmit={handleSubmitMultiImport}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Phiếu Nhập Hàng Nhiều Sản Phẩm
              </h3>
              <p className="text-xs text-slate-500">
                Chọn 1 nhà cung cấp và thêm nhiều dòng hàng hóa cùng lúc kèm Mã
                lô & Hạn sử dụng (Date).
              </p>
            </div>
            <button
              type="button"
              onClick={addImportRow}
              className="btn-press inline-flex items-center gap-1.5 self-start rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Thêm dòng sản phẩm
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    {s.name} ({s.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ghi chú phiếu nhập
              </label>
              <input
                value={impNotes}
                onChange={(e) => setImpNotes(e.target.value)}
                placeholder="VD: Đợt nhập hàng tháng 12, thanh toán chuyển khoản..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Danh sách nhiều dòng sản phẩm nhập */}
          <div className="space-y-3">
            {importRows.map((row, idx) => (
              <div
                key={row.key}
                className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end dark:border-slate-700 dark:bg-slate-800/50"
              >
                <div className="sm:col-span-4">
                  <label className="text-[11px] font-semibold text-slate-500">
                    #{idx + 1} Sản phẩm
                  </label>
                  <select
                    value={row.productId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      const prod = products.find((p) => p.id === pid);
                      updateImportRow(row.key, {
                        productId: pid,
                        costPrice: prod?.costPrice ?? row.costPrice,
                      });
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Tồn: {p.stockQty})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:col-span-4">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">
                      SL nhập
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={row.qty}
                      onChange={(e) =>
                        updateImportRow(row.key, {
                          qty: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">
                      Giá nhập (VNĐ)
                    </label>
                    <input
                      type="number"
                      value={row.costPrice}
                      onChange={(e) =>
                        updateImportRow(row.key, {
                          costPrice: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:col-span-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label className="text-[11px] font-semibold text-slate-500">
                      Mã lô
                    </label>
                    <input
                      value={row.batchCode}
                      onChange={(e) =>
                        updateImportRow(row.key, { batchCode: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">
                      HSD (Date)
                    </label>
                    <input
                      type="date"
                      value={row.expiryDate}
                      onChange={(e) =>
                        updateImportRow(row.key, { expiryDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between sm:col-span-1 sm:justify-end">
                  <span className="text-xs font-bold text-blue-600 sm:hidden">
                    {formatVnd(row.qty * row.costPrice)}
                  </span>
                  {importRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeImportRow(row.key)}
                      className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500">
                Tổng {importRows.length} dòng sản phẩm
              </p>
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                Tổng tiền nhập: {formatVnd(totalImportCost)}
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting || importRows.length === 0}
              className="btn-press rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
            >
              {submitting
                ? "Đang nhập kho..."
                : "Xác nhận Nhập toàn bộ phiếu vào Kho"}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: CẢNH BÁO HẠN SỬ DỤNG */}
      {subTab === "expiry" && (
        <div className="space-y-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            {[
              { id: "all", label: "Tất cả lô" },
              { id: "expired", label: "Đã hết hạn" },
              { id: "soon", label: "Sắp hết hạn (≤ 30 ngày)" },
              { id: "ok", label: "Còn hạn dài" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setExpiryFilter(f.id)}
                className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold ${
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
              Chưa có lô hàng nào có hạn sử dụng.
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
                          Lô: {b.batchCode} • SL: {b.qtyRemaining}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${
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
                            : `HSD: ${b.expiryDate}`
                          : "Không HSD"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: NHÀ CUNG CẤP */}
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
              Chưa có nhà cung cấp nào.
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

      {/* TAB 6: LỊCH SỬ KHO */}
      {subTab === "logs" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="min-w-0">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Loại biến động
              </label>
              <select
                value={logTypeFilter}
                onChange={(e) => setLogTypeFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">Tất cả biến động</option>
                <option value="in">Chỉ Nhập kho (+)</option>
                <option value="out">Chỉ Xuất / Bán (-)</option>
              </select>
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Từ ngày
              </label>
              <input
                type="date"
                value={logFromDate}
                onChange={(e) => setLogFromDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Đến ngày
              </label>
              <input
                type="date"
                value={logToDate}
                onChange={(e) => setLogToDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredLogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                Chưa có lịch sử biến động kho.
              </div>
            ) : (
              filteredLogs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900 dark:text-white">
                      {l.productName}
                    </p>
                    <p className="truncate text-slate-500">
                      {l.createdAt} • {l.reason}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 font-extrabold ${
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

      {/* Modal Thêm / Sửa Hàng hóa */}
      <SpringModal
        open={openProdModal}
        onClose={() => setOpenProdModal(false)}
        title={editingId ? "Chỉnh sửa hàng hóa" : "Thêm hàng hóa Petshop / Thuốc"}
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
          <input
            required
            value={pName}
            onChange={(e) => setPName(e.target.value)}
            placeholder="Tên sản phẩm *"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={pSku}
              onChange={(e) => setPSku(e.target.value)}
              placeholder="Mã SKU"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              value={pBarcode}
              onChange={(e) => setPBarcode(e.target.value)}
              placeholder="Mã vạch Barcode"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={pCat}
              onChange={(e) =>
                setPCat(e.target.value as "food" | "accessory" | "medicine" | "hygiene")
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="food">Thức ăn / Pate</option>
              <option value="medicine">Thuốc thú y</option>
              <option value="accessory">Phụ kiện</option>
              <option value="hygiene">Sữa tắm / Vệ sinh</option>
            </select>
            <input
              value={pUnit}
              onChange={(e) => setPUnit(e.target.value)}
              placeholder="Đơn vị (gói, túi, chai)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Giá vốn (VNĐ)</label>
              <MoneyInput
                value={Number(pCost) || 0}
                onValueChange={(val) => setPCost(String(val))}
                className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Giá bán (VNĐ)</label>
              <MoneyInput
                value={Number(pSell) || 0}
                onValueChange={(val) => setPSell(String(val))}
                className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Tồn kho</label>
              <input
                type="number"
                value={pStock}
                onChange={(e) => setPStock(e.target.value)}
                className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Cảnh báo tồn ≤</label>
              <input
                type="number"
                value={pLow}
                onChange={(e) => setPLow(e.target.value)}
                className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Lưu hàng hóa
          </button>
        </form>
      </SpringModal>

      {/* Modal Thêm / Sửa Dịch vụ */}
      <SpringModal
        open={openSvcModal}
        onClose={() => setOpenSvcModal(false)}
        title={editingSvcId ? "Chỉnh sửa giá dịch vụ" : "Thêm dịch vụ mới"}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!sName.trim()) return;
            setSubmitting(true);
            try {
              await onSaveService({
                id: editingSvcId,
                name: sName,
                category: sCat,
                price: Number(sPrice) || 0,
                durationMinutes: Number(sDuration) || 30,
              });
              setOpenSvcModal(false);
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên dịch vụ *
            </label>
            <input
              required
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              placeholder="VD: Cắt tỉa Poodle trên 5kg, Chích thuốc hạ sốt..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Phân nhóm (hiển thị đúng tab trên POS)
            </label>
            <select
              value={sCat}
              onChange={(e) =>
                setSCat(
                  e.target.value as
                    | "clinic"
                    | "vaccine"
                    | "injection"
                    | "spa"
                    | "boarding"
                )
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="spa">Dịch vụ Spa & Cắt tỉa</option>
              <option value="clinic">Khám bệnh</option>
              <option value="vaccine">Tiêm Vaccine / Tẩy giun</option>
              <option value="injection">Thuốc chích & Điều trị</option>
              <option value="boarding">Lưu chuồng</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Giá dịch vụ (VNĐ) *
              </label>
              <MoneyInput
                required
                allowEmptyZero
                value={Number(sPrice) || 0}
                onValueChange={(val) => setSPrice(val ? String(val) : "")}
                placeholder="150.000"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Thời lượng (phút)
              </label>
              <input
                type="number"
                value={sDuration}
                onChange={(e) => setSDuration(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {submitting ? "Đang lưu..." : "Lưu dịch vụ"}
          </button>
        </form>
      </SpringModal>

      {/* Modal Tạo / Sửa Toa thuốc mẫu */}
      <SpringModal
        open={openRxModal}
        onClose={() => setOpenRxModal(false)}
        title={editingRxId ? "Cập nhật Toa thuốc mẫu" : "Tạo Toa thuốc mẫu mới"}
      >
        <form onSubmit={handleSubmitRx} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên toa / Bệnh thường gặp *
              </label>
              <input
                required
                value={rxName}
                onChange={(e) => setRxName(e.target.value)}
                placeholder="VD: Toa Viêm phổi / Ho khạc"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Nhóm bệnh
              </label>
              <select
                value={rxGroup}
                onChange={(e) => setRxGroup(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="Nội khoa">Nội khoa</option>
                <option value="Hô hấp">Hô hấp</option>
                <option value="Tiêu hóa / Parvo">Tiêu hóa / Parvo</option>
                <option value="Da liễu / Nấm">Da liễu / Nấm</option>
                <option value="Hậu phẫu">Hậu phẫu / Triệt sản</option>
                <option value="Tiết niệu / Thận">Tiết niệu / Thận</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Ghi chú phác đồ / Liều dùng
            </label>
            <input
              value={rxNotes}
              onChange={(e) => setRxNotes(e.target.value)}
              placeholder="VD: Chích ngày 1 lần trong 3-5 ngày, kết hợp giữ ấm..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Bộ chọn thuốc / dịch vụ thêm vào toa */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-white p-1 dark:bg-slate-900">
              {[
                { id: "service_group", label: "Thuốc theo kg" },
                { id: "service", label: "DV cố định" },
                { id: "product", label: "Hàng hóa/Thuốc" },
              ].map((src) => (
                <button
                  type="button"
                  key={src.id}
                  onClick={() => {
                    setRxPickerSource(src.id as typeof rxPickerSource);
                    setRxPickerQuery("");
                  }}
                  className={`rounded-md py-1.5 text-[11px] font-bold transition ${
                    rxPickerSource === src.id
                      ? "bg-violet-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>

            <input
              value={rxPickerQuery}
              onChange={(e) => setRxPickerQuery(e.target.value)}
              placeholder={
                rxPickerSource === "service_group"
                  ? "Tìm tên thuốc gốc (VD: Cefotaxime, Meloxicam, Dexa...)"
                  : rxPickerSource === "service"
                  ? "Tìm dịch vụ cố định (VD: Khám tổng quát, Phụ thu chích...)"
                  : "Tìm thuốc bán lẻ / vật tư..."
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />

            <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
              {rxPickerSource === "service_group" &&
                weightGroupedServices
                  .filter(
                    (g) =>
                      !rxPickerQuery ||
                      g.baseName.toLowerCase().includes(rxPickerQuery.toLowerCase())
                  )
                  .slice(0, 20)
                  .map((g) => (
                    <button
                      type="button"
                      key={g.baseName}
                      onClick={() =>
                        addRxItem({
                          itemType: "service_group",
                          baseName: g.baseName,
                          qty: 1,
                        })
                      }
                      className="flex w-full items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-left text-xs hover:bg-violet-50 dark:bg-slate-900 dark:hover:bg-violet-950/40"
                    >
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        + {g.baseName}
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {g.count} mức kg ({formatVnd(g.minPrice)}–{formatVnd(g.maxPrice)})
                      </span>
                    </button>
                  ))}

              {rxPickerSource === "service" &&
                services
                  .filter(
                    (s) =>
                      !rxPickerQuery ||
                      s.name.toLowerCase().includes(rxPickerQuery.toLowerCase())
                  )
                  .slice(0, 20)
                  .map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() =>
                        addRxItem({
                          itemType: "service",
                          baseName: s.name,
                          refId: s.id,
                          qty: 1,
                        })
                      }
                      className="flex w-full items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-left text-xs hover:bg-violet-50 dark:bg-slate-900 dark:hover:bg-violet-950/40"
                    >
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        + {s.name}
                      </span>
                      <span className="shrink-0 text-[11px] font-bold text-blue-600">
                        {formatVnd(s.price)}
                      </span>
                    </button>
                  ))}

              {rxPickerSource === "product" &&
                products
                  .filter(
                    (p) =>
                      !rxPickerQuery ||
                      p.name.toLowerCase().includes(rxPickerQuery.toLowerCase()) ||
                      p.sku.toLowerCase().includes(rxPickerQuery.toLowerCase())
                  )
                  .slice(0, 20)
                  .map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() =>
                        addRxItem({
                          itemType: "product",
                          baseName: p.name,
                          refId: p.id,
                          qty: 1,
                        })
                      }
                      className="flex w-full items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-left text-xs hover:bg-violet-50 dark:bg-slate-900 dark:hover:bg-violet-950/40"
                    >
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        + {p.name}
                      </span>
                      <span className="shrink-0 text-[11px] font-bold text-blue-600">
                        {formatVnd(p.sellPrice)}
                      </span>
                    </button>
                  ))}
            </div>
          </div>

          {/* Danh sách món đã thêm vào toa */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              Danh sách thuốc trong toa ({rxItems.length} món) *
            </p>
            {rxItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-3 text-center text-xs text-slate-400 dark:border-slate-700">
                Bấm chọn các thuốc/dịch vụ ở danh sách phía trên để thêm vào toa.
              </p>
            ) : (
              <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {rxItems.map((it, idx) => (
                  <div
                    key={`${it.itemType}-${it.baseName}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-violet-200/80 bg-violet-50/50 px-3 py-1.5 text-xs dark:border-violet-900/50 dark:bg-violet-950/30"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-slate-800 dark:text-white">
                        {it.baseName}
                      </span>
                      {it.itemType === "service_group" && (
                        <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Tự khớp kg
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setRxItems((prev) =>
                            prev
                              .map((x, i) =>
                                i === idx ? { ...x, qty: x.qty - 1 } : x
                              )
                              .filter((x) => x.qty > 0)
                          )
                        }
                        className="rounded border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-bold">{it.qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setRxItems((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, qty: x.qty + 1 } : x
                            )
                          )
                        }
                        className="rounded border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRxItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="ml-1 text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || rxItems.length === 0}
            className="btn-press w-full rounded-xl bg-violet-600 py-2.5 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-40"
          >
            {submitting ? "Đang lưu..." : "Lưu Toa thuốc mẫu"}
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
          <input
            required
            value={supName}
            onChange={(e) => setSupName(e.target.value)}
            placeholder="Tên nhà cung cấp *"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            value={supPhone}
            onChange={(e) => setSupPhone(e.target.value)}
            placeholder="Số điện thoại"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            value={supAddr}
            onChange={(e) => setSupAddr(e.target.value)}
            placeholder="Địa chỉ"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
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
