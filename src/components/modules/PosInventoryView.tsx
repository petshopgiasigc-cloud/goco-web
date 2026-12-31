"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Edit3,
  ExternalLink,
  FileHeart,
  Minus,
  PawPrint,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Save,
  ScanBarcode,
  Search,
  Send,
  Settings,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Stethoscope,
  Syringe,
  Trash2,
  User,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import {
  BoardingRoom,
  Customer,
  InvoiceRecord,
  Pet,
  PrescriptionTemplate,
  Product,
  ServiceItem,
  ShopSettings,
  StaffMember,
} from "@/types/database";
import { UnifiedPosLine } from "@/lib/gocopetService";
import { formatVnd } from "@/data/mockData";
import { SpringModal } from "@/components/ui/MotionPrimitives";
import SearchableAutocomplete from "@/components/ui/SearchableAutocomplete";
import BarcodeScannerModal from "@/components/ui/BarcodeScannerModal";
import MoneyInput from "@/components/ui/MoneyInput";
import { resolvePrescriptionTemplate } from "@/lib/prescriptionMatcher";
import { postTelegramMessage } from "@/lib/telegramNotifier";

interface PosInventoryViewProps {
  products: Product[];
  services: ServiceItem[];
  prescriptionTemplates: PrescriptionTemplate[];
  rooms: BoardingRoom[];
  customers: Customer[];
  staff: StaffMember[];
  shopSettings: ShopSettings;
  onUnifiedCheckout: (payload: {
    lines: UnifiedPosLine[];
    customerId?: string;
    docType: "invoice" | "order";
    serviceTag: "retail" | "medical" | "surgery" | "delivery";
    notes?: string;
    discountPercent?: number;
    discountAmount: number;
    paymentMethod: "cash" | "transfer" | "card";
    isDebt: boolean;
    medicalRecord?: {
      petId: string;
      vetId: string;
      recordType: "exam" | "vaccine" | "deworm" | "spa_note";
      diagnosis: string;
      medicineOrVaccine: string;
      nextDueDate: string;
    };
  }) => Promise<InvoiceRecord | null>;
  onSettleDebt: (customer: Customer, payAmount: number) => Promise<void>;
  onSaveShopSettings: (settings: ShopSettings) => Promise<void>;
  onQuickCreateCustomerWithPet: (payload: {
    fullName: string;
    phone: string;
    zaloOrFb: string;
    petName?: string;
    petSpecies?: "dog" | "cat" | "other";
    petBreed?: string;
  }) => Promise<string | null>;
  canEdit: boolean;
  canDelete: boolean;
  onUpdateCustomer: (
    id: string,
    payload: { fullName: string; phone: string; zaloOrFb: string; address: string }
  ) => Promise<void>;
  onDeleteCustomer: (id: string) => Promise<void>;
  onCreatePet: (payload: {
    customerId: string;
    name: string;
    species: "dog" | "cat" | "other";
    breed: string;
    weightKg: number;
    allergies: string;
    photoFile?: File | null;
  }) => Promise<void>;
  onUpdatePet: (
    id: string,
    payload: {
      name: string;
      species: "dog" | "cat" | "other";
      breed: string;
      weightKg: number;
      allergies: string;
      photoFile?: File | null;
    }
  ) => Promise<void>;
  onDeletePet: (id: string) => Promise<void>;
  onOpenCustomerProfile?: (customerId: string) => void;
  pendingPosPrefill?: PosPrefillPayload | null;
  onConsumePosPrefill?: () => void;
}

export interface PosPrefillPayload {
  title?: string;
  customerId?: string;
  petId?: string;
  docType: "invoice" | "order";
  serviceTag: "retail" | "medical" | "surgery" | "delivery";
  notes?: string;
  lines: UnifiedPosLine[];
}

interface PosDraftTab {
  id: string;
  name: string;
  selectedCustomerId: string;
  docType: "invoice" | "order";
  serviceTag: "retail" | "medical" | "surgery" | "delivery";
  lines: UnifiedPosLine[];
  discountType: "percent" | "amount";
  discountValue: number;
  paymentMethod: "cash" | "transfer" | "card";
  isDebt: boolean;
  orderNotes: string;
  saveMedical: boolean;
  medPetId: string;
  medVetId: string;
  medDiagnosis: string;
  medMedicine: string;
  medNextDue: string;
}

const POS_DRAFTS_STORAGE_KEY = "gocopet-pos-drafts-v1";

function createEmptyDraft(index: number, defaultVetId: string): PosDraftTab {
  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `Hóa đơn ${index}`,
    selectedCustomerId: "",
    docType: "invoice",
    serviceTag: "retail",
    lines: [],
    discountType: "amount",
    discountValue: 0,
    paymentMethod: "cash",
    isDebt: false,
    orderNotes: "",
    saveMedical: true,
    medPetId: "",
    medVetId: defaultVetId,
    medDiagnosis: "",
    medMedicine: "",
    medNextDue: "",
  };
}

export default function PosInventoryView({
  products,
  services,
  prescriptionTemplates,
  rooms,
  customers,
  staff,
  shopSettings,
  onUnifiedCheckout,
  onSettleDebt,
  onSaveShopSettings,
  onQuickCreateCustomerWithPet,
  canEdit,
  canDelete,
  onUpdateCustomer,
  onDeleteCustomer,
  onCreatePet,
  onUpdatePet,
  onDeletePet,
  onOpenCustomerProfile,
  pendingPosPrefill,
  onConsumePosPrefill,
}: PosInventoryViewProps) {
  // Quản lý nhiều Hóa đơn lưu tạm kiểu KiotViet + tự động lưu localStorage chống tắt máy đột ngột
  const defaultVetId = staff[0]?.id ?? "";
  const [drafts, setDrafts] = useState<PosDraftTab[]>(() => [
    createEmptyDraft(1, defaultVetId),
  ]);
  const [activeDraftId, setActiveDraftId] = useState<string>("");
  const [draftsHydrated, setDraftsHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(POS_DRAFTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          drafts?: PosDraftTab[];
          activeDraftId?: string;
        };
        if (Array.isArray(parsed.drafts) && parsed.drafts.length > 0) {
          setDrafts(parsed.drafts);
          setActiveDraftId(
            parsed.activeDraftId &&
              parsed.drafts.some((d) => d.id === parsed.activeDraftId)
              ? parsed.activeDraftId
              : parsed.drafts[0].id
          );
          setDraftsHydrated(true);
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    setActiveDraftId((prev) => prev || drafts[0]?.id || "");
    setDraftsHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draftsHydrated) return;
    try {
      localStorage.setItem(
        POS_DRAFTS_STORAGE_KEY,
        JSON.stringify({ drafts, activeDraftId })
      );
    } catch {
      // ignore quota error
    }
  }, [drafts, activeDraftId, draftsHydrated]);

  // Nhận dữ liệu tạo hóa đơn từ Sao chép Hóa đơn hoặc từ Đặt lịch hoàn thành
  useEffect(() => {
    if (!draftsHydrated || !pendingPosPrefill) return;
    setDrafts((prev) => {
      const current = prev.find((d) => d.id === activeDraftId) ?? prev[0];
      const isCurrentEmpty =
        current &&
        current.lines.length === 0 &&
        !current.selectedCustomerId &&
        !current.orderNotes;

      if (isCurrentEmpty) {
        const updated: PosDraftTab = {
          ...current,
          name: pendingPosPrefill.title || current.name,
          selectedCustomerId: pendingPosPrefill.customerId ?? "",
          medPetId: pendingPosPrefill.petId ?? "",
          docType: pendingPosPrefill.docType,
          serviceTag: pendingPosPrefill.serviceTag,
          orderNotes: pendingPosPrefill.notes ?? "",
          lines: pendingPosPrefill.lines,
        };
        setActiveDraftId(updated.id);
        return prev.map((d) => (d.id === current.id ? updated : d));
      }

      const nextNum =
        prev.reduce((max, d) => {
          const m = d.name.match(/(\d+)$/);
          return Math.max(max, m ? Number(m[1]) : 0);
        }, prev.length) + 1;
      const fresh = createEmptyDraft(nextNum, defaultVetId);
      const filled: PosDraftTab = {
        ...fresh,
        name: pendingPosPrefill.title || fresh.name,
        selectedCustomerId: pendingPosPrefill.customerId ?? "",
        medPetId: pendingPosPrefill.petId ?? "",
        docType: pendingPosPrefill.docType,
        serviceTag: pendingPosPrefill.serviceTag,
        orderNotes: pendingPosPrefill.notes ?? "",
        lines: pendingPosPrefill.lines,
      };
      setActiveDraftId(filled.id);
      return [...prev, filled];
    });
    onConsumePosPrefill?.();
  }, [
    draftsHydrated,
    pendingPosPrefill,
    activeDraftId,
    defaultVetId,
    onConsumePosPrefill,
  ]);

  const currentDraft =
    drafts.find((d) => d.id === activeDraftId) ?? drafts[0];

  const updateCurrentDraft = (
    updater: (draft: PosDraftTab) => PosDraftTab
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === currentDraft.id ? updater(d) : d))
    );
  };

  const selectedCustomerId = currentDraft.selectedCustomerId;
  const setSelectedCustomerId = (val: string) =>
    updateCurrentDraft((d) => ({ ...d, selectedCustomerId: val }));
  const docType = currentDraft.docType;
  const setDocType = (val: "invoice" | "order") =>
    updateCurrentDraft((d) => ({ ...d, docType: val }));
  const serviceTag = currentDraft.serviceTag;
  const setServiceTag = (val: "retail" | "medical" | "surgery" | "delivery") =>
    updateCurrentDraft((d) => ({ ...d, serviceTag: val }));
  const lines = currentDraft.lines;
  const setLines = (
    updater:
      | UnifiedPosLine[]
      | ((prev: UnifiedPosLine[]) => UnifiedPosLine[])
  ) =>
    updateCurrentDraft((d) => ({
      ...d,
      lines: typeof updater === "function" ? updater(d.lines) : updater,
    }));
  const discountType = currentDraft.discountType;
  const setDiscountType = (val: "percent" | "amount") =>
    updateCurrentDraft((d) => ({ ...d, discountType: val }));
  const discountValue = currentDraft.discountValue;
  const setDiscountValue = (val: number) =>
    updateCurrentDraft((d) => ({ ...d, discountValue: val }));
  const paymentMethod = currentDraft.paymentMethod;
  const setPaymentMethod = (val: "cash" | "transfer" | "card") =>
    updateCurrentDraft((d) => ({ ...d, paymentMethod: val }));
  const isDebt = currentDraft.isDebt;
  const setIsDebt = (val: boolean) =>
    updateCurrentDraft((d) => ({ ...d, isDebt: val }));
  const orderNotes = currentDraft.orderNotes;
  const setOrderNotes = (val: string) =>
    updateCurrentDraft((d) => ({ ...d, orderNotes: val }));
  const saveMedical = currentDraft.saveMedical;
  const setSaveMedical = (val: boolean) =>
    updateCurrentDraft((d) => ({ ...d, saveMedical: val }));
  const medPetId = currentDraft.medPetId;
  const setMedPetId = (val: string) =>
    updateCurrentDraft((d) => ({ ...d, medPetId: val }));
  const medVetId = currentDraft.medVetId || defaultVetId;
  const setMedVetId = (val: string) =>
    updateCurrentDraft((d) => ({ ...d, medVetId: val }));
  const medDiagnosis = currentDraft.medDiagnosis;
  const setMedDiagnosis = (val: string) =>
    updateCurrentDraft((d) => ({ ...d, medDiagnosis: val }));
  const medMedicine = currentDraft.medMedicine;
  const setMedMedicine = (val: string) =>
    updateCurrentDraft((d) => ({ ...d, medMedicine: val }));
  const medNextDue = currentDraft.medNextDue;
  const setMedNextDue = (val: string) =>
    updateCurrentDraft((d) => ({ ...d, medNextDue: val }));

  const handleAddDraftTab = () => {
    const nextNum =
      drafts.reduce((max, d) => {
        const m = d.name.match(/(\d+)$/);
        return Math.max(max, m ? Number(m[1]) : 0);
      }, drafts.length) + 1;
    const created = createEmptyDraft(nextNum, defaultVetId);
    setDrafts((prev) => [...prev, created]);
    setActiveDraftId(created.id);
  };

  const handleCloseDraftTab = (tabId: string) => {
    const target = drafts.find((d) => d.id === tabId);
    if (
      target &&
      target.lines.length > 0 &&
      !window.confirm(
        `Đóng "${target.name}" đang có ${target.lines.length} món chưa thanh toán?`
      )
    ) {
      return;
    }
    if (drafts.length <= 1) {
      const fresh = createEmptyDraft(1, defaultVetId);
      setDrafts([fresh]);
      setActiveDraftId(fresh.id);
      return;
    }
    const idx = drafts.findIndex((d) => d.id === tabId);
    const remaining = drafts.filter((d) => d.id !== tabId);
    setDrafts(remaining);
    if (activeDraftId === tabId) {
      const nextTab = remaining[Math.max(0, idx - 1)] ?? remaining[0];
      setActiveDraftId(nextTab.id);
    }
  };

  // Phần giữa: Danh mục hàng hóa & dịch vụ
  const [activeCat, setActiveCat] = useState<
    "all" | "prescriptions" | "spa" | "clinic" | "injection" | "goods" | "boarding"
  >("all");
  const [goodsSubFilter, setGoodsSubFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [rxWeightKg, setRxWeightKg] = useState<number>(4);
  const [posLimit, setPosLimit] = useState(48);

  // Giỏ hàng modal (mobile)
  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2>(1);

  const [tgTesting, setTgTesting] = useState(false);
  const [tgTestMsg, setTgTestMsg] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [printInvoice, setPrintInvoice] = useState<InvoiceRecord | null>(null);
  const [printSize, setPrintSize] = useState<"k80" | "a5">("k80");

  // Cài đặt VietQR & Thêm/Sửa khách + Thú cưng ngay trên POS
  const [openSettingsModal, setOpenSettingsModal] = useState(false);
  const [draftSettings, setDraftSettings] =
    useState<ShopSettings>(shopSettings);
  const [openQuickCusModal, setOpenQuickCusModal] = useState(false);
  const [qCusName, setQCusName] = useState("");
  const [qCusPhone, setQCusPhone] = useState("");
  const [qCusZalo, setQCusZalo] = useState("");
  const [qPetName, setQPetName] = useState("");
  const [qPetSpecies, setQPetSpecies] = useState<"dog" | "cat" | "other">("dog");
  const [qPetBreed, setQPetBreed] = useState("");

  // Modal sửa khách hàng trực tiếp tại POS
  const [openEditCusModal, setOpenEditCusModal] = useState(false);
  const [eCusName, setECusName] = useState("");
  const [eCusPhone, setECusPhone] = useState("");
  const [eCusZalo, setECusZalo] = useState("");
  const [eCusAddress, setECusAddress] = useState("");

  // Modal thêm / sửa thú cưng trực tiếp tại POS
  const [openPosPetModal, setOpenPosPetModal] = useState(false);
  const [editingPosPetId, setEditingPosPetId] = useState<string | null>(null);
  const [pPetName, setPPetName] = useState("");
  const [pPetSpecies, setPPetSpecies] = useState<"dog" | "cat" | "other">("dog");
  const [pPetBreed, setPPetBreed] = useState("");
  const [pPetWeight, setPPetWeight] = useState("");
  const [pPetAllergies, setPPetAllergies] = useState("");

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
  const hasMedicalItemsInCart =
    serviceTag === "medical" ||
    serviceTag === "surgery" ||
    lines.some(
      (l) =>
        l.itemType === "service" &&
        services.some(
          (s) =>
            s.id === l.refId &&
            (s.category === "clinic" ||
              s.category === "vaccine" ||
              s.category === "injection")
        )
    );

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

  const updateLinePrice = (id: string, nextPrice: number) => {
    const clean = Math.max(0, Number.isFinite(nextPrice) ? Math.round(nextPrice) : 0);
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, unitPrice: clean } : line))
    );
  };

  const applyScannedOrEnteredCode = (rawCode: string): boolean => {
    const code = rawCode.trim().toLowerCase();
    if (!code) return false;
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
      return true;
    }
    return false;
  };

  const handleUnifiedSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (applyScannedOrEnteredCode(searchQuery)) {
      setSearchQuery("");
    }
  };

  // Lấy cân nặng hiệu lực cho Toa thuốc mẫu (ưu tiên cân nặng của bé đang chọn)
  const selectedPet =
    selectedCustomer?.pets.find((p) => p.id === medPetId) ??
    selectedCustomer?.pets[0];
  const effectiveWeightKg =
    selectedPet && selectedPet.weightKg > 0 ? selectedPet.weightKg : rxWeightKg;

  const applyPrescriptionTemplate = (tpl: PrescriptionTemplate) => {
    const resolved = resolvePrescriptionTemplate(
      tpl,
      effectiveWeightKg,
      services,
      products
    );
    if (resolved.length === 0) return;
    setLines((prev) => {
      const next = [...prev];
      for (const item of resolved) {
        const idx = next.findIndex((l) => l.id === item.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], qty: next[idx].qty + item.qty };
        } else {
          next.push(item);
        }
      }
      return next;
    });
    if (serviceTag === "retail") {
      setServiceTag("medical");
    }
  };

  const totalQty = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const discountAmount =
    discountType === "percent"
      ? Math.round((subtotal * Math.min(100, Math.max(0, discountValue))) / 100)
      : Math.min(subtotal, Math.max(0, Math.round(discountValue)));
  const total = Math.max(0, subtotal - discountAmount);

  const qrMemo = encodeURIComponent(
    `GOCOPET ${Date.now().toString().slice(-4)}`
  );
  const vietQrUrl =
    shopSettings.bankAccount && total > 0
      ? `https://img.vietqr.io/image/${shopSettings.bankCode}-${shopSettings.bankAccount}-compact2.png?amount=${total}&addInfo=${qrMemo}&accountName=${encodeURIComponent(
          shopSettings.bankOwner
        )}`
      : null;

  const openCartFlow = (startStep: 1 | 2) => {
    if (selectedCustomer && selectedCustomer.pets.length > 0 && !medPetId) {
      setMedPetId(selectedCustomer.pets[0].id);
    }
    setCheckoutStep(startStep);
    setCartModalOpen(true);
  };

  const handleConfirmCheckout = async () => {
    if (lines.length === 0) return;
    if (isDebt && !selectedCustomerId) return;
    setSubmitting(true);
    try {
      const targetPetId = medPetId || selectedCustomer?.pets[0]?.id;
      const shouldSaveMedical =
        hasMedicalItemsInCart &&
        saveMedical &&
        Boolean(selectedCustomerId) &&
        Boolean(targetPetId) &&
        Boolean(medDiagnosis.trim());

      const inv = await onUnifiedCheckout({
        lines,
        customerId: selectedCustomerId || undefined,
        docType,
        serviceTag,
        notes: orderNotes,
        discountPercent: discountType === "percent" ? discountValue : 0,
        discountAmount,
        paymentMethod,
        isDebt,
        medicalRecord: shouldSaveMedical
          ? {
              petId: targetPetId!,
              vetId: medVetId,
              recordType: "exam",
              diagnosis: medDiagnosis,
              medicineOrVaccine:
                medMedicine ||
                lines.map((l) => l.itemName).join(", "),
              nextDueDate: medNextDue,
            }
          : undefined,
      });

      // Đóng tab hóa đơn vừa thanh toán (hoặc reset về trống nếu là tab duy nhất)
      if (drafts.length > 1) {
        const remaining = drafts.filter((d) => d.id !== currentDraft.id);
        setDrafts(remaining);
        setActiveDraftId(remaining[0].id);
      } else {
        const fresh = createEmptyDraft(1, defaultVetId);
        setDrafts([fresh]);
        setActiveDraftId(fresh.id);
      }
      setCartModalOpen(false);
      setCheckoutStep(1);

      if (inv) {
        setPrintInvoice({
          ...inv,
          customerName: selectedCustomer?.fullName ?? "Khách lẻ",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const spaServices = services.filter(
    (s) =>
      s.category === "spa" &&
      (!searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  const clinicServices = services.filter(
    (s) =>
      (s.category === "clinic" || s.category === "vaccine") &&
      (!searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  const injectionServices = services.filter(
    (s) =>
      s.category === "injection" &&
      (!searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  const filteredProducts = products.filter((p) => {
    if (goodsSubFilter !== "all" && p.category !== goodsSubFilter) return false;
    if (
      searchQuery &&
      !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    )
      return false;
    return true;
  });

  const getQtyInCart = (id: string) =>
    lines.find((l) => l.id === id)?.qty ?? 0;

  return (
    <div className="pb-44 lg:flex lg:items-start lg:gap-4 lg:pb-4">
      <div className="min-w-0 flex-1 space-y-3.5">
      {/* 1 & 2. ĐẦU TRANG CỐ ĐỊNH NHỎ GỌN: TAB LƯU TẠM + KHÁCH HÀNG + TAG ĐƠN + TÌM KIẾM + BỘ LỌC */}
      <div className="glass-surface sticky top-16 z-20 space-y-1.5 rounded-2xl border border-slate-200/90 p-2 shadow-sm sm:space-y-2 sm:p-2.5 dark:border-slate-800">
        {/* Thanh Hóa đơn lưu tạm kiểu KiotViet */}
        <div className="flex items-center gap-1.5 border-b border-slate-200/80 pb-1.5 dark:border-slate-800">
          <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto">
            {drafts.map((tab) => {
              const isActive = tab.id === currentDraft.id;
              const tabCus = customers.find((c) => c.id === tab.selectedCustomerId);
              const tabQty = tab.lines.reduce((s, l) => s + l.qty, 0);
              return (
                <div
                  key={tab.id}
                  onClick={() => setActiveDraftId(tab.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setActiveDraftId(tab.id);
                  }}
                  className={`group flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                    isActive
                      ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <span className="max-w-[120px] truncate">
                    {tabCus ? `${tab.name} • ${tabCus.fullName}` : tab.name}
                  </span>
                  {tab.serviceTag === "medical" && (
                    <Stethoscope
                      className={`h-3 w-3 shrink-0 ${
                        isActive ? "text-violet-200" : "text-violet-500"
                      }`}
                    />
                  )}
                  {tabQty > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                      }`}
                    >
                      {tabQty}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCloseDraftTab(tab.id);
                    }}
                    title="Đóng hóa đơn tạm này"
                    className={`rounded-full p-0.5 transition ${
                      isActive
                        ? "hover:bg-white/20"
                        : "text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700"
                    }`}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              onClick={handleAddDraftTab}
              title="Thêm hóa đơn tạm mới (chuyển đơn kiểu KiotViet)"
              className="btn-press inline-flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-blue-400 bg-blue-50/70 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Plus className="h-3 w-3" />
              <span className="hidden sm:inline">Thêm HĐ</span>
            </button>
          </div>
          <span
            title="Mọi hóa đơn tạm được tự động lưu trên máy, không mất khi tắt máy đột ngột"
            className="hidden shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline-flex dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <Save className="h-2.5 w-2.5" />
            Lưu tạm
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {/* Hàng 1: Tìm khách hàng + Khách mới + Cài VietQR (nhỏ gọn) */}
          <div className="flex items-center gap-1.5">
            <SearchableAutocomplete
              className="flex-1"
              options={customers.map((c) => ({
                id: c.id,
                label: `${c.fullName} — ${c.phone}`,
                subLabel:
                  c.pets.length > 0
                    ? `Bé: ${c.pets.map((p) => p.name).join(", ")}`
                    : "Chưa có thú cưng",
                badge:
                  (c.debtAmount ?? 0) > 0
                    ? `Nợ ${formatVnd(c.debtAmount ?? 0)}`
                    : undefined,
                searchKeywords: `${c.phone} ${c.pets
                  .map((p) => p.name)
                  .join(" ")}`,
              }))}
              value={selectedCustomerId}
              onChange={(cid) => {
                setSelectedCustomerId(cid);
                const c = customers.find((x) => x.id === cid);
                setMedPetId(c?.pets[0]?.id ?? "");
              }}
              placeholder="Gõ tên/SĐT khách (để trống = Khách lẻ)..."
              emptyText="Không có sẵn khách này"
              createNewLabel="Thêm khách mới"
              onCreateNew={(typed) => {
                const isPhone = /^[0-9\s+.-]{6,}$/.test(typed);
                setQCusName(isPhone ? "" : typed);
                setQCusPhone(isPhone ? typed : "");
                setQCusZalo("");
                setQPetName("");
                setQPetBreed("");
                setOpenQuickCusModal(true);
              }}
            />
            <button
              type="button"
              onClick={() => {
                setQCusName("");
                setQCusPhone("");
                setQCusZalo("");
                setQPetName("");
                setQPetBreed("");
                setOpenQuickCusModal(true);
              }}
              title="Thêm khách hàng mới"
              className="btn-press inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Khách mới</span>
            </button>
            {selectedCustomerId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomerId("");
                  setMedPetId("");
                }}
                className="btn-press h-9 shrink-0 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Khách lẻ
              </button>
            )}
            <button
              onClick={() => {
                setDraftSettings(shopSettings);
                setOpenSettingsModal(true);
              }}
              title="Cài đặt VietQR & Hóa đơn"
              className="btn-press h-9 shrink-0 rounded-xl border border-slate-200 bg-white px-2.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Thanh thông tin Khách hàng & Thú cưng ngay trên POS (thu gọn) */}
          {selectedCustomer && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-blue-200/80 bg-blue-50/50 px-2.5 py-1.5 text-[11px] dark:border-blue-900/60 dark:bg-blue-950/30">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenCustomerProfile?.(selectedCustomer.id)}
                  title="Xem hồ sơ & lịch sử mua hàng của khách"
                  className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline dark:text-blue-300"
                >
                  <User className="h-3.5 w-3.5" />
                  {selectedCustomer.fullName} ({selectedCustomer.phone})
                  {onOpenCustomerProfile && (
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  )}
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                {selectedCustomer.pets.map((pet) => {
                  const isPicked =
                    (medPetId || selectedCustomer.pets[0]?.id) === pet.id;
                  return (
                    <span
                      key={pet.id}
                      onClick={() => setMedPetId(pet.id)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                        isPicked
                          ? "border-violet-400 bg-violet-100 text-violet-800 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-200"
                          : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <PawPrint className="h-3 w-3 shrink-0" />
                      {pet.name}
                      {pet.weightKg > 0 ? ` (${pet.weightKg}kg)` : ""}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingPosPetId(pet.id);
                            setPPetName(pet.name);
                            setPPetSpecies(pet.species);
                            setPPetBreed(pet.breed);
                            setPPetWeight(String(pet.weightKg || ""));
                            setPPetAllergies(pet.allergies ?? "");
                            setOpenPosPetModal(true);
                          }}
                          title="Sửa thông tin thú cưng"
                          className="ml-0.5 text-slate-400 hover:text-blue-600"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (window.confirm(`Xóa thú cưng "${pet.name}"?`)) {
                              await onDeletePet(pet.id);
                              if (medPetId === pet.id) setMedPetId("");
                            }
                          }}
                          title="Xóa thú cưng"
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setEditingPosPetId(null);
                    setPPetName("");
                    setPPetSpecies("dog");
                    setPPetBreed("");
                    setPPetWeight("");
                    setPPetAllergies("");
                    setOpenPosPetModal(true);
                  }}
                  className="inline-flex items-center gap-0.5 rounded-lg border border-dashed border-violet-400 bg-white px-2 py-0.5 text-[11px] font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:bg-slate-900 dark:text-violet-300"
                >
                  <Plus className="h-3 w-3" />
                  Thêm bé
                </button>
              </div>
              <div className="flex items-center gap-1">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setECusName(selectedCustomer.fullName);
                      setECusPhone(selectedCustomer.phone);
                      setECusZalo(selectedCustomer.zaloOrFb);
                      setECusAddress(selectedCustomer.address ?? "");
                      setOpenEditCusModal(true);
                    }}
                    title="Sửa thông tin khách hàng"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Edit3 className="h-3 w-3 text-blue-600" />
                    Sửa khách
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        window.confirm(
                          `Xóa khách hàng "${selectedCustomer.fullName}" khỏi hệ thống?`
                        )
                      ) {
                        await onDeleteCustomer(selectedCustomer.id);
                        setSelectedCustomerId("");
                        setMedPetId("");
                      }
                    }}
                    title="Xóa khách hàng"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Cảnh báo công nợ — CHỈ HIỆN khi khách được chọn đang có nợ */}
          {selectedCustomer && (selectedCustomer.debtAmount ?? 0) > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs dark:border-rose-900/60 dark:bg-rose-950/40">
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Khách đang nợ:{" "}
                <strong className="whitespace-nowrap">
                  {formatVnd(selectedCustomer.debtAmount ?? 0)}
                </strong>
              </span>
              <button
                onClick={() =>
                  onSettleDebt(
                    selectedCustomer,
                    selectedCustomer.debtAmount ?? 0
                  )
                }
                className="btn-press whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
              >
                Thu đủ nợ ngay ✓
              </button>
            </div>
          )}

          {/* Hàng Tag đơn thu gọn (trên màn vừa/lớn gom gọn 1 hàng, trên mobile mảnh mai) */}
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-12 sm:gap-1.5">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-0.5 sm:col-span-7 dark:bg-slate-800">
              <button
                onClick={() => {
                  setDocType("invoice");
                  if (serviceTag === "delivery" || serviceTag === "surgery") {
                    setServiceTag("retail");
                  }
                }}
                className={`btn-press inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1 text-[11px] font-bold transition ${
                  docType === "invoice"
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Receipt className="h-3 w-3 shrink-0" />
                Hóa đơn
              </button>
              <button
                onClick={() => {
                  setDocType("order");
                  setServiceTag("delivery");
                }}
                className={`btn-press inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1 text-[11px] font-bold transition ${
                  docType === "order" && serviceTag !== "surgery"
                    ? "bg-amber-500 text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <ClipboardList className="h-3 w-3 shrink-0" />
                Đặt hàng
              </button>
              <button
                onClick={() => {
                  setDocType("order");
                  setServiceTag("surgery");
                }}
                className={`btn-press inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1 text-[11px] font-bold transition ${
                  docType === "order" && serviceTag === "surgery"
                    ? "bg-rose-600 text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Stethoscope className="h-3 w-3 shrink-0" />
                Lịch mổ
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-0.5 sm:col-span-5 dark:bg-slate-800">
              <button
                onClick={() => {
                  if (docType === "invoice") setServiceTag("retail");
                  else setServiceTag("delivery");
                }}
                className={`btn-press inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1 text-[11px] font-bold transition ${
                  serviceTag === "retail" || serviceTag === "delivery"
                    ? "bg-slate-900 text-white dark:bg-sky-600"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <ShoppingBag className="h-3 w-3 shrink-0" />
                Mua hàng
              </button>
              <button
                onClick={() => setServiceTag("medical")}
                className={`btn-press inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1 text-[11px] font-bold transition ${
                  serviceTag === "medical" || serviceTag === "surgery"
                    ? "bg-violet-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Stethoscope className="h-3 w-3 shrink-0" />
                Khám bệnh
              </button>
            </div>
          </div>

          {/* Nếu chọn Tag Khám bệnh → hiện gọn khung ghi nhanh bệnh án */}
          {serviceTag === "medical" && (
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-violet-200 bg-violet-50/60 p-2.5 sm:grid-cols-3 dark:border-violet-900/60 dark:bg-violet-950/30">
              <div className="flex items-center gap-1.5 text-xs font-bold text-violet-700 sm:col-span-3 dark:text-violet-300">
                <FileHeart className="h-4 w-4" />
                Ghi nhanh Bệnh án (tự lưu vào hồ sơ khi thanh toán)
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                  Thú cưng khám
                </label>
                <select
                  value={medPetId}
                  onChange={(e) => setMedPetId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-violet-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">
                    {selectedCustomer
                      ? selectedCustomer.pets.length > 0
                        ? "Chọn thú cưng..."
                        : "Khách chưa có bé"
                      : "Chọn khách trước"}
                  </option>
                  {(selectedCustomer?.pets ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.breed})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                  Triệu chứng / Chẩn đoán
                </label>
                <input
                  value={medDiagnosis}
                  onChange={(e) => setMedDiagnosis(e.target.value)}
                  placeholder="Ghi triệu chứng, chẩn đoán..."
                  className="h-9 w-full rounded-lg border border-violet-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                  Ngày hẹn tái khám / tái chủng
                </label>
                <input
                  type="date"
                  value={medNextDue}
                  onChange={(e) => setMedNextDue(e.target.value)}
                  className="h-9 w-full rounded-lg border border-violet-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* TÌM KIẾM GỘP MÃ VẠCH + BỘ LỌC (MOBILE) / TAG DANH MỤC (DESKTOP) */}
        <div className="space-y-1.5 border-t border-slate-200/80 pt-1.5 dark:border-slate-800">
        <form onSubmit={handleUnifiedSearchSubmit} className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPosLimit(48);
              }}
              placeholder="Tìm sản phẩm, dịch vụ, mã vạch..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-2.5 text-xs focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          {/* Nút Bộ lọc gọn cho Điện thoại (thay cho dãy tag dài để danh sách sản phẩm rộng hơn) */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className={`btn-press inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border px-2 text-[11px] font-bold lg:hidden ${
              activeCat !== "all" || goodsSubFilter !== "all"
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="max-w-[70px] truncate">
              {activeCat === "all" && goodsSubFilter === "all"
                ? "Bộ lọc"
                : activeCat === "prescriptions"
                ? "Toa mẫu"
                : activeCat === "spa"
                ? "Spa"
                : activeCat === "clinic"
                ? "Khám/Vac"
                : activeCat === "injection"
                ? "Thuốc chích"
                : activeCat === "boarding"
                ? "Chuồng"
                : goodsSubFilter === "food"
                ? "Thức ăn"
                : goodsSubFilter === "medicine"
                ? "Thuốc"
                : goodsSubFilter === "accessory"
                ? "Phụ kiện"
                : goodsSubFilter === "hygiene"
                ? "Vệ sinh"
                : "Hàng hóa"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            title="Quét mã vạch bằng Camera"
            className="btn-press inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
          >
            <ScanBarcode className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quét mã</span>
          </button>
        </form>

        {/* Thanh danh mục trực tiếp trên Desktop (trên Mobile nằm trong nút Bộ lọc để rộng rãi) */}
        <div className="no-scrollbar hidden items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex">
          {[
            { id: "all", label: "Tất cả" },
            { id: "prescriptions", label: `Toa thuốc mẫu (${prescriptionTemplates.length})` },
            { id: "spa", label: "Dịch vụ Spa" },
            { id: "clinic", label: "Khám bệnh & Vaccine" },
            { id: "injection", label: "Thuốc chích" },
            { id: "goods", label: "Hàng hóa Petshop" },
            { id: "boarding", label: "Lưu chuồng" },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id as typeof activeCat)}
              className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeCat === c.id
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {(activeCat === "all" || activeCat === "goods") && (
          <div className="no-scrollbar hidden items-center gap-1.5 overflow-x-auto pt-1 lg:flex">
            {[
              { id: "all", label: "Mọi hàng hóa" },
              { id: "food", label: "Thức ăn / Pate" },
              { id: "medicine", label: "Thuốc thú y" },
              { id: "accessory", label: "Phụ kiện" },
              { id: "hygiene", label: "Sữa tắm / Vệ sinh" },
            ].map((sub) => (
              <button
                key={sub.id}
                onClick={() => setGoodsSubFilter(sub.id)}
                className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  goodsSubFilter === sub.id
                    ? "border-slate-900 bg-slate-900 text-white dark:border-sky-500 dark:bg-sky-600"
                    : "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400"
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Danh sách TOA THUỐC MẪU THÔNG MINH THEO CÂN NẶNG */}
      {(activeCat === "all" || activeCat === "prescriptions") &&
        prescriptionTemplates.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                <Syringe className="h-3.5 w-3.5" />
                Toa thuốc mẫu (Tự khớp giá theo cân nặng: {effectiveWeightKg}kg)
              </h3>
              <div className="flex items-center gap-1 text-[11px]">
                <span className="text-slate-500">Cân nặng bé:</span>
                <select
                  value={rxWeightKg}
                  onChange={(e) => setRxWeightKg(Number(e.target.value))}
                  className="rounded-lg border border-violet-200 bg-white px-2 py-0.5 text-xs font-bold text-violet-700 dark:border-violet-800 dark:bg-slate-800 dark:text-violet-300"
                >
                  <option value={1.5}>&lt; 2 kg</option>
                  <option value={3}>2 - 4 kg</option>
                  <option value={6}>4 - 8 kg</option>
                  <option value={10}>8 - 12 kg</option>
                  <option value={15}>12 - 17 kg</option>
                  <option value={20}>17 - 22 kg</option>
                  <option value={25}>22 - 29 kg</option>
                  <option value={32}>29 - 36 kg</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {prescriptionTemplates
                .filter(
                  (t) =>
                    !searchQuery ||
                    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    t.diseaseGroup.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((tpl) => {
                  const previewLines = resolvePrescriptionTemplate(
                    tpl,
                    effectiveWeightKg,
                    services,
                    products
                  );
                  const estTotal = previewLines.reduce(
                    (sum, l) => sum + l.unitPrice * l.qty,
                    0
                  );
                  return (
                    <div
                      key={tpl.id}
                      className="card-interactive flex flex-col justify-between rounded-2xl border border-violet-200/90 bg-gradient-to-br from-white to-violet-50/40 p-3.5 dark:border-violet-900/60 dark:from-slate-900 dark:to-violet-950/20"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                            {tpl.diseaseGroup}
                          </span>
                          <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300">
                            {formatVnd(estTotal)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                          {tpl.name}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                          {previewLines.map((l) => `${l.itemName} (x${l.qty})`).join(" • ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyPrescriptionTemplate(tpl)}
                        className="btn-press mt-2.5 w-full rounded-xl bg-violet-600 py-1.5 text-xs font-bold text-white hover:bg-violet-700"
                      >
                        + Thêm cả toa ({previewLines.length} món) vào giỏ
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

      {/* Danh sách nhóm Dịch vụ Spa */}
      {(activeCat === "all" || activeCat === "spa") && spaServices.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400">
            Dịch vụ Spa & Cắt tỉa
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {spaServices.slice(0, posLimit).map((svc) => {
              const qty = getQtyInCart(`svc-${svc.id}`);
              return (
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
                  className={`card-interactive btn-press flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left ${
                    qty > 0
                      ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/40"
                      : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {svc.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {svc.durationMinutes} phút
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="whitespace-nowrap rounded-lg bg-pink-50 px-2 py-0.5 text-xs font-extrabold text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                      {formatVnd(svc.price)}
                    </span>
                    {qty > 0 && (
                      <span className="whitespace-nowrap rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Đã chọn: {qty}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {filteredProducts.length > posLimit && (
            <div className="flex justify-center pt-1">
              <button
                onClick={() => setPosLimit((prev) => prev + 48)}
                className="btn-press rounded-xl border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Xem thêm sản phẩm (đang hiện {posLimit}/{filteredProducts.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* Danh sách Khám bệnh & Vaccine */}
      {(activeCat === "all" || activeCat === "clinic") &&
        clinicServices.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Khám bệnh & Tiêm Vaccine
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {clinicServices.slice(0, posLimit).map((svc) => {
                const qty = getQtyInCart(`svc-${svc.id}`);
                return (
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
                    className={`card-interactive btn-press flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left ${
                      qty > 0
                        ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/40"
                        : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {svc.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {svc.durationMinutes} phút
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="whitespace-nowrap rounded-lg bg-sky-50 px-2 py-0.5 text-xs font-extrabold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                        {formatVnd(svc.price)}
                      </span>
                      {qty > 0 && (
                        <span className="whitespace-nowrap rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Đã chọn: {qty}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      {/* Danh sách Thuốc chích */}
      {(activeCat === "all" || activeCat === "injection") &&
        injectionServices.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Thuốc chích & Điều trị
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {injectionServices.slice(0, posLimit).map((svc) => {
                const qty = getQtyInCart(`svc-${svc.id}`);
                return (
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
                    className={`card-interactive btn-press flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left ${
                      qty > 0
                        ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/40"
                        : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {svc.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {svc.durationMinutes} phút
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="whitespace-nowrap rounded-lg bg-violet-50 px-2 py-0.5 text-xs font-extrabold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        {formatVnd(svc.price)}
                      </span>
                      {qty > 0 && (
                        <span className="whitespace-nowrap rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Đã chọn: {qty}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      {/* Danh sách Hàng hóa Petshop — Fix hoàn toàn lỗi xuống dòng "48 gói" */}
      {(activeCat === "all" || activeCat === "goods") && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Hàng hóa Petshop (Thức ăn, Pate, Phụ kiện, Thuốc)
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.slice(0, posLimit).map((product) => {
              const isLow = product.stockQty <= product.lowStockThreshold;
              const qty = getQtyInCart(`prod-${product.id}`);
              return (
                <div
                  key={product.id}
                  onClick={() => {
                    if (product.stockQty > 0) {
                      addLine({
                        id: `prod-${product.id}`,
                        itemType: "product",
                        refId: product.id,
                        itemName: product.name,
                        unitPrice: product.sellPrice,
                        currentStock: product.stockQty,
                      });
                    }
                  }}
                  className={`card-interactive btn-press flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 ${
                    qty > 0
                      ? "border-blue-500 bg-blue-50/40 dark:bg-blue-950/30"
                      : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {product.sku}
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isLow
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      Còn {product.stockQty} {product.unit}
                    </span>
                  </div>
                  <h4 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                    {product.name}
                  </h4>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="whitespace-nowrap text-sm font-extrabold text-blue-600 dark:text-blue-400">
                      {formatVnd(product.sellPrice)}
                    </span>
                    {qty > 0 ? (
                      <span className="whitespace-nowrap rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        x{qty}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <Plus className="h-3 w-3" /> Chọn
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {filteredProducts.length > posLimit && (
            <div className="flex justify-center pt-1">
              <button
                onClick={() => setPosLimit((prev) => prev + 48)}
                className="btn-press rounded-xl border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Xem thêm sản phẩm (đang hiện {posLimit}/{filteredProducts.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* Lưu chuồng */}
      {(activeCat === "all" || activeCat === "boarding") && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tính tiền Lưu chuồng (theo ngày)
          </h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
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
                className="card-interactive btn-press rounded-2xl border border-slate-200 bg-white p-3 text-left dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Phòng {rm.roomCode}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {rm.petName ? `Bé ${rm.petName}` : "Tính theo ngày"}
                </p>
                <p className="mt-1 whitespace-nowrap text-xs font-extrabold text-violet-600 dark:text-violet-400">
                  {formatVnd(rm.dailyRate)}/ngày
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
      </div>

      {/* 3A. PANEL GIỎ HÀNG FULL CHIỀU CAO & PHẦN CÒN LẠI CỦA MÀN HÌNH MÁY TÍNH */}
      <aside className="hidden lg:sticky lg:top-[4.75rem] lg:flex lg:h-[calc(100vh-5.5rem)] lg:w-[370px] lg:shrink-0 lg:flex-col lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:shadow-sm xl:w-[410px] 2xl:w-[460px] dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {docType === "order" ? "Đơn đặt hàng / Mổ" : "Giỏ hàng thanh toán"}
              </h3>
              <p className="text-[11px] text-slate-500">
                {selectedCustomer?.fullName ?? "Khách lẻ"} • {totalQty} món
              </p>
            </div>
          </div>
          {lines.length > 0 && (
            <button
              type="button"
              onClick={() => setLines([])}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              Xóa giỏ
            </button>
          )}
        </div>

        {/* Danh sách món đã chọn — sửa giá & SL trực tiếp */}
        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {lines.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingCart className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-xs font-medium text-slate-400">
                Bấm chọn sản phẩm, dịch vụ hoặc Toa thuốc bên trái để thêm vào giỏ.
              </p>
            </div>
          ) : (
            lines.map((line) => (
              <div
                key={line.id}
                className="rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 flex-1 font-bold text-slate-900 dark:text-white">
                    {line.itemName}
                  </p>
                  <button
                    type="button"
                    onClick={() => updateLineQty(line.id, -line.qty)}
                    className="rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400">Giá:</span>
                    <MoneyInput
                      value={line.unitPrice}
                      onValueChange={(val) => updateLinePrice(line.id, val)}
                      className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-bold text-blue-600 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateLineQty(line.id, -1)}
                      className="rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center font-bold">{line.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateLineQty(line.id, 1)}
                      className="rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="mt-1 text-right text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                  = {formatVnd(line.unitPrice * line.qty)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Khu vực Giảm giá (% hoặc VNĐ) + Thanh toán trực tiếp */}
        <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Tạm tính</span>
            <span className="font-bold">{formatVnd(subtotal)}</span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="shrink-0 font-semibold text-slate-600 dark:text-slate-300">
              Giảm giá
            </span>
            <div className="flex items-center gap-1">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setDiscountType("amount");
                    setDiscountValue(0);
                  }}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    discountType === "amount"
                      ? "bg-blue-600 text-white"
                      : "text-slate-500"
                  }`}
                >
                  VNĐ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDiscountType("percent");
                    setDiscountValue(0);
                  }}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    discountType === "percent"
                      ? "bg-blue-600 text-white"
                      : "text-slate-500"
                  }`}
                >
                  %
                </button>
              </div>
              {discountType === "amount" ? (
                <MoneyInput
                  value={discountValue}
                  max={subtotal}
                  allowEmptyZero
                  onValueChange={(val) => setDiscountValue(val)}
                  placeholder="0đ"
                  className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              ) : (
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={discountValue || ""}
                  onChange={(e) => setDiscountValue(Number(e.target.value) || 0)}
                  placeholder="0%"
                  className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              )}
            </div>
          </div>

          {docType === "invoice" && (
            <>
              <div className="grid grid-cols-3 gap-1.5">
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
                      className={`btn-press flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-bold ${
                        paymentMethod === pm.id
                          ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                          : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {pm.label}
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isDebt}
                  onChange={(e) => setIsDebt(e.target.checked)}
                />
                Ghi công nợ khách hàng
              </label>

              {paymentMethod === "transfer" && !isDebt && vietQrUrl && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-2 text-center dark:border-blue-900 dark:bg-blue-950/30">
                  <img
                    src={vietQrUrl}
                    alt="VietQR"
                    className="mx-auto h-32 w-32 rounded-lg bg-white p-1"
                  />
                </div>
              )}
            </>
          )}

          <input
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value)}
            placeholder="Ghi chú đơn / địa chỉ giao / giờ mổ..."
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <div className="flex items-center justify-between pt-1 text-base font-extrabold text-slate-900 dark:text-white">
            <span>TỔNG CỘNG</span>
            <span className="text-blue-600 dark:text-blue-400">
              {formatVnd(total)}
            </span>
          </div>

          <button
            type="button"
            disabled={
              lines.length === 0 || submitting || (isDebt && !selectedCustomerId)
            }
            onClick={handleConfirmCheckout}
            className="btn-press flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? "Đang xử lý..."
              : docType === "order"
              ? "Xác nhận Tạo đơn đặt"
              : "Thanh toán & In hóa đơn"}
          </button>
        </div>
      </aside>

      {/* 3B. CUỐI TRANG CỐ ĐỊNH (CHỈ HIỆN TRÊN ĐIỆN THOẠI / TABLET NHỎ) */}
      <div className="bottom-above-nav fixed inset-x-0 z-30 px-3 lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2.5 rounded-2xl border border-blue-500/30 bg-slate-900/95 px-3 py-2.5 text-white shadow-xl backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3 dark:border-blue-500/40 dark:bg-slate-900/95">
          <button
            onClick={() => openCartFlow(1)}
            className="flex min-w-0 items-center gap-2.5 text-left sm:gap-3"
          >
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600">
              <ShoppingCart className="h-5 w-5" />
              {totalQty > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[11px] font-extrabold text-slate-950">
                  {totalQty}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] text-slate-300">
                {totalQty > 0
                  ? `${totalQty} món • Bấm sửa SL`
                  : "Giỏ hàng trống"}
              </p>
              <p className="whitespace-nowrap text-sm font-extrabold text-white sm:text-base">
                {formatVnd(total)}
              </p>
            </div>
          </button>

          <button
            disabled={lines.length === 0}
            onClick={() => openCartFlow(1)}
            className="btn-press shrink-0 whitespace-nowrap rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-500 disabled:opacity-40 sm:px-5 sm:text-sm"
          >
            {docType === "order" ? "Xem & Đặt hàng →" : "Giỏ hàng & Thanh toán →"}
          </button>
        </div>
      </div>

      {/* MODAL GIỎ HÀNG & CÁC BƯỚC XÁC NHẬN THANH TOÁN */}
      <SpringModal
        open={cartModalOpen}
        onClose={() => setCartModalOpen(false)}
        title={
          checkoutStep === 1
            ? `Bước 1/2: Kiểm tra Giỏ hàng (${totalQty} món)`
            : "Bước 2/2: Xác nhận & Thanh toán"
        }
      >
        {checkoutStep === 1 ? (
          <div className="space-y-4">
            {lines.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Giỏ hàng đang trống.
              </p>
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {lines.map((line) => (
                  <div
                    key={line.id}
                    className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="flex-1 font-bold text-slate-900 dark:text-white">
                        {line.itemName}
                      </p>
                      <button
                        onClick={() => updateLineQty(line.id, -line.qty)}
                        className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-500">Đơn giá:</span>
                        <MoneyInput
                          value={line.unitPrice}
                          onValueChange={(val) => updateLinePrice(line.id, val)}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs font-bold text-blue-600 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400"
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          onClick={() => updateLineQty(line.id, -1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-bold">
                          {line.qty}
                        </span>
                        <button
                          onClick={() => updateLineQty(line.id, 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-right text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
                      Thành tiền: {formatVnd(line.unitPrice * line.qty)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-bold dark:border-slate-800">
              <span>Tạm tính</span>
              <span className="text-blue-600 dark:text-blue-400">
                {formatVnd(subtotal)}
              </span>
            </div>

            <button
              disabled={lines.length === 0}
              onClick={() => setCheckoutStep(2)}
              className="btn-press w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-40"
            >
              Tiếp tục: Xác nhận thông tin & Thanh toán →
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Tóm tắt khách & đơn */}
            <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/70">
              <p className="font-bold text-slate-900 dark:text-white">
                Khách hàng: {selectedCustomer?.fullName ?? "Khách lẻ vãng lai"}
              </p>
              <p className="mt-0.5 text-slate-500">
                Loại:{" "}
                <strong>
                  {docType === "order" ? "Đơn đặt hàng / Lịch mổ" : "Hóa đơn ngay"}
                </strong>{" "}
                • {totalQty} món
              </p>
            </div>

            {/* Giảm giá theo VNĐ hoặc % */}
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Giảm giá ({discountType === "percent" ? "Theo %" : "Theo tiền VNĐ"})
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType("amount");
                      setDiscountValue(0);
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                      discountType === "amount"
                        ? "bg-blue-600 text-white"
                        : "text-slate-500"
                    }`}
                  >
                    VNĐ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType("percent");
                      setDiscountValue(0);
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                      discountType === "percent"
                        ? "bg-blue-600 text-white"
                        : "text-slate-500"
                    }`}
                  >
                    %
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                {discountType === "amount" ? (
                  <MoneyInput
                    value={discountValue}
                    max={subtotal}
                    allowEmptyZero
                    onValueChange={(val) => setDiscountValue(val)}
                    placeholder="Nhập số tiền giảm (VD: 50.000)"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-right text-xs font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                ) : (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={discountValue || ""}
                    onChange={(e) => setDiscountValue(Number(e.target.value) || 0)}
                    placeholder="Nhập % giảm (VD: 10)"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                )}
                {discountAmount > 0 && (
                  <span className="shrink-0 font-bold text-rose-600">
                    -{formatVnd(discountAmount)}
                  </span>
                )}
              </div>
            </div>

            {/* Phương thức thanh toán */}
            {docType === "invoice" && (
              <>
                <div className="grid grid-cols-3 gap-2">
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
                  />
                  Ghi công nợ cho khách hàng này (cần chọn khách hàng)
                </label>

                {paymentMethod === "transfer" && !isDebt && vietQrUrl && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 text-center dark:border-blue-900 dark:bg-blue-950/30">
                    <p className="text-xs font-bold text-blue-800 dark:text-blue-200">
                      VietQR động — {formatVnd(total)}
                    </p>
                    <img
                      src={vietQrUrl}
                      alt="VietQR"
                      className="mx-auto mt-2 h-40 w-40 rounded-xl bg-white p-1"
                    />
                  </div>
                )}
              </>
            )}

            {/* Lưu hồ sơ bệnh án nếu đơn có sản phẩm/dịch vụ Khám bệnh */}
            {hasMedicalItemsInCart && (
              <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/60 p-3 dark:border-violet-900 dark:bg-violet-950/30">
                <label className="flex items-center gap-2 text-xs font-bold text-violet-800 dark:text-violet-300">
                  <input
                    type="checkbox"
                    checked={saveMedical}
                    onChange={(e) => setSaveMedical(e.target.checked)}
                  />
                  Lưu tự động vào Hồ sơ Bệnh án của thú cưng
                </label>
                {saveMedical && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={medPetId}
                      onChange={(e) => setMedPetId(e.target.value)}
                      className="rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Chọn thú cưng...</option>
                      {(selectedCustomer?.pets ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.breed})
                        </option>
                      ))}
                    </select>
                    <select
                      value={medVetId}
                      onChange={(e) => setMedVetId(e.target.value)}
                      className="rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName}
                        </option>
                      ))}
                    </select>
                    <input
                      value={medDiagnosis}
                      onChange={(e) => setMedDiagnosis(e.target.value)}
                      placeholder="Chẩn đoán / Ghi chú khám..."
                      className="rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                )}
              </div>
            )}

            <input
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder={
                docType === "order"
                  ? "Ghi chú địa chỉ giao hàng / giờ hẹn mổ..."
                  : "Ghi chú hóa đơn (tùy chọn)..."
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-base font-extrabold dark:border-slate-800">
              <span>TỔNG THANH TOÁN</span>
              <span className="text-blue-600 dark:text-blue-400">
                {formatVnd(total)}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setCheckoutStep(1)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                ← Quay lại
              </button>
              <button
                disabled={submitting || (isDebt && !selectedCustomerId)}
                onClick={handleConfirmCheckout}
                className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting
                  ? "Đang xử lý..."
                  : docType === "order"
                  ? "Xác nhận Tạo đơn đặt"
                  : "Xác nhận & In hóa đơn"}
              </button>
            </div>
          </div>
        )}
      </SpringModal>

      {/* Modal In Hóa đơn */}
      <SpringModal
        open={Boolean(printInvoice)}
        onClose={() => setPrintInvoice(null)}
        title="Xuất & In Hóa đơn"
      >
        {printInvoice && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 p-1 dark:border-slate-700">
                <button
                  onClick={() => setPrintSize("k80")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    printSize === "k80" ? "bg-blue-600 text-white" : ""
                  }`}
                >
                  Khổ K80
                </button>
                <button
                  onClick={() => setPrintSize("a5")}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    printSize === "a5" ? "bg-blue-600 text-white" : ""
                  }`}
                >
                  Khổ A5
                </button>
              </div>
              <button
                onClick={() => window.print()}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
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
                    ? "PHIẾU ĐẶT HÀNG / LỊCH MỔ"
                    : "HÓA ĐƠN THANH TOÁN"}{" "}
                  ({printInvoice.invoiceCode})
                </p>
                <p className="text-[11px] text-slate-500">
                  {printInvoice.createdAt} • {printInvoice.customerName}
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
                <div className="flex justify-between text-base font-extrabold">
                  <span>TỔNG CỘNG:</span>
                  <span>{formatVnd(printInvoice.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </SpringModal>

      {/* Modal Thêm khách mới & Thú cưng nhanh ngay tại POS */}
      <SpringModal
        open={openQuickCusModal}
        onClose={() => setOpenQuickCusModal(false)}
        title="Thêm khách hàng & Thú cưng nhanh"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!qCusName.trim() || !qCusPhone.trim()) return;
            setSubmitting(true);
            try {
              const newId = await onQuickCreateCustomerWithPet({
                fullName: qCusName,
                phone: qCusPhone,
                zaloOrFb: qCusZalo,
                petName: qPetName.trim() || undefined,
                petSpecies: qPetSpecies,
                petBreed: qPetBreed.trim() || undefined,
              });
              if (newId) setSelectedCustomerId(newId);
              setOpenQuickCusModal(false);
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tên khách hàng *
              </label>
              <input
                required
                value={qCusName}
                onChange={(e) => setQCusName(e.target.value)}
                placeholder="VD: Chị Hoa"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số điện thoại *
              </label>
              <input
                required
                value={qCusPhone}
                onChange={(e) => setQCusPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Zalo / Facebook (tùy chọn)
            </label>
            <input
              value={qCusZalo}
              onChange={(e) => setQCusZalo(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-900/40 dark:bg-blue-950/20">
            <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
              Thông tin thú cưng (tùy chọn — để trống nếu chỉ mua đồ)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={qPetName}
                onChange={(e) => setQPetName(e.target.value)}
                placeholder="Tên bé (VD: Milo)"
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <select
                value={qPetSpecies}
                onChange={(e) =>
                  setQPetSpecies(e.target.value as "dog" | "cat" | "other")
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="dog">Chó</option>
                <option value="cat">Mèo</option>
                <option value="other">Khác</option>
              </select>
            </div>
            <input
              value={qPetBreed}
              onChange={(e) => setQPetBreed(e.target.value)}
              placeholder="Giống (Poodle, Corgi, Mèo Anh...)"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Đang lưu..." : "Lưu & Chọn khách vào đơn"}
          </button>
        </form>
      </SpringModal>

      {/* Modal Cài đặt VietQR */}
      <SpringModal
        open={openSettingsModal}
        onClose={() => setOpenSettingsModal(false)}
        title="Cài đặt VietQR & Hóa đơn"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveShopSettings(draftSettings);
            setOpenSettingsModal(false);
          }}
          className="space-y-3"
        >
          <input
            value={draftSettings.shopName}
            onChange={(e) =>
              setDraftSettings({ ...draftSettings, shopName: e.target.value })
            }
            placeholder="Tên cửa hàng"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={draftSettings.bankCode}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, bankCode: e.target.value })
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
            <input
              value={draftSettings.bankAccount}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  bankAccount: e.target.value,
                })
              }
              placeholder="Số tài khoản"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <input
            value={draftSettings.bankOwner}
            onChange={(e) =>
              setDraftSettings({ ...draftSettings, bankOwner: e.target.value })
            }
            placeholder="Tên chủ tài khoản"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          {/* Cài đặt Thông báo Telegram */}
          <div className="space-y-2.5 rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/30">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
                <Send className="h-3.5 w-3.5" />
                Thông báo Telegram tự động
              </p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300">
                <input
                  type="checkbox"
                  checked={Boolean(draftSettings.telegramEnabled)}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      telegramEnabled: e.target.checked,
                    })
                  }
                />
                Bật
              </label>
            </div>
            <input
              value={draftSettings.telegramBotToken ?? ""}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  telegramBotToken: e.target.value,
                })
              }
              placeholder="Telegram Bot Token (từ @BotFather)"
              className="w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              value={draftSettings.telegramChatId ?? ""}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  telegramChatId: e.target.value,
                })
              }
              placeholder="Chat ID cá nhân hoặc nhóm (VD: -1001234567890)"
              className="w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-700 dark:text-slate-300">
              {[
                { key: "invoice", label: "Hóa đơn & Đặt hàng" },
                { key: "cashflow", label: "Sổ quỹ Thu - Chi" },
                { key: "appointment", label: "Lịch hẹn mới/đổi TT" },
                { key: "low_stock", label: "Cảnh báo sắp hết kho" },
              ].map((ev) => {
                const events = draftSettings.telegramEvents ?? {
                  invoice: true,
                  cashflow: true,
                  appointment: true,
                  low_stock: true,
                };
                const k = ev.key as keyof typeof events;
                return (
                  <label key={ev.key} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(events[k])}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          telegramEvents: {
                            ...events,
                            [k]: e.target.checked,
                          },
                        })
                      }
                    />
                    {ev.label}
                  </label>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={tgTesting}
                onClick={async () => {
                  setTgTesting(true);
                  setTgTestMsg(null);
                  const res = await postTelegramMessage(
                    draftSettings,
                    `✅ <b>Gocopet kết nối Telegram thành công!</b>\nCửa hàng: ${draftSettings.shopName}`,
                    undefined,
                    true
                  );
                  setTgTesting(false);
                  setTgTestMsg(
                    res.ok
                      ? "Đã gửi tin thử thành công!"
                      : `Lỗi: ${res.error || "Không gửi được"}`
                  );
                }}
                className="btn-press rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300"
              >
                {tgTesting ? "Đang gửi..." : "Gửi tin thử Telegram"}
              </button>
              {tgTestMsg && (
                <span className="truncate text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  {tgTestMsg}
                </span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Lưu cài đặt
          </button>
        </form>
      </SpringModal>

      {/* Modal Sửa thông tin khách hàng ngay trên POS */}
      <SpringModal
        open={openEditCusModal}
        onClose={() => setOpenEditCusModal(false)}
        title="Sửa thông tin Khách hàng"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedCustomer || !eCusName.trim() || !eCusPhone.trim())
              return;
            await onUpdateCustomer(selectedCustomer.id, {
              fullName: eCusName,
              phone: eCusPhone,
              zaloOrFb: eCusZalo,
              address: eCusAddress,
            });
            setOpenEditCusModal(false);
          }}
          className="space-y-3"
        >
          <input
            required
            value={eCusName}
            onChange={(e) => setECusName(e.target.value)}
            placeholder="Họ và tên khách hàng *"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            required
            value={eCusPhone}
            onChange={(e) => setECusPhone(e.target.value)}
            placeholder="Số điện thoại *"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            value={eCusZalo}
            onChange={(e) => setECusZalo(e.target.value)}
            placeholder="Zalo / Facebook"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            value={eCusAddress}
            onChange={(e) => setECusAddress(e.target.value)}
            placeholder="Địa chỉ (nếu có)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Lưu thay đổi khách hàng
          </button>
        </form>
      </SpringModal>

      {/* Modal Thêm / Sửa Thú cưng ngay trên POS */}
      <SpringModal
        open={openPosPetModal}
        onClose={() => {
          setEditingPosPetId(null);
          setOpenPosPetModal(false);
        }}
        title={
          editingPosPetId
            ? "Sửa thông tin Thú cưng"
            : `Thêm Thú cưng cho ${selectedCustomer?.fullName ?? ""}`
        }
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedCustomer || !pPetName.trim()) return;
            if (editingPosPetId) {
              await onUpdatePet(editingPosPetId, {
                name: pPetName,
                species: pPetSpecies,
                breed: pPetBreed,
                weightKg: Number(pPetWeight) || 0,
                allergies: pPetAllergies,
              });
            } else {
              await onCreatePet({
                customerId: selectedCustomer.id,
                name: pPetName,
                species: pPetSpecies,
                breed: pPetBreed,
                weightKg: Number(pPetWeight) || 0,
                allergies: pPetAllergies,
              });
            }
            setEditingPosPetId(null);
            setOpenPosPetModal(false);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <input
              required
              value={pPetName}
              onChange={(e) => setPPetName(e.target.value)}
              placeholder="Tên bé (VD: Milu) *"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={pPetSpecies}
              onChange={(e) =>
                setPPetSpecies(e.target.value as Pet["species"])
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="dog">🐶 Chó</option>
              <option value="cat">🐱 Mèo</option>
              <option value="other">🐾 Khác</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              value={pPetBreed}
              onChange={(e) => setPPetBreed(e.target.value)}
              placeholder="Giống (Poodle, ALN...)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              step="0.1"
              min={0}
              value={pPetWeight}
              onChange={(e) => setPPetWeight(e.target.value)}
              placeholder="Cân nặng (kg)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <input
            value={pPetAllergies}
            onChange={(e) => setPPetAllergies(e.target.value)}
            placeholder="Dị ứng / Lưu ý sức khỏe (nếu có)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            className="btn-press w-full rounded-xl bg-violet-600 py-2.5 text-sm font-bold text-white hover:bg-violet-700"
          >
            {editingPosPetId ? "Lưu thông tin thú cưng" : "Thêm thú cưng"}
          </button>
        </form>
      </SpringModal>

      {/* Modal Bộ lọc Danh mục sản phẩm / dịch vụ dành riêng cho Điện thoại */}
      <SpringModal
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title="Bộ lọc Sản phẩm & Dịch vụ"
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
              Nhóm danh mục chính
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "all", label: "Tất cả" },
                {
                  id: "prescriptions",
                  label: `Toa thuốc mẫu (${prescriptionTemplates.length})`,
                },
                { id: "spa", label: "Dịch vụ Spa" },
                { id: "clinic", label: "Khám & Vaccine" },
                { id: "injection", label: "Thuốc chích" },
                { id: "goods", label: "Hàng hóa Petshop" },
                { id: "boarding", label: "Lưu chuồng" },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveCat(c.id as typeof activeCat);
                    if (c.id !== "all" && c.id !== "goods") {
                      setGoodsSubFilter("all");
                      setMobileFilterOpen(false);
                    }
                  }}
                  className={`btn-press rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    activeCat === c.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {(activeCat === "all" || activeCat === "goods") && (
            <div>
              <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                Phân loại Hàng hóa Petshop
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "all", label: "Mọi hàng hóa" },
                  { id: "food", label: "Thức ăn / Pate" },
                  { id: "medicine", label: "Thuốc thú y" },
                  { id: "accessory", label: "Phụ kiện" },
                  { id: "hygiene", label: "Sữa tắm / Vệ sinh" },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setGoodsSubFilter(sub.id);
                      setMobileFilterOpen(false);
                    }}
                    className={`btn-press rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      goodsSubFilter === sub.id
                        ? "border-slate-900 bg-slate-900 text-white dark:border-sky-500 dark:bg-sky-600"
                        : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setActiveCat("all");
                setGoodsSubFilter("all");
                setMobileFilterOpen(false);
              }}
              className="btn-press flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Đặt lại tất cả
            </button>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="btn-press flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white"
            >
              Áp dụng
            </button>
          </div>
        </div>
      </SpringModal>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          if (!applyScannedOrEnteredCode(code)) {
            setSearchQuery(code);
          }
        }}
      />
    </div>
  );
}
