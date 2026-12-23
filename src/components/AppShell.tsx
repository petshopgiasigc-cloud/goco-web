"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  BellRing,
  CalendarClock,
  Database,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PawPrint,
  RefreshCw,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import {
  INITIAL_APPOINTMENTS,
  INITIAL_BOARDING_ROOMS,
  INITIAL_CUSTOMERS,
  INITIAL_MEDICAL_RECORDS,
  INITIAL_PRODUCTS,
  INITIAL_REMINDERS,
  INITIAL_STAFF,
} from "@/data/mockData";
import {
  Appointment,
  BoardingRoom,
  Customer,
  MedicalRecord,
  Product,
  ReminderItem,
  StaffMember,
} from "@/types/database";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  checkoutPosInDb,
  createAppointmentInDb,
  fetchAllGocopetData,
  updateBoardingRoomStatusInDb,
  updateReminderStatusInDb,
} from "@/lib/gocopetService";
import LoginScreen from "@/components/LoginScreen";
import DashboardView from "@/components/modules/DashboardView";
import AppointmentsView from "@/components/modules/AppointmentsView";
import CustomersPetsView from "@/components/modules/CustomersPetsView";
import BoardingView from "@/components/modules/BoardingView";
import PosInventoryView from "@/components/modules/PosInventoryView";
import RemindersView from "@/components/modules/RemindersView";
import ReportsView from "@/components/modules/ReportsView";

const NAV_ITEMS = [
  { id: "dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { id: "appointments", label: "Lịch hẹn", icon: CalendarClock },
  { id: "customers", label: "Khách & Thú cưng", icon: Users },
  { id: "boarding", label: "Lưu chuồng", icon: Home },
  { id: "pos", label: "Bán hàng & Kho", icon: ShoppingBag },
  { id: "reminders", label: "Nhắc hẹn", icon: BellRing },
  { id: "reports", label: "Báo cáo & Ads", icon: BarChart3 },
];

export default function AppShell() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authChecking, setAuthChecking] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [appointments, setAppointments] =
    useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>(
    INITIAL_MEDICAL_RECORDS
  );
  const [rooms, setRooms] = useState<BoardingRoom[]>(INITIAL_BOARDING_ROOMS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [reminders, setReminders] = useState<ReminderItem[]>(INITIAL_REMINDERS);

  const supabaseReady = isSupabaseConfigured();
  const isLiveSupabase = Boolean(supabaseReady && userEmail && !demoMode);

  const syncFromSupabase = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    setSyncing(true);
    try {
      const snap = await fetchAllGocopetData(supabase);
      if (snap.staff.length > 0) setStaff(snap.staff);
      setAppointments(snap.appointments);
      setCustomers(snap.customers);
      setMedicalRecords(snap.medicalRecords);
      if (snap.rooms.length > 0) setRooms(snap.rooms);
      if (snap.products.length > 0) setProducts(snap.products);
      setReminders(snap.reminders);
    } catch (err) {
      console.error("Lỗi đồng bộ Supabase:", err);
    } finally {
      setSyncing(false);
    }
  }, []);

  // Kiểm tra phiên đăng nhập Supabase Auth
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setDemoMode(true);
      setAuthChecking(false);
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        setUserEmail(data.user.email);
      }
      setAuthChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserEmail(session?.user?.email ?? null);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Tải dữ liệu thật + bật Realtime khi đã đăng nhập Supabase
  useEffect(() => {
    if (!isLiveSupabase) return;
    syncFromSupabase();

    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel("gocopet-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        () => syncFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "boarding_rooms" },
        () => syncFromSupabase()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isLiveSupabase, syncFromSupabase]);

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserEmail(null);
    setDemoMode(false);
  };

  // Optimistic UI + ghi Supabase cho Đặt lịch hẹn
  const handleAddAppointment = async (item: Appointment) => {
    setAppointments((prev) => [...prev, item]);
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await createAppointmentInDb(supabase, item);
      await syncFromSupabase();
    } catch (err) {
      console.error("Không thể lưu lịch hẹn:", err);
    }
  };

  // Optimistic UI + ghi Supabase cho Lưu chuồng
  const handleToggleRoomStatus = async (roomId: string) => {
    const target = rooms.find((r) => r.id === roomId);
    if (!target) return;
    const nextStatus: BoardingRoom["status"] =
      target.status === "occupied"
        ? "cleaning"
        : target.status === "cleaning"
        ? "available"
        : "occupied";

    setRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        if (nextStatus === "cleaning") {
          return {
            ...room,
            status: "cleaning",
            petName: undefined,
            ownerName: undefined,
            checkIn: undefined,
            checkOut: undefined,
            feedingNotes: undefined,
          };
        }
        if (nextStatus === "available") {
          return { ...room, status: "available" };
        }
        return {
          ...room,
          status: "occupied",
          petName: "Bé mới check-in",
          ownerName: "Khách nội bộ",
          checkIn: "Hôm nay",
          checkOut: "Ngày mai",
          feedingNotes: "Ăn 2 bữa/ngày",
        };
      })
    );

    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateBoardingRoomStatusInDb(supabase, roomId, nextStatus);
    } catch (err) {
      console.error("Không thể cập nhật trạng thái chuồng:", err);
    }
  };

  // Optimistic UI + ghi Supabase cho POS & Trừ tồn kho
  const handleCheckout = async (
    cart: Record<string, number>,
    discountPercent: number
  ) => {
    const snapshotProducts = [...products];
    setProducts((prev) =>
      prev.map((p) =>
        cart[p.id] ? { ...p, stockQty: Math.max(0, p.stockQty - cart[p.id]) } : p
      )
    );

    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await checkoutPosInDb(supabase, cart, snapshotProducts, discountPercent);
    } catch (err) {
      console.error("Không thể lưu hóa đơn POS:", err);
    }
  };

  // Optimistic UI + ghi Supabase cho Nhắc hẹn
  const handleUpdateReminderStatus = async (
    id: string,
    status: ReminderItem["status"]
  ) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    if (!isLiveSupabase) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateReminderStatusInDb(supabase, id, status);
    } catch (err) {
      console.error("Không thể cập nhật nhắc hẹn:", err);
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
        Đang kiểm tra phiên đăng nhập Gocopet...
      </div>
    );
  }

  if (supabaseReady && !userEmail && !demoMode) {
    return (
      <LoginScreen
        onLoginSuccess={() => {
          setDemoMode(false);
        }}
        onEnterDemo={() => setDemoMode(true)}
      />
    );
  }

  const dueCount = reminders.filter((r) => r.status === "due").length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <PawPrint className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                GOCOPET
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                Vet Clinic & Petshop
              </p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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
        </nav>

        <div className="space-y-2 border-t border-slate-100 p-4">
          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
              isLiveSupabase
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <Database className="h-4 w-4 shrink-0" />
            <span>
              {isLiveSupabase
                ? "Supabase Live + Realtime"
                : "Chế độ Demo (Chưa đăng nhập)"}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {isLiveSupabase ? "Đăng xuất" : "Về màn hình đăng nhập"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-700">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {isLiveSupabase && (
              <button
                onClick={syncFromSupabase}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                Đồng bộ
              </button>
            )}
            <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-block">
              {userEmail ?? "Demo • Gocopet"}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
              {(userEmail ?? "AD").slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          {activeTab === "dashboard" && (
            <DashboardView
              appointments={appointments}
              rooms={rooms}
              products={products}
              reminders={reminders}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === "appointments" && (
            <AppointmentsView
              staff={staff}
              appointments={appointments}
              onAddAppointment={handleAddAppointment}
            />
          )}
          {activeTab === "customers" && (
            <CustomersPetsView
              customers={customers}
              medicalRecords={medicalRecords}
            />
          )}
          {activeTab === "boarding" && (
            <BoardingView
              rooms={rooms}
              onToggleRoomStatus={handleToggleRoomStatus}
            />
          )}
          {activeTab === "pos" && (
            <PosInventoryView products={products} onCheckout={handleCheckout} />
          )}
          {activeTab === "reminders" && (
            <RemindersView
              reminders={reminders}
              onUpdateStatus={handleUpdateReminderStatus}
            />
          )}
          {activeTab === "reports" && <ReportsView />}
        </main>
      </div>
    </div>
  );
}
