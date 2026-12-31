"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  BellRing,
  Boxes,
  CalendarClock,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackagePlus,
  PawPrint,
  Receipt,
  RefreshCw,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { INITIAL_SPA_STYLES } from "@/data/mockData";
import {
  Appointment,
  BoardingRoom,
  CashflowEntry,
  Customer,
  InvoiceRecord,
  InventoryLogItem,
  MedicalRecord,
  PrescriptionTemplate,
  PrescriptionTemplateItem,
  Product,
  ProductBatch,
  PurchaseOrderRecord,
  ReminderItem,
  RolePermission,
  ServiceItem,
  ShopSettings,
  SpaStyleItem,
  StaffMember,
  StaffRole,
  Supplier,
} from "@/types/database";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SHOP_SETTINGS,
  UnifiedPosLine,
  checkInBoardingRoomInDb,
  checkoutUnifiedPosInDb,
  convertOrderToInvoiceInDb,
  createAppointmentInDb,
  createCashflowEntryInDb,
  createCustomerInDb,
  createMedicalRecordInDb,
  createMultiItemImportInDb,
  createPetInDb,
  createSpaStyleInDb,
  createStaffRecordInDb,
  createSupplierInDb,
  deleteAppointmentInDb,
  deleteCashflowEntryInDb,
  deleteCustomerInDb,
  deleteInvoiceInDb,
  deleteMedicalRecordInDb,
  deletePetInDb,
  deletePrescriptionTemplateInDb,
  deleteProductInDb,
  deleteServiceInDb,
  deleteSpaStyleInDb,
  deleteStaffInDb,
  deleteSupplierInDb,
  fetchAllGocopetData,
  savePrescriptionTemplateInDb,
  saveProductInDb,
  saveRolePermissionsInDb,
  saveServiceInDb,
  saveShopSettingsInDb,
  settleCustomerDebtInDb,
  updateAppointmentInDb,
  updateAppointmentStatusInDb,
  updateBoardingRoomStatusInDb,
  updateCashflowEntryInDb,
  updateCustomerInDb,
  updateInvoiceInDb,
  updatePetInDb,
  updateReminderStatusInDb,
  updateStaffCompensationInDb,
  updateStaffProfileInDb,
  updateStaffRoleInDb,
  updateSupplierInDb,
  uploadPetPhotoToStorage,
} from "@/lib/gocopetService";
import {
  DashboardSkeleton,
  PageTransition,
  ToastContainer,
  ToastMessage,
} from "@/components/ui/MotionPrimitives";
import LoginScreen from "@/components/LoginScreen";
import {
  formatAppointmentTelegramMessage,
  formatCashflowTelegramMessage,
  formatInvoiceTelegramMessage,
  formatLowStockTelegramMessage,
  postTelegramMessage,
} from "@/lib/telegramNotifier";
import DashboardView from "@/components/modules/DashboardView";
import AppointmentsView from "@/components/modules/AppointmentsView";
import CustomersPetsView from "@/components/modules/CustomersPetsView";
import BoardingView from "@/components/modules/BoardingView";
import PosInventoryView, {
  PosPrefillPayload,
} from "@/components/modules/PosInventoryView";
import InvoicesView from "@/components/modules/InvoicesView";
import CashbookView from "@/components/modules/CashbookView";
import SpaConsultView from "@/components/modules/SpaConsultView";
import InventoryView from "@/components/modules/InventoryView";
import ImportGoodsView from "@/components/modules/ImportGoodsView";
import SuppliersView from "@/components/modules/SuppliersView";
import AdminPermissionsView from "@/components/modules/AdminPermissionsView";
import RemindersView from "@/components/modules/RemindersView";
import ReportsView from "@/components/modules/ReportsView";

// 4 mục ưu tiên vận hành nhanh ở quầy + nhóm Mở rộng (Phần Thêm)
const ALL_NAV_ITEMS = [
  { id: "dashboard", label: "Tổng quan", short: "Tổng quan", icon: LayoutDashboard, group: "primary" },
  { id: "pos", label: "POS Bán hàng", short: "Bán hàng", icon: ShoppingBag, group: "primary" },
  { id: "appointments", label: "Đặt lịch", short: "Đặt lịch", icon: CalendarClock, group: "primary" },
  { id: "customers", label: "Khách & Thú cưng", short: "Khách", icon: Users, group: "primary" },
  { id: "invoices", label: "Hóa đơn & Đơn đặt", short: "Hóa đơn", icon: Receipt, group: "more" },
  { id: "spa_consult", label: "Tư vấn Spa 3D", short: "Spa 3D", icon: Scissors, group: "more" },
  { id: "inventory", label: "Kho & Dịch vụ", short: "Kho", icon: Boxes, group: "more" },
  { id: "purchasing", label: "Nhập hàng", short: "Nhập hàng", icon: PackagePlus, group: "more" },
  { id: "suppliers", label: "Nhà cung cấp", short: "NCC", icon: Truck, group: "more" },
  { id: "cashbook", label: "Sổ Quỹ Thu-Chi", short: "Sổ Quỹ", icon: Wallet, group: "more" },
  { id: "boarding", label: "Lưu chuồng", short: "Chuồng", icon: Home, group: "more" },
  { id: "reminders", label: "Nhắc hẹn", short: "Nhắc hẹn", icon: BellRing, group: "more" },
  { id: "reports", label: "Báo cáo & Lương", short: "Báo cáo", icon: BarChart3, group: "more" },
  { id: "admin_users", label: "Phân quyền & Tài khoản", short: "Admin", icon: ShieldCheck, group: "more" },
];

export default function AppShell() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [focusCustomerId, setFocusCustomerId] = useState<string | null>(null);
  const [focusInvoiceId, setFocusInvoiceId] = useState<string | null>(null);
  const [focusCashflowId, setFocusCashflowId] = useState<string | null>(null);
  const [pendingPosPrefill, setPendingPosPrefill] =
    useState<PosPrefillPayload | null>(null);

  const navigateToCustomer = useCallback((customerId: string) => {
    setFocusCustomerId(customerId);
    setActiveTab("customers");
  }, []);

  const navigateToInvoice = useCallback((invoiceId: string) => {
    setFocusInvoiceId(invoiceId);
    setActiveTab("invoices");
  }, []);

  const navigateToCashflow = useCallback((cashflowId: string) => {
    setFocusCashflowId(cashflowId);
    setActiveTab("cashbook");
  }, []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [authChecking, setAuthChecking] = useState(true);
  const [initialLoading, setInitialLoading] = useState(false);
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<StaffRole>("admin");
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [rooms, setRooms] = useState<BoardingRoom[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [batches, setBatches] = useState<ProductBatch[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderRecord[]>(
    []
  );
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLogItem[]>([]);
  const [cashflowEntries, setCashflowEntries] = useState<CashflowEntry[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [spaStyles, setSpaStyles] = useState<SpaStyleItem[]>(INITIAL_SPA_STYLES);
  const [prescriptionTemplates, setPrescriptionTemplates] = useState<
    PrescriptionTemplate[]
  >([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>(
    DEFAULT_ROLE_PERMISSIONS
  );
  const [shopSettings, setShopSettings] = useState<ShopSettings>(
    DEFAULT_SHOP_SETTINGS
  );

  const supabaseReady = isSupabaseConfigured();
  const isLiveSupabase = Boolean(supabaseReady && userEmail);

  const pushToast = useCallback(
    (text: string, type: ToastMessage["type"] = "success") => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, text, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Chặn cử chỉ pinch-to-zoom trên iOS Safari & reset scroll khi đổi trang
  useEffect(() => {
    const preventZoom = (e: Event) => e.preventDefault();
    document.addEventListener("gesturestart", preventZoom, { passive: false });
    document.addEventListener("gesturechange", preventZoom, { passive: false });
    document.addEventListener("gestureend", preventZoom, { passive: false });
    return () => {
      document.removeEventListener("gesturestart", preventZoom);
      document.removeEventListener("gesturechange", preventZoom);
      document.removeEventListener("gestureend", preventZoom);
    };
  }, []);

  // Khởi tạo Dark Mode từ localStorage
  useEffect(() => {
    const saved = localStorage.getItem("gocopet-theme");
    if (saved === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("gocopet-theme", next ? "dark" : "light");
      return next;
    });
  };

  const syncFromSupabase = useCallback(
    async (showSkeleton = false) => {
      const supabase = createClient();
      if (!supabase) return;
      setSyncing(true);
      if (showSkeleton) setInitialLoading(true);
      try {
        const snap = await fetchAllGocopetData(supabase, userId, userEmail);
        setStaff(snap.staff);
        setServices(snap.services);
        setAppointments(snap.appointments);
        setCustomers(snap.customers);
        setMedicalRecords(snap.medicalRecords);
        setRooms(snap.rooms);
        setProducts(snap.products);
        setSuppliers(snap.suppliers);
        setBatches(snap.batches);
        setPurchaseOrders(snap.purchaseOrders);
        setInventoryLogs(snap.inventoryLogs);
        setCashflowEntries(snap.cashflowEntries);
        setReminders(snap.reminders);
        setInvoices(snap.invoices);
        if (snap.spaStyles.length > 0) setSpaStyles(snap.spaStyles);
        setPrescriptionTemplates(snap.prescriptionTemplates);
        if (snap.rolePermissions.length > 0)
          setRolePermissions(snap.rolePermissions);
        setShopSettings(snap.shopSettings);
        setUserRole(snap.currentUserRole);
      } catch (err) {
        console.error("Lỗi đồng bộ Supabase:", err);
        pushToast("Không thể đồng bộ dữ liệu từ Supabase.", "error");
      } finally {
        setSyncing(false);
        setInitialLoading(false);
      }
    },
    [userId, pushToast]
  );

  // Kiểm tra phiên đăng nhập Supabase Auth
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setAuthChecking(false);
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        setUserEmail(data.user.email);
        setUserId(data.user.id);
      }
      setAuthChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          setIsPasswordRecovery(true);
        }
        setUserEmail(session?.user?.email ?? null);
        setUserId(session?.user?.id);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Tải dữ liệu thật + bật Realtime toàn hệ thống (debounce 400ms + đồng bộ khi quay lại tab)
  useEffect(() => {
    if (!isLiveSupabase) return;
    syncFromSupabase(true);

    const supabase = createClient();
    if (!supabase) return;

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleSync = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        syncFromSupabase(false);
      }, 400);
    };

    const realtimeTables = [
      "appointments",
      "boarding_rooms",
      "boarding_stays",
      "invoices",
      "customers",
      "pets",
      "products",
      "services",
      "cashflow_entries",
      "reminders",
      "purchase_orders",
      "prescription_templates",
      "medical_records",
      "product_batches",
      "shop_settings",
    ];

    let channel = supabase.channel("gocopet-live-all");
    for (const tbl of realtimeTables) {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: tbl },
        scheduleSync
      );
    }
    channel.subscribe();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        scheduleSync();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [isLiveSupabase, syncFromSupabase]);

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    setUserEmail(null);
    setUserId(undefined);
  };

  // 1. Đặt lịch hẹn
  const handleAddAppointment = async (item: Appointment) => {
    setAppointments((prev) => [...prev, item]);
    pushToast(`Đã xếp lịch cho bé ${item.petName} lúc ${item.timeSlot}`);
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await createAppointmentInDb(supabase, item);
      await syncFromSupabase(false);
      void postTelegramMessage(
        shopSettings,
        formatAppointmentTelegramMessage({
          action: "created",
          customerName: item.customerName,
          phone: item.phone,
          petName: item.petName,
          petCount: item.petCount,
          serviceName: item.serviceName,
          date: item.appointmentDate,
          timeSlot: item.timeSlot,
          statusLabel: "Đã hẹn",
          notes: item.notes,
        }),
        "appointment"
      );
    } catch {
      pushToast("Lỗi lưu lịch hẹn lên Supabase.", "error");
    }
  };

  // 2. Thêm khách hàng mới
  const handleCreateCustomer = async (payload: {
    fullName: string;
    phone: string;
    zaloOrFb: string;
    address: string;
  }) => {
    if (!isLiveSupabase) {
      setCustomers((prev) => [
        {
          id: `cus-${Date.now()}`,
          fullName: payload.fullName,
          phone: payload.phone,
          zaloOrFb: payload.zaloOrFb || "Chưa cập nhật",
          address: payload.address,
          totalVisits: 1,
          totalSpent: 0,
          pets: [],
        },
        ...prev,
      ]);
      pushToast(`Đã thêm khách hàng ${payload.fullName}`);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await createCustomerInDb(supabase, payload);
      await syncFromSupabase(false);
      pushToast(`Đã lưu khách hàng ${payload.fullName} vào Supabase`);
    } catch {
      pushToast("Không thể lưu khách hàng (kiểm tra trùng SĐT).", "error");
    }
  };

  // 3. Thêm thú cưng + Upload ảnh Supabase Storage
  const handleCreatePet = async (payload: {
    customerId: string;
    name: string;
    species: "dog" | "cat" | "other";
    breed: string;
    weightKg: number;
    allergies: string;
    photoFile?: File | null;
  }) => {
    if (!isLiveSupabase) {
      const localUrl = payload.photoFile
        ? URL.createObjectURL(payload.photoFile)
        : undefined;
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === payload.customerId
            ? {
                ...c,
                pets: [
                  ...c.pets,
                  {
                    id: `pet-${Date.now()}`,
                    customerId: c.id,
                    name: payload.name,
                    species: payload.species,
                    breed: payload.breed || "Chưa rõ giống",
                    weightKg: payload.weightKg,
                    ageText: "Mới thêm",
                    allergies: payload.allergies || undefined,
                    photoUrl: localUrl,
                    lastVisit: new Date().toLocaleDateString("vi-VN"),
                  },
                ],
              }
            : c
        )
      );
      pushToast(`Đã thêm hồ sơ bé ${payload.name}`);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      let photoUrl: string | undefined;
      if (payload.photoFile) {
        photoUrl = await uploadPetPhotoToStorage(supabase, payload.photoFile);
      }
      await createPetInDb(supabase, {
        customerId: payload.customerId,
        name: payload.name,
        species: payload.species,
        breed: payload.breed,
        weightKg: payload.weightKg,
        allergies: payload.allergies,
        photoUrl,
      });
      await syncFromSupabase(false);
      pushToast(`Đã lưu bé ${payload.name} & đồng bộ ảnh thành công`);
    } catch {
      pushToast("Lỗi khi lưu thú cưng hoặc tải ảnh.", "error");
    }
  };

  // 4. Ghi Bệnh án + Tự sinh lịch Nhắc hẹn
  const handleCreateMedicalRecord = async (payload: {
    customerId: string;
    petId: string;
    vetId: string;
    visitDate?: string;
    recordType: "exam" | "vaccine" | "deworm" | "spa_note";
    diagnosis: string;
    medicineOrVaccine: string;
    nextDueDate: string;
    notes?: string;
  }) => {
    if (!isLiveSupabase) {
      const cus = customers.find((c) => c.id === payload.customerId);
      const pet = cus?.pets.find((p) => p.id === payload.petId);
      const vet = staff.find((s) => s.id === payload.vetId);
      const vDate = payload.visitDate || new Date().toISOString().slice(0, 10);
      setMedicalRecords((prev) => [
        {
          id: `mr-${Date.now()}`,
          petId: payload.petId,
          petName: pet?.name ?? "Bé",
          ownerName: cus?.fullName ?? "",
          visitDate: new Date(vDate).toLocaleDateString("vi-VN"),
          visitDateIso: vDate,
          type: payload.recordType,
          vetName: vet?.fullName ?? "Bác sĩ",
          diagnosis: payload.diagnosis,
          medicineOrVaccine: payload.medicineOrVaccine,
          nextDueDate: payload.nextDueDate || undefined,
          notes: payload.notes,
        },
        ...prev,
      ]);
      pushToast(
        payload.nextDueDate
          ? "Đã lưu bệnh án & tự động tạo lịch nhắc hẹn!"
          : "Đã lưu bệnh án mới"
      );
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await createMedicalRecordInDb(supabase, payload);
      await syncFromSupabase(false);
      pushToast(
        payload.nextDueDate
          ? "Đã lưu bệnh án & tự động tạo lịch Nhắc hẹn trên Supabase!"
          : "Đã lưu bệnh án vào Supabase"
      );
    } catch {
      pushToast("Không thể lưu bệnh án.", "error");
    }
  };

  // 5. Check-in & Đổi trạng thái Lưu chuồng
  const handleCheckInRoom = async (payload: {
    roomId: string;
    customerId: string;
    petId: string;
    expectedCheckOutDate: string;
    feedingNotes: string;
  }) => {
    const cus = customers.find((c) => c.id === payload.customerId);
    const pet = cus?.pets.find((p) => p.id === payload.petId);
    setRooms((prev) =>
      prev.map((r) =>
        r.id === payload.roomId
          ? {
              ...r,
              status: "occupied",
              petId: payload.petId,
              petName: pet?.name ?? "Thú cưng",
              ownerName: cus?.fullName ?? "",
              checkIn: new Date().toLocaleDateString("vi-VN"),
              checkOut: new Date(payload.expectedCheckOutDate).toLocaleDateString(
                "vi-VN"
              ),
              feedingNotes: payload.feedingNotes,
            }
          : r
      )
    );
    pushToast(`Đã check-in bé ${pet?.name ?? ""} vào phòng`);

    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await checkInBoardingRoomInDb(supabase, payload);
      await syncFromSupabase(false);
    } catch {
      pushToast("Lỗi lưu check-in chuồng.", "error");
    }
  };

  const handleToggleRoomStatus = async (roomId: string) => {
    const target = rooms.find((r) => r.id === roomId);
    if (!target) return;
    const nextStatus: BoardingRoom["status"] =
      target.status === "occupied" ? "cleaning" : "available";

    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? {
              ...room,
              status: nextStatus,
              petName: undefined,
              ownerName: undefined,
              checkIn: undefined,
              checkOut: undefined,
              feedingNotes: undefined,
            }
          : room
      )
    );
    pushToast(
      nextStatus === "cleaning"
        ? `Phòng ${target.roomCode} đã Check-out → chuyển sang khử khuẩn`
        : `Phòng ${target.roomCode} đã sẵn sàng đón bé`
    );

    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateBoardingRoomStatusInDb(supabase, roomId, nextStatus);
    } catch {
      pushToast("Lỗi cập nhật trạng thái chuồng.", "error");
    }
  };

  // 6. POS Thanh toán Gộp (Hóa đơn / Đơn đặt hàng + Lưu hồ sơ bệnh án)
  const handleUnifiedCheckout = async (payload: {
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
  }): Promise<InvoiceRecord | null> => {
    if (payload.docType === "invoice") {
      const productDelta = new Map(
        payload.lines
          .filter((l) => l.itemType === "product")
          .map((l) => [l.refId, l.qty])
      );
      setProducts((prev) =>
        prev.map((p) =>
          productDelta.has(p.id)
            ? {
                ...p,
                stockQty: Math.max(
                  0,
                  p.stockQty - (productDelta.get(p.id) ?? 0)
                ),
              }
            : p
        )
      );
    }

    const subtotal = payload.lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
    const discountAmount = Math.min(subtotal, Math.max(0, Math.round(payload.discountAmount)));
    const totalAmount = Math.max(0, subtotal - discountAmount);

    if (!isLiveSupabase) {
      const cus = customers.find((c) => c.id === payload.customerId);
      const localInv: InvoiceRecord = {
        id: `inv-${Date.now()}`,
        invoiceCode: `${payload.docType === "order" ? "DH" : "HD"}-${Date.now()
          .toString()
          .slice(-6)}`,
        customerId: payload.customerId,
        customerName: cus?.fullName ?? "Khách lẻ",
        docType: payload.docType,
        serviceTag: payload.serviceTag,
        notes: payload.notes,
        subtotal,
        discountAmount,
        totalAmount,
        paymentMethod: payload.paymentMethod,
        status: payload.isDebt || payload.docType === "order" ? "unpaid" : "paid",
        createdAt: new Date().toLocaleDateString("vi-VN"),
        createdDateIso: new Date().toISOString().slice(0, 10),
        items: payload.lines.map((l) => ({
          itemType: l.itemType,
          itemName: l.itemName,
          qty: l.qty,
          unitPrice: l.unitPrice,
          lineTotal: l.unitPrice * l.qty,
        })),
      };
      setInvoices((prev) => [localInv, ...prev]);
      if (payload.isDebt && payload.customerId) {
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === payload.customerId
              ? { ...c, debtAmount: (c.debtAmount ?? 0) + totalAmount }
              : c
          )
        );
      }
      if (payload.medicalRecord && payload.customerId) {
        await handleCreateMedicalRecord({
          customerId: payload.customerId,
          ...payload.medicalRecord,
        });
      }
      pushToast(
        payload.docType === "order"
          ? "Đã tạo Đơn đặt hàng / Lịch mổ!"
          : "Thanh toán thành công & đã xuất hóa đơn!"
      );
      return localInv;
    }

    const supabase = createClient();
    if (!supabase) return null;
    try {
      const inv = await checkoutUnifiedPosInDb(supabase, payload);
      if (payload.medicalRecord && payload.customerId) {
        await createMedicalRecordInDb(supabase, {
          customerId: payload.customerId,
          ...payload.medicalRecord,
        });
      }
      await syncFromSupabase(false);
      pushToast(
        payload.docType === "order"
          ? `Đã tạo đơn ${inv.invoiceCode} (xem trong mục Hóa đơn & Đơn đặt)`
          : `Xuất hóa đơn ${inv.invoiceCode} thành công!`
      );

      // Gửi thông báo Telegram Hóa đơn / Đơn đặt hàng
      const cusName =
        customers.find((c) => c.id === payload.customerId)?.fullName ??
        "Khách lẻ";
      const currentStaffName =
        staff.find((s) => s.email?.toLowerCase() === userEmail?.toLowerCase())
          ?.fullName ?? userEmail ?? undefined;

      void postTelegramMessage(
        shopSettings,
        formatInvoiceTelegramMessage({
          invoiceCode: inv.invoiceCode,
          docType: payload.docType,
          serviceTag: payload.serviceTag,
          customerName: cusName,
          items: payload.lines,
          subtotal,
          discountAmount,
          totalAmount,
          paymentMethod: payload.paymentMethod,
          isDebt: payload.isDebt,
          notes: payload.notes,
          staffName: currentStaffName,
        }),
        "invoice"
      );

      // Cảnh báo Telegram nếu có sản phẩm sắp hết tồn kho sau khi bán
      if (payload.docType === "invoice") {
        const lowItems = payload.lines
          .filter((l) => l.itemType === "product")
          .map((l) => {
            const p = products.find((x) => x.id === l.refId);
            if (!p) return null;
            const remaining = Math.max(0, p.stockQty - l.qty);
            return remaining <= p.lowStockThreshold
              ? { name: p.name, sku: p.sku, remaining, unit: p.unit }
              : null;
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
        if (lowItems.length > 0) {
          void postTelegramMessage(
            shopSettings,
            formatLowStockTelegramMessage(lowItems),
            "low_stock"
          );
        }
      }

      return inv;
    } catch {
      pushToast("Lỗi lưu hóa đơn POS lên Supabase.", "error");
      return null;
    }
  };

  const handleConvertOrderToInvoice = async (invoiceId: string) => {
    setInvoices((prev) =>
      prev.map((i) =>
        i.id === invoiceId ? { ...i, docType: "invoice", status: "paid" } : i
      )
    );
    pushToast("Đã chuyển Đơn đặt hàng thành Hóa đơn & tự tạo Phiếu Thu Sổ quỹ ✓");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await convertOrderToInvoiceInDb(supabase, invoiceId);
      await syncFromSupabase(false);
    } catch {
      pushToast("Lỗi chuyển đổi đơn hàng.", "error");
    }
  };

  const handleUpdateInvoice = async (
    invoiceId: string,
    payload: {
      customerId?: string;
      docType: "invoice" | "order";
      serviceTag: "retail" | "medical" | "surgery" | "delivery";
      paymentMethod: "cash" | "transfer" | "card";
      status: "paid" | "unpaid" | "refunded";
      notes?: string;
      discountAmount: number;
      items: {
        refId?: string;
        itemType: "service" | "product" | "boarding";
        itemName: string;
        qty: number;
        unitPrice: number;
      }[];
    }
  ) => {
    if (!isLiveSupabase) {
      const subtotal = payload.items.reduce(
        (s, it) => s + it.unitPrice * it.qty,
        0
      );
      const totalAmount = Math.max(0, subtotal - payload.discountAmount);
      const cus = customers.find((c) => c.id === payload.customerId);
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                customerId: payload.customerId,
                customerName: cus?.fullName ?? "Khách lẻ",
                docType: payload.docType,
                serviceTag: payload.serviceTag,
                paymentMethod: payload.paymentMethod,
                status: payload.status,
                notes: payload.notes,
                subtotal,
                discountAmount: payload.discountAmount,
                totalAmount,
                items: payload.items.map((it) => ({
                  ...it,
                  lineTotal: it.unitPrice * it.qty,
                })),
              }
            : inv
        )
      );
      pushToast("Đã cập nhật hóa đơn!");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateInvoiceInDb(supabase, invoiceId, payload);
      await syncFromSupabase(false);
      pushToast("Đã cập nhật hóa đơn & đồng bộ Sổ quỹ ✓");
    } catch {
      pushToast("Lỗi cập nhật hóa đơn.", "error");
    }
  };

  const handleCopyInvoiceToPos = (inv: InvoiceRecord) => {
    const mappedLines: UnifiedPosLine[] = inv.items.map((it, idx) => {
      const matchedProd =
        it.itemType === "product"
          ? products.find(
              (p) =>
                (it.refId && p.id === it.refId) ||
                p.name.toLowerCase() === it.itemName.toLowerCase()
            )
          : undefined;
      const matchedSvc =
        it.itemType === "service"
          ? services.find(
              (s) =>
                (it.refId && s.id === it.refId) ||
                s.name.toLowerCase() === it.itemName.toLowerCase()
            )
          : undefined;
      const refId =
        it.refId || matchedProd?.id || matchedSvc?.id || `copy-${idx}-${Date.now()}`;
      const prefix =
        it.itemType === "product"
          ? "prod"
          : it.itemType === "boarding"
          ? "board"
          : "svc";
      return {
        id: `${prefix}-${refId}`,
        itemType: it.itemType,
        refId,
        itemName: it.itemName,
        unitPrice: it.unitPrice,
        qty: it.qty,
        currentStock: matchedProd?.stockQty,
      };
    });
    const cus = inv.customerId
      ? customers.find((c) => c.id === inv.customerId)
      : undefined;
    setPendingPosPrefill({
      title: `Sao chép ${inv.invoiceCode}`,
      customerId: inv.customerId,
      petId: cus?.pets[0]?.id,
      docType: "invoice",
      serviceTag: inv.serviceTag,
      notes: inv.notes
        ? `${inv.notes} (Sao chép từ ${inv.invoiceCode})`
        : `Sao chép từ ${inv.invoiceCode}`,
      lines: mappedLines,
    });
    setActiveTab("pos");
    pushToast(
      `Đã sao chép ${inv.invoiceCode} sang POS Bán hàng — sẵn sàng thanh toán hoặc thêm sản phẩm!`
    );
  };

  const handleCreateInvoiceFromAppointment = (appt: Appointment) => {
    const cleanPhone = appt.phone.replace(/\s+/g, "");
    const matchedCus =
      (appt.customerId
        ? customers.find((c) => c.id === appt.customerId)
        : undefined) ??
      (cleanPhone
        ? customers.find((c) => c.phone.replace(/\s+/g, "") === cleanPhone)
        : undefined) ??
      customers.find(
        (c) => c.fullName.toLowerCase() === appt.customerName.toLowerCase()
      );
    const matchedPet =
      matchedCus?.pets.find(
        (p) =>
          (appt.petId && p.id === appt.petId) ||
          p.name.toLowerCase() === appt.petName.toLowerCase()
      ) ?? matchedCus?.pets[0];

    const matchedSvc = services.find(
      (s) => s.name.toLowerCase() === appt.serviceName.trim().toLowerCase()
    );

    const line: UnifiedPosLine = {
      id: matchedSvc ? `svc-${matchedSvc.id}` : `svc-appt-${appt.id}`,
      itemType: "service",
      refId: matchedSvc?.id ?? `appt-${appt.id}`,
      itemName: matchedSvc?.name ?? appt.serviceName,
      unitPrice: matchedSvc?.price ?? 0,
      qty: Math.max(1, appt.petCount || 1),
    };

    setPendingPosPrefill({
      title: `Lịch ${appt.timeSlot} • ${appt.customerName}`,
      customerId: matchedCus?.id,
      petId: matchedPet?.id,
      docType: "invoice",
      serviceTag:
        appt.category === "clinic" ||
        appt.category === "vaccine" ||
        appt.category === "surgery"
          ? "medical"
          : "retail",
      notes: [
        `Từ lịch hẹn ${appt.appointmentDate} ${appt.timeSlot}`,
        appt.isPickup ? "Đưa đón tận nhà" : "Khách mang đến",
        appt.notes,
      ]
        .filter(Boolean)
        .join(" • "),
      lines: [line],
    });
    setActiveTab("pos");
    pushToast(
      `Đã chuyển lịch hẹn của ${appt.customerName} sang POS Bán hàng!`
    );
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    setInvoices((prev) => prev.filter((i) => i.id !== invoiceId));
    setCashflowEntries((prev) => prev.filter((c) => c.invoiceId !== invoiceId));
    pushToast("Đã xóa hóa đơn, hoàn kho & gỡ phiếu thu liên kết ✓");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteInvoiceInDb(supabase, invoiceId);
      await syncFromSupabase(false);
    } catch {
      pushToast("Lỗi xóa hóa đơn.", "error");
    }
  };

  const handleSaveService = async (payload: {
    id?: string;
    name: string;
    category: "clinic" | "vaccine" | "injection" | "spa" | "boarding";
    price: number;
    durationMinutes: number;
  }) => {
    if (!isLiveSupabase) {
      if (payload.id) {
        setServices((prev) =>
          prev.map((s) => (s.id === payload.id ? { ...s, ...payload } : s))
        );
      } else {
        setServices((prev) => [
          { ...payload, id: `sv-${Date.now()}` },
          ...prev,
        ]);
      }
      pushToast(`Đã lưu dịch vụ "${payload.name}"`);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await saveServiceInDb(supabase, payload);
      await syncFromSupabase(false);
      pushToast(`Đã lưu dịch vụ "${payload.name}" lên Supabase`);
    } catch {
      pushToast("Lỗi lưu dịch vụ.", "error");
    }
  };

  const handleSavePrescriptionTemplate = async (payload: {
    id?: string;
    name: string;
    diseaseGroup: string;
    notes?: string;
    items: PrescriptionTemplateItem[];
  }) => {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await savePrescriptionTemplateInDb(supabase, payload);
      await syncFromSupabase(false);
      pushToast(`Đã lưu toa thuốc mẫu "${payload.name}"`);
    } catch {
      pushToast("Lỗi lưu toa thuốc mẫu.", "error");
    }
  };

  const handleDeletePrescriptionTemplate = async (id: string) => {
    setPrescriptionTemplates((prev) => prev.filter((t) => t.id !== id));
    pushToast("Đã xóa toa thuốc mẫu");
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deletePrescriptionTemplateInDb(supabase, id);
    } catch {
      pushToast("Lỗi xóa toa thuốc mẫu.", "error");
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    setServices((prev) => prev.filter((s) => s.id !== serviceId));
    pushToast("Đã ẩn dịch vụ");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteServiceInDb(supabase, serviceId);
    } catch {
      pushToast("Lỗi xóa dịch vụ.", "error");
    }
  };

  const handleCreateMultiImport = async (payload: {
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
  }) => {
    const qtyMap = new Map(payload.items.map((i) => [i.productId, i]));
    setProducts((prev) =>
      prev.map((p) => {
        const row = qtyMap.get(p.id);
        return row
          ? { ...p, stockQty: p.stockQty + row.qty, costPrice: row.costPrice }
          : p;
      })
    );
    pushToast(`Đã nhập ${payload.items.length} dòng sản phẩm vào kho!`);
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await createMultiItemImportInDb(supabase, payload);
      await syncFromSupabase(false);
    } catch {
      pushToast("Lỗi tạo phiếu nhập hàng nhiều món.", "error");
    }
  };

  const handleCreateSpaStyle = async (payload: {
    breed: string;
    styleName: string;
    description: string;
    estimatedPrice: number;
    durationMinutes: number;
    imageFile?: File | null;
    imageUrlFallback?: string;
    is3d: boolean;
  }) => {
    if (!isLiveSupabase) {
      const url = payload.imageFile
        ? URL.createObjectURL(payload.imageFile)
        : payload.imageUrlFallback || "/spa-styles/poodle-teddy.jpg";
      setSpaStyles((prev) => [
        {
          id: `sp-${Date.now()}`,
          breed: payload.breed,
          styleName: payload.styleName,
          description: payload.description,
          estimatedPrice: payload.estimatedPrice,
          durationMinutes: payload.durationMinutes,
          imageUrl: url,
          is3d: payload.is3d,
        },
        ...prev,
      ]);
      pushToast(`Đã thêm kiểu cắt "${payload.styleName}"`);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      const imageUrl = payload.imageFile
        ? await uploadPetPhotoToStorage(supabase, payload.imageFile)
        : payload.imageUrlFallback || "/spa-styles/poodle-teddy.jpg";
      await createSpaStyleInDb(supabase, {
        breed: payload.breed,
        styleName: payload.styleName,
        description: payload.description,
        estimatedPrice: payload.estimatedPrice,
        durationMinutes: payload.durationMinutes,
        imageUrl,
        is3d: payload.is3d,
      });
      await syncFromSupabase(false);
      pushToast(`Đã lưu kiểu cắt "${payload.styleName}" vào bộ sưu tập`);
    } catch {
      pushToast("Lỗi lưu kiểu cắt Spa.", "error");
    }
  };

  const handleDeleteSpaStyle = async (id: string) => {
    setSpaStyles((prev) => prev.filter((s) => s.id !== id));
    pushToast("Đã xóa mẫu kiểu cắt");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteSpaStyleInDb(supabase, id);
    } catch {
      pushToast("Lỗi xóa mẫu Spa.", "error");
    }
  };

  const handleSettleDebt = async (customer: Customer, payAmount: number) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customer.id
          ? { ...c, debtAmount: Math.max(0, (c.debtAmount ?? 0) - payAmount) }
          : c
      )
    );
    pushToast(`Đã thu nợ cho ${customer.fullName} ✓`);
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await settleCustomerDebtInDb(
        supabase,
        customer.id,
        payAmount,
        customer.debtAmount ?? 0
      );
    } catch {
      pushToast("Lỗi cập nhật công nợ.", "error");
    }
  };

  const handleSaveShopSettings = async (settings: ShopSettings) => {
    setShopSettings(settings);
    pushToast("Đã lưu cài đặt VietQR & thông tin hóa đơn!");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await saveShopSettingsInDb(supabase, settings);
    } catch {
      pushToast("Lỗi lưu cài đặt cửa hàng.", "error");
    }
  };

  // 7. Kho & Nhập hàng (Giai đoạn 3)
  const handleSaveProduct = async (payload: {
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
  }) => {
    if (!isLiveSupabase) {
      if (payload.id) {
        setProducts((prev) =>
          prev.map((p) => (p.id === payload.id ? { ...p, ...payload } : p))
        );
      } else {
        setProducts((prev) => [
          { ...payload, id: `pr-${Date.now()}` },
          ...prev,
        ]);
      }
      pushToast(`Đã lưu sản phẩm "${payload.name}"`);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await saveProductInDb(supabase, payload);
      await syncFromSupabase(false);
      pushToast(`Đã lưu sản phẩm "${payload.name}" lên Supabase`);
    } catch {
      pushToast("Lỗi lưu sản phẩm (kiểm tra trùng SKU).", "error");
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    pushToast("Đã ẩn sản phẩm khỏi danh mục");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteProductInDb(supabase, productId);
    } catch {
      pushToast("Lỗi xóa sản phẩm.", "error");
    }
  };

  const handleCreateSupplier = async (payload: {
    name: string;
    phone: string;
    address: string;
  }) => {
    if (!isLiveSupabase) {
      setSuppliers((prev) => [{ id: `sup-${Date.now()}`, ...payload }, ...prev]);
      pushToast(`Đã thêm nhà cung cấp "${payload.name}"`);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await createSupplierInDb(supabase, payload);
      await syncFromSupabase(false);
      pushToast(`Đã lưu nhà cung cấp "${payload.name}"`);
    } catch {
      pushToast("Lỗi thêm nhà cung cấp.", "error");
    }
  };

  // 8. Nhắc hẹn khách cũ
  const handleUpdateReminderStatus = async (
    id: string,
    status: ReminderItem["status"]
  ) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    pushToast(
      status === "sent"
        ? "Đã copy tin nhắn Zalo & đánh dấu Đã gửi!"
        : "Đã xác nhận khách đặt lịch quay lại ✓"
    );
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateReminderStatusInDb(supabase, id, status);
    } catch {
      pushToast("Lỗi cập nhật nhắc hẹn.", "error");
    }
  };

  // 9. Sổ Thu-Chi & Lương nhân viên (Giai đoạn 4)
  const handleCreateCashflow = async (payload: {
    entryType: "income" | "expense";
    category: string;
    amount: number;
    description: string;
    entryDate: string;
  }) => {
    if (!isLiveSupabase) {
      setCashflowEntries((prev) => [
        {
          id: `cf-${Date.now()}`,
          ...payload,
          entryDate: new Date(payload.entryDate).toLocaleDateString("vi-VN"),
          entryDateIso: payload.entryDate,
        },
        ...prev,
      ]);
      pushToast("Đã ghi phiếu Thu / Chi");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await createCashflowEntryInDb(supabase, payload);
      await syncFromSupabase(false);
      pushToast("Đã lưu phiếu Thu / Chi vào Supabase");
      const currentStaffName =
        staff.find((s) => s.email?.toLowerCase() === userEmail?.toLowerCase())
          ?.fullName ?? userEmail ?? undefined;
      void postTelegramMessage(
        shopSettings,
        formatCashflowTelegramMessage({
          ...payload,
          staffName: currentStaffName,
        }),
        "cashflow"
      );
    } catch {
      pushToast("Lỗi lưu phiếu Thu / Chi.", "error");
    }
  };

  const handleDeleteCashflow = async (id: string) => {
    setCashflowEntries((prev) => prev.filter((c) => c.id !== id));
    pushToast("Đã xóa phiếu Thu / Chi");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteCashflowEntryInDb(supabase, id);
    } catch {
      pushToast("Lỗi xóa phiếu.", "error");
    }
  };

  const handleUpdateStaffComp = async (
    staffId: string,
    baseSalary: number,
    commissionRate: number
  ) => {
    setStaff((prev) =>
      prev.map((s) =>
        s.id === staffId ? { ...s, baseSalary, commissionRate } : s
      )
    );
    pushToast("Đã cập nhật mức lương & hoa hồng nhân viên");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateStaffCompensationInDb(
        supabase,
        staffId,
        baseSalary,
        commissionRate
      );
    } catch {
      pushToast("Lỗi cập nhật lương nhân viên.", "error");
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
    pushToast("Đã xóa nhà cung cấp");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteSupplierInDb(supabase, id);
    } catch {
      pushToast("Lỗi xóa nhà cung cấp.", "error");
    }
  };

  const handleUpdateAppointment = async (item: Appointment) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === item.id ? item : a))
    );
    pushToast("Đã cập nhật thông tin & tag lịch hẹn");
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateAppointmentInDb(supabase, item);
      await syncFromSupabase(false);
    } catch {
      pushToast("Lỗi cập nhật lịch hẹn.", "error");
    }
  };

  const handleUpdateAppointmentStatus = async (
    id: string,
    status: Appointment["status"]
  ) => {
    const targetAppt = appointments.find((a) => a.id === id);
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    pushToast("Đã cập nhật tiến độ lịch hẹn");
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateAppointmentStatusInDb(supabase, id, status);
      if (targetAppt) {
        const labelMap: Record<Appointment["status"], string> = {
          scheduled: "Đã hẹn",
          picked_up: "Đã đón bé",
          checked_in: "Đang làm",
          completed: "Hoàn thành",
        };
        void postTelegramMessage(
          shopSettings,
          formatAppointmentTelegramMessage({
            action: "status",
            customerName: targetAppt.customerName,
            phone: targetAppt.phone,
            petName: targetAppt.petName,
            petCount: targetAppt.petCount,
            serviceName: targetAppt.serviceName,
            date: targetAppt.appointmentDate,
            timeSlot: targetAppt.timeSlot,
            statusLabel: labelMap[status],
            notes: targetAppt.notes,
          }),
          "appointment"
        );
      }
    } catch {
      pushToast("Lỗi cập nhật tiến độ.", "error");
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    pushToast("Đã xóa lịch hẹn");
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteAppointmentInDb(supabase, id);
    } catch {
      pushToast("Lỗi xóa lịch hẹn.", "error");
    }
  };

  const handleQuickCreateCustomerWithPet = async (payload: {
    fullName: string;
    phone: string;
    zaloOrFb: string;
    petName?: string;
    petSpecies?: "dog" | "cat" | "other";
    petBreed?: string;
  }): Promise<string | null> => {
    const supabase = createClient();
    if (!supabase) return null;
    try {
      const cusId = await createCustomerInDb(supabase, {
        fullName: payload.fullName,
        phone: payload.phone,
        zaloOrFb: payload.zaloOrFb,
      });
      if (payload.petName) {
        await createPetInDb(supabase, {
          customerId: cusId,
          name: payload.petName,
          species: payload.petSpecies ?? "dog",
          breed: payload.petBreed ?? "",
          weightKg: 0,
        });
      }
      await syncFromSupabase(false);
      pushToast(`Đã thêm khách hàng ${payload.fullName}`);
      return cusId;
    } catch {
      pushToast("Không thể thêm khách (kiểm tra trùng SĐT).", "error");
      return null;
    }
  };

  const handleUpdateCustomer = async (
    id: string,
    payload: { fullName: string; phone: string; zaloOrFb: string; address: string }
  ) => {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateCustomerInDb(supabase, id, payload);
      await syncFromSupabase(false);
      pushToast("Đã cập nhật thông tin khách hàng");
    } catch {
      pushToast("Lỗi cập nhật khách hàng.", "error");
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    pushToast("Đã xóa khách hàng");
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteCustomerInDb(supabase, id);
    } catch {
      pushToast("Lỗi xóa khách hàng.", "error");
    }
  };

  const handleUpdatePet = async (
    id: string,
    payload: {
      name: string;
      species: "dog" | "cat" | "other";
      breed: string;
      weightKg: number;
      allergies: string;
      photoFile?: File | null;
    }
  ) => {
    const supabase = createClient();
    if (!supabase) return;
    try {
      let photoUrl: string | undefined;
      if (payload.photoFile) {
        photoUrl = await uploadPetPhotoToStorage(supabase, payload.photoFile);
      }
      await updatePetInDb(supabase, id, { ...payload, photoUrl });
      await syncFromSupabase(false);
      pushToast("Đã cập nhật thông tin thú cưng");
    } catch {
      pushToast("Lỗi cập nhật thú cưng.", "error");
    }
  };

  const handleDeletePet = async (id: string) => {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deletePetInDb(supabase, id);
      await syncFromSupabase(false);
      pushToast("Đã xóa thú cưng");
    } catch {
      pushToast("Lỗi xóa thú cưng.", "error");
    }
  };

  const handleDeleteMedicalRecord = async (id: string) => {
    setMedicalRecords((prev) => prev.filter((m) => m.id !== id));
    pushToast("Đã xóa bệnh án");
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteMedicalRecordInDb(supabase, id);
    } catch {
      pushToast("Lỗi xóa bệnh án.", "error");
    }
  };

  const handleUpdateSupplier = async (
    id: string,
    payload: { name: string; phone: string; address: string }
  ) => {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateSupplierInDb(supabase, id, payload);
      await syncFromSupabase(false);
      pushToast("Đã cập nhật nhà cung cấp");
    } catch {
      pushToast("Lỗi cập nhật nhà cung cấp.", "error");
    }
  };

  const handleUpdateCashflow = async (
    id: string,
    payload: {
      entryType: "income" | "expense";
      category: string;
      amount: number;
      description: string;
      entryDate: string;
    }
  ) => {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateCashflowEntryInDb(supabase, id, payload);
      await syncFromSupabase(false);
      pushToast("Đã cập nhật phiếu Thu / Chi");
    } catch {
      pushToast("Lỗi cập nhật phiếu.", "error");
    }
  };

  const handleSaveRolePermission = async (
    role: StaffRole,
    label: string,
    allowedTabs: string[],
    canEdit: boolean,
    canDelete: boolean
  ) => {
    setRolePermissions((prev) =>
      prev.map((rp) =>
        rp.role === role ? { ...rp, allowedTabs, canEdit, canDelete } : rp
      )
    );
    pushToast(`Đã cập nhật quyền cho ${label}`);
    const supabase = createClient();
    if (!supabase) return;
    try {
      await saveRolePermissionsInDb(
        supabase,
        role,
        label,
        allowedTabs,
        canEdit,
        canDelete
      );
    } catch {
      pushToast("Lỗi lưu phân quyền.", "error");
    }
  };

  const handleCreateStaffAccount = async (payload: {
    fullName: string;
    email: string;
    phone: string;
    role: StaffRole;
  }) => {
    // Edge Function admin-create-user đã tự tạo Auth User + lưu vào bảng public.staff
    await syncFromSupabase(false);
    pushToast(`Đã tạo & kích hoạt tài khoản ${payload.fullName} (${payload.email})`);
  };

  const handleUpdateStaffRole = async (staffId: string, role: StaffRole) => {
    setStaff((prev) =>
      prev.map((s) => (s.id === staffId ? { ...s, role } : s))
    );
    pushToast("Đã thay đổi vai trò nhân viên");
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateStaffRoleInDb(supabase, staffId, role);
    } catch {
      pushToast("Lỗi đổi vai trò.", "error");
    }
  };

  const handleUpdateStaffProfile = async (
    staffId: string,
    payload: {
      fullName: string;
      email: string;
      phone: string;
      role: StaffRole;
    }
  ) => {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateStaffProfileInDb(supabase, staffId, payload);
      await syncFromSupabase(false);
      pushToast(`Đã cập nhật tài khoản ${payload.fullName}`);
    } catch {
      pushToast("Lỗi cập nhật thông tin tài khoản.", "error");
    }
  };

  const handleDeleteStaff = async (staffId: string) => {
    setStaff((prev) => prev.filter((s) => s.id !== staffId));
    pushToast("Đã xóa tài khoản nhân viên");
    const supabase = createClient();
    if (!supabase) return;
    try {
      await deleteStaffInDb(supabase, staffId);
    } catch {
      pushToast("Lỗi xóa tài khoản.", "error");
    }
  };

  const handleSendPasswordReset = async (targetEmail: string) => {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.auth.resetPasswordForEmail(
      targetEmail.trim(),
      {
        redirectTo:
          typeof window !== "undefined" ? window.location.origin : undefined,
      }
    );
    if (error) {
      pushToast(`Không gửi được email: ${error.message}`, "error");
      return;
    }
    pushToast(
      `Đã gửi link đặt lại mật khẩu về Gmail ${targetEmail}!`
    );
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-4xl">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (!userEmail || isPasswordRecovery) {
    return (
      <LoginScreen
        isPasswordRecovery={isPasswordRecovery}
        onLoginSuccess={() => {}}
        onPasswordUpdated={() => setIsPasswordRecovery(false)}
      />
    );
  }

  const activeRolePerm = rolePermissions.find((rp) => rp.role === userRole);
  const canEdit =
    userRole === "admin" ? true : activeRolePerm?.canEdit !== false;
  const canDelete =
    userRole === "admin" ? true : Boolean(activeRolePerm?.canDelete);
  const allowedTabs =
    userRole === "admin"
      ? ALL_NAV_ITEMS.map((n) => n.id)
      : activeRolePerm?.allowedTabs ?? [
          "dashboard",
          "pos",
          "appointments",
          "customers",
        ];

  const navItems = ALL_NAV_ITEMS.filter((item) =>
    allowedTabs.includes(item.id)
  );
  const primaryNavItems = navItems.filter((item) => item.group === "primary");
  const moreNavItems = navItems.filter((item) => item.group === "more");
  const mobileQuickTabs = primaryNavItems;
  const dueCount = reminders.filter((r) => r.status === "due").length;
  const activeNav = navItems.find((n) => n.id === activeTab);
  const ActiveNavIcon = activeNav?.icon ?? LayoutDashboard;

  const currentStaffProfile = staff.find(
    (s) =>
      userEmail && s.email?.toLowerCase() === userEmail.trim().toLowerCase()
  );

  return (
    <div className="flex min-h-screen w-full max-w-[100vw] overflow-x-clip bg-slate-100/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }
      />

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Desktop & Drawer Mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white/95 backdrop-blur-md transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 dark:border-slate-800 dark:bg-slate-900/95 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Gocopet"
              className="h-9 w-9 rounded-xl object-cover shadow-xs ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                GOCOPET
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                Thú y & Petshop
              </p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto p-3">
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Vận hành chính
            </p>
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`btn-press flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-blue-50 text-blue-700 shadow-2xs dark:bg-blue-950/70 dark:text-blue-300"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-3 dark:border-slate-800">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Quản lý thêm
            </p>
            {moreNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`btn-press flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-blue-50 text-blue-700 shadow-2xs dark:bg-blue-950/70 dark:text-blue-300"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.id === "reminders" && dueCount > 0 && (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
                      {dueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="space-y-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
            <span className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 text-blue-500" />
              Vai trò:
            </span>
            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold uppercase text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {userRole}
            </span>
          </div>

          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
              isLiveSupabase
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                : "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
            }`}
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              {isLiveSupabase && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  isLiveSupabase ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
            </span>
            <span>
              {isLiveSupabase ? "Realtime Live" : "Chế độ Demo"}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            {isLiveSupabase ? "Đăng xuất" : "Về màn hình đăng nhập"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-surface sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 px-4 lg:px-8 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="btn-press rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-3.5 py-1.5 text-white shadow-sm shadow-blue-600/20">
              <ActiveNavIcon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap text-xs font-extrabold tracking-wide sm:text-sm">
                {activeNav?.label ?? "Tổng quan"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {isLiveSupabase && (
              <button
                onClick={() => syncFromSupabase(false)}
                disabled={syncing}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Đồng bộ</span>
              </button>
            )}

            <button
              onClick={toggleDarkMode}
              title={darkMode ? "Chuyển chế độ Sáng" : "Chuyển chế độ Tối"}
              className="btn-press rounded-xl border border-slate-200 bg-white/80 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Nút tài khoản góc trên phải: bấm vào hiện Thông tin tài khoản & Đăng xuất */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="btn-press flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 py-1 pl-1 pr-2.5 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-[11px] font-bold text-white">
                  {(currentStaffProfile?.fullName ?? userEmail ?? "AD")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <span className="hidden max-w-[140px] truncate text-xs font-semibold text-slate-700 sm:inline-block dark:text-slate-200">
                  {currentStaffProfile?.fullName ?? userEmail}
                </span>
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    onClick={() => setAccountMenuOpen(false)}
                    className="fixed inset-0 z-40"
                  />
                  <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-sm font-bold text-white">
                        {(currentStaffProfile?.fullName ?? userEmail ?? "AD")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {currentStaffProfile?.fullName ?? "Tài khoản Gocopet"}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {userEmail}
                        </p>
                      </div>
                    </div>

                    <div className="my-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Vai trò:</span>
                        <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold uppercase text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {userRole}
                        </span>
                      </div>
                      {currentStaffProfile?.phone && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Số điện thoại:</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {currentStaffProfile.phone}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Quyền thao tác:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Xem{canEdit ? " • Sửa" : ""}
                          {canDelete ? " • Xóa" : ""}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {userEmail && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            handleSendPasswordReset(userEmail);
                          }}
                          className="btn-press flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                        >
                          Đổi / Quên mật khẩu (gửi về Gmail)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          handleLogout();
                        }}
                        className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                      >
                        <LogOut className="h-4 w-4" />
                        Đăng xuất tài khoản
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main
          className={
            activeTab === "pos"
              ? "w-full flex-1 p-3 pb-24 lg:px-5 lg:py-4 lg:pb-4"
              : "mx-auto w-full max-w-7xl flex-1 p-4 pb-24 lg:p-8 lg:pb-8"
          }
        >
          {initialLoading ? (
            <DashboardSkeleton />
          ) : (
            <PageTransition tabKey={activeTab}>
              {activeTab === "dashboard" && (
                <DashboardView
                  appointments={appointments}
                  invoices={invoices}
                  medicalRecords={medicalRecords}
                  cashflowEntries={cashflowEntries}
                  products={products}
                  reminders={reminders}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === "appointments" && (
                <AppointmentsView
                  staff={staff}
                  services={services}
                  appointments={appointments}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onAddAppointment={handleAddAppointment}
                  onUpdateAppointment={handleUpdateAppointment}
                  onUpdateStatus={handleUpdateAppointmentStatus}
                  onDeleteAppointment={handleDeleteAppointment}
                  onCreateInvoiceFromAppointment={
                    handleCreateInvoiceFromAppointment
                  }
                />
              )}
              {activeTab === "customers" && (
                <CustomersPetsView
                  customers={customers}
                  medicalRecords={medicalRecords}
                  invoices={invoices}
                  cashflowEntries={cashflowEntries}
                  staff={staff}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  focusedCustomerId={focusCustomerId}
                  onClearFocusCustomer={() => setFocusCustomerId(null)}
                  onNavigateToInvoice={navigateToInvoice}
                  onNavigateToCashflow={navigateToCashflow}
                  onCreateCustomer={handleCreateCustomer}
                  onUpdateCustomer={handleUpdateCustomer}
                  onDeleteCustomer={handleDeleteCustomer}
                  onCreatePet={handleCreatePet}
                  onUpdatePet={handleUpdatePet}
                  onDeletePet={handleDeletePet}
                  onCreateMedicalRecord={handleCreateMedicalRecord}
                  onDeleteMedicalRecord={handleDeleteMedicalRecord}
                />
              )}
              {activeTab === "boarding" && (
                <BoardingView
                  rooms={rooms}
                  customers={customers}
                  onToggleRoomStatus={handleToggleRoomStatus}
                  onCheckInRoom={handleCheckInRoom}
                />
              )}
              {activeTab === "pos" && (
                <PosInventoryView
                  products={products}
                  services={services}
                  prescriptionTemplates={prescriptionTemplates}
                  rooms={rooms}
                  customers={customers}
                  staff={staff}
                  shopSettings={shopSettings}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onUnifiedCheckout={handleUnifiedCheckout}
                  onSettleDebt={handleSettleDebt}
                  onSaveShopSettings={handleSaveShopSettings}
                  onQuickCreateCustomerWithPet={handleQuickCreateCustomerWithPet}
                  onUpdateCustomer={handleUpdateCustomer}
                  onDeleteCustomer={handleDeleteCustomer}
                  onCreatePet={handleCreatePet}
                  onUpdatePet={handleUpdatePet}
                  onDeletePet={handleDeletePet}
                  onOpenCustomerProfile={navigateToCustomer}
                  pendingPosPrefill={pendingPosPrefill}
                  onConsumePosPrefill={() => setPendingPosPrefill(null)}
                />
              )}
              {activeTab === "invoices" && (
                <InvoicesView
                  invoices={invoices}
                  customers={customers}
                  products={products}
                  services={services}
                  cashflowEntries={cashflowEntries}
                  shopSettings={shopSettings}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  focusedInvoiceId={focusInvoiceId}
                  onClearFocusInvoice={() => setFocusInvoiceId(null)}
                  onCreateNewInvoice={() => setActiveTab("pos")}
                  onConvertOrderToInvoice={handleConvertOrderToInvoice}
                  onUpdateInvoice={handleUpdateInvoice}
                  onDeleteInvoice={handleDeleteInvoice}
                  onCopyInvoiceToPos={handleCopyInvoiceToPos}
                  onNavigateToCustomer={navigateToCustomer}
                  onNavigateToCashflow={navigateToCashflow}
                />
              )}
              {activeTab === "spa_consult" && (
                <SpaConsultView
                  styles={spaStyles}
                  onCreateStyle={handleCreateSpaStyle}
                  onDeleteStyle={handleDeleteSpaStyle}
                  onBookStyle={(style) => {
                    pushToast(
                      `Đã chọn mẫu "${style.styleName}" — Chuyển sang Đặt lịch!`
                    );
                    setActiveTab("appointments");
                  }}
                />
              )}
              {activeTab === "inventory" && (
                <InventoryView
                  products={products}
                  services={services}
                  suppliers={suppliers}
                  batches={batches}
                  inventoryLogs={inventoryLogs}
                  prescriptionTemplates={prescriptionTemplates}
                  onSavePrescriptionTemplate={handleSavePrescriptionTemplate}
                  onDeletePrescriptionTemplate={handleDeletePrescriptionTemplate}
                  onSaveProduct={handleSaveProduct}
                  onDeleteProduct={handleDeleteProduct}
                  onSaveService={handleSaveService}
                  onDeleteService={handleDeleteService}
                  onCreateSupplier={handleCreateSupplier}
                  onCreateMultiImport={handleCreateMultiImport}
                />
              )}
              {activeTab === "purchasing" && (
                <ImportGoodsView
                  products={products}
                  suppliers={suppliers}
                  purchaseOrders={purchaseOrders}
                  onCreateMultiImport={handleCreateMultiImport}
                />
              )}
              {activeTab === "suppliers" && (
                <SuppliersView
                  suppliers={suppliers}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onCreateSupplier={handleCreateSupplier}
                  onUpdateSupplier={handleUpdateSupplier}
                  onDeleteSupplier={handleDeleteSupplier}
                />
              )}
              {activeTab === "cashbook" && (
                <CashbookView
                  cashflowEntries={cashflowEntries}
                  invoices={invoices}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  focusedCashflowId={focusCashflowId}
                  onClearFocusCashflow={() => setFocusCashflowId(null)}
                  onNavigateToInvoice={navigateToInvoice}
                  onNavigateToCustomer={navigateToCustomer}
                  onCreateCashflow={handleCreateCashflow}
                  onUpdateCashflow={handleUpdateCashflow}
                  onDeleteCashflow={handleDeleteCashflow}
                />
              )}
              {activeTab === "reminders" && (
                <RemindersView
                  reminders={reminders}
                  onUpdateStatus={handleUpdateReminderStatus}
                />
              )}
              {activeTab === "reports" && (
                <ReportsView
                  invoices={invoices}
                  products={products}
                  appointments={appointments}
                  staff={staff}
                  cashflowEntries={cashflowEntries}
                  onCreateCashflow={handleCreateCashflow}
                  onDeleteCashflow={handleDeleteCashflow}
                  onUpdateStaffComp={handleUpdateStaffComp}
                />
              )}
              {activeTab === "admin_users" && userRole === "admin" && (
                <AdminPermissionsView
                  staff={staff}
                  rolePermissions={rolePermissions}
                  onSaveRolePermission={handleSaveRolePermission}
                  onCreateStaffAccount={handleCreateStaffAccount}
                  onUpdateStaffProfile={handleUpdateStaffProfile}
                  onDeleteStaff={handleDeleteStaff}
                  onUpdateStaffRole={handleUpdateStaffRole}
                  onSendPasswordReset={handleSendPasswordReset}
                />
              )}
            </PageTransition>
          )}
        </main>
      </div>

      {/* Bottom Navigation Bar riêng cho Điện thoại */}
      <nav className="glass-surface pb-safe fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200/80 px-2 pt-2 lg:hidden dark:border-slate-800">
        {mobileQuickTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`btn-press flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                active
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.short}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="btn-press relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
        >
          <Menu className="h-5 w-5" />
          <span>Thêm</span>
          {dueCount > 0 && (
            <span className="absolute right-2 top-1 h-2 w-2 rounded-full bg-amber-500" />
          )}
        </button>
      </nav>
    </div>
  );
}
