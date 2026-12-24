"use client";

import { useState } from "react";
import {
  Edit3,
  KeyRound,
  Mail,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { RolePermission, StaffMember, StaffRole } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { SpringModal } from "@/components/ui/MotionPrimitives";

export const ALL_PERMISSION_TABS = [
  { id: "dashboard", label: "Tổng quan" },
  { id: "pos", label: "POS Bán hàng" },
  { id: "appointments", label: "Đặt lịch" },
  { id: "customers", label: "Khách & Thú cưng" },
  { id: "invoices", label: "Hóa đơn & Đơn đặt" },
  { id: "spa_consult", label: "Tư vấn Spa 3D" },
  { id: "inventory", label: "Kho & Dịch vụ" },
  { id: "purchasing", label: "Nhập hàng" },
  { id: "suppliers", label: "Nhà cung cấp" },
  { id: "cashbook", label: "Sổ Quỹ Thu-Chi" },
  { id: "boarding", label: "Lưu chuồng" },
  { id: "reminders", label: "Nhắc hẹn" },
  { id: "reports", label: "Báo cáo & Lương" },
];

const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Admin (Quản trị)",
  owner: "Chủ shop",
  vet: "Bác sĩ thú y",
  groomer: "Nhân viên cắt tỉa (Spa)",
  cashier: "Thu ngân / Bán hàng",
};

interface AdminPermissionsViewProps {
  staff: StaffMember[];
  rolePermissions: RolePermission[];
  onSaveRolePermission: (
    role: StaffRole,
    label: string,
    allowedTabs: string[],
    canEdit: boolean,
    canDelete: boolean
  ) => Promise<void>;
  onCreateStaffAccount: (payload: {
    fullName: string;
    email: string;
    phone: string;
    role: StaffRole;
  }) => Promise<void>;
  onUpdateStaffProfile: (
    staffId: string,
    payload: {
      fullName: string;
      email: string;
      phone: string;
      role: StaffRole;
    }
  ) => Promise<void>;
  onDeleteStaff: (staffId: string) => Promise<void>;
  onUpdateStaffRole: (staffId: string, role: StaffRole) => Promise<void>;
  onSendPasswordReset: (email: string) => Promise<void>;
}

export default function AdminPermissionsView({
  staff,
  rolePermissions,
  onSaveRolePermission,
  onCreateStaffAccount,
  onUpdateStaffProfile,
  onDeleteStaff,
  onUpdateStaffRole,
  onSendPasswordReset,
}: AdminPermissionsViewProps) {
  const [subTab, setSubTab] = useState<"permissions" | "accounts">("accounts");
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<StaffRole>("groomer");
  const [creating, setCreating] = useState(false);
  const [createNote, setCreateNote] = useState<string | null>(null);

  const toggleTabForRole = async (rp: RolePermission, tabId: string) => {
    if (rp.role === "admin") return;
    const exists = rp.allowedTabs.includes(tabId);
    const nextTabs = exists
      ? rp.allowedTabs.filter((t) => t !== tabId)
      : [...rp.allowedTabs, tabId];
    await onSaveRolePermission(
      rp.role,
      rp.label,
      nextTabs,
      rp.canEdit,
      rp.canDelete
    );
  };

  const toggleCrudFlag = async (
    rp: RolePermission,
    field: "canEdit" | "canDelete"
  ) => {
    if (rp.role === "admin") return;
    await onSaveRolePermission(
      rp.role,
      rp.label,
      rp.allowedTabs,
      field === "canEdit" ? !rp.canEdit : rp.canEdit,
      field === "canDelete" ? !rp.canDelete : rp.canDelete
    );
  };

  const openNewAccount = () => {
    setEditingStaff(null);
    setFullName("");
    setEmail("");
    setPassword("");
    setPhone("");
    setRole("groomer");
    setOpenCreateModal(true);
  };

  const openEditAccount = (m: StaffMember) => {
    setEditingStaff(m);
    setFullName(m.fullName);
    setEmail(m.email ?? "");
    setPassword("");
    setPhone(m.phone ?? "");
    setRole(m.role);
    setOpenCreateModal(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    setCreating(true);
    setCreateNote(null);
    try {
      const supabase = createClient();
      if (editingStaff) {
        await onUpdateStaffProfile(editingStaff.id, {
          fullName,
          email,
          phone,
          role,
        });
        // Nếu Admin có nhập mật khẩu mới khi Sửa → kích hoạt / đặt lại mật khẩu ngay trên Supabase Auth
        if (supabase && password.trim().length >= 6) {
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData.session?.access_token;
          const { data: fnData, error: fnErr } = await supabase.functions.invoke(
            "admin-create-user",
            {
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
              body: {
                action: "set_password_only",
                email: email.trim(),
                password: password.trim(),
                fullName,
                phone,
                role,
              },
            }
          );
          if (fnErr || fnData?.error) {
            setCreateNote(
              `Lỗi đặt mật khẩu: ${fnData?.error ?? fnErr?.message}`
            );
            return;
          }
          setCreateNote(
            `Đã kích hoạt & đặt mật khẩu mới cho ${email.trim()} — có thể đăng nhập ngay!`
          );
        }
      } else {
        if (!supabase) {
          setCreateNote("Chưa cấu hình kết nối Supabase.");
          return;
        }
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        const { data: fnData, error: fnErr } = await supabase.functions.invoke(
          "admin-create-user",
          {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            body: {
              fullName: fullName.trim(),
              email: email.trim(),
              password: password.trim(),
              phone: phone.trim(),
              role,
            },
          }
        );

        if (fnErr || fnData?.error) {
          setCreateNote(
            `Không thể tạo tài khoản Auth: ${fnData?.error ?? fnErr?.message}`
          );
          return;
        }

        // Đồng bộ lại danh sách nhân viên (Edge Function đã tự lưu vào public.staff)
        await onCreateStaffAccount({ fullName, email, phone, role });
        setCreateNote(
          `Đã tạo & kích hoạt tài khoản ${email.trim()} thành công — đăng nhập được ngay lập tức!`
        );
      }
      setEditingStaff(null);
      setFullName("");
      setEmail("");
      setPassword("");
      setPhone("");
      setOpenCreateModal(false);
    } finally {
      setCreating(false);
    }
  };

  const handleQuickResetMail = async (targetEmail: string) => {
    const supabase = createClient();
    if (!supabase) return;
    await onSendPasswordReset(targetEmail);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Phân quyền Hiển thị & Quản lý Tài khoản
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Admin (<strong>tamfa0x@gmail.com</strong>) tự bật/tắt màn hình hiển
            thị cho Chủ shop, Bác sĩ, Nhân viên cắt tỉa, Thu ngân và tạo tài
            khoản mới.
          </p>
        </div>
        <button
          onClick={openNewAccount}
          className="btn-press inline-flex items-center justify-center gap-1.5 self-start rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
        >
          <UserPlus className="h-4 w-4" />
          Tạo tài khoản nhân viên
        </button>
      </div>

      {createNote && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          {createNote}
        </div>
      )}

      <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          onClick={() => setSubTab("permissions")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "permissions"
              ? "bg-blue-600 text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Cài đặt quyền hiển thị
        </button>
        <button
          onClick={() => setSubTab("accounts")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === "accounts"
              ? "bg-blue-600 text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <Users className="h-4 w-4" />
          Danh sách tài khoản ({staff.length})
        </button>
      </div>

      {/* TAB 1: BẢNG PHÂN QUYỀN TỰ BẬT/TẮT TỪNG MÀN HÌNH */}
      {subTab === "permissions" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {rolePermissions
            .filter((rp) => rp.role !== "admin")
            .map((rp) => (
              <div
                key={rp.role}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {ROLE_LABELS[rp.role]}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Đang bật {rp.allowedTabs.length}/
                      {ALL_PERMISSION_TABS.length} chức năng
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {rp.role}
                  </span>
                </div>

                <div className="mb-3 grid grid-cols-2 gap-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <span>Quyền Sửa</span>
                    <input
                      type="checkbox"
                      checked={rp.canEdit}
                      onChange={() => toggleCrudFlag(rp, "canEdit")}
                      className="h-4 w-4 accent-emerald-600"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2 text-xs font-bold text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
                    <span>Quyền Xóa</span>
                    <input
                      type="checkbox"
                      checked={rp.canDelete}
                      onChange={() => toggleCrudFlag(rp, "canDelete")}
                      className="h-4 w-4 accent-rose-600"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {ALL_PERMISSION_TABS.map((tab) => {
                    const checked = rp.allowedTabs.includes(tab.id);
                    return (
                      <label
                        key={tab.id}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          checked
                            ? "border-blue-300 bg-blue-50/70 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200"
                            : "border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400"
                        }`}
                      >
                        <span className="truncate">{tab.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTabForRole(rp, tab.id)}
                          className="h-4 w-4 accent-blue-600"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* TAB 2: DANH SÁCH TÀI KHOẢN & ĐỔI VAI TRÒ */}
      {subTab === "accounts" && (
        <div className="space-y-2.5">
          {staff.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: m.avatarColor }}
                >
                  {m.fullName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {m.fullName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {m.email || "Chưa gán email"} {m.phone ? `• ${m.phone}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={m.role}
                  disabled={m.email?.toLowerCase() === "tamfa0x@gmail.com"}
                  onChange={(e) =>
                    onUpdateStaffRole(m.id, e.target.value as StaffRole)
                  }
                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="admin">Admin (Quản trị)</option>
                  <option value="owner">Chủ shop</option>
                  <option value="vet">Bác sĩ thú y</option>
                  <option value="groomer">Nhân viên cắt tỉa (Spa)</option>
                  <option value="cashier">Thu ngân / Bán hàng</option>
                </select>
                {m.email && (
                  <button
                    type="button"
                    onClick={() => handleQuickResetMail(m.email!)}
                    title="Gửi link đặt lại mật khẩu về Gmail"
                    className="btn-press inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Reset MK
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditAccount(m)}
                  title="Sửa thông tin tài khoản"
                  className="btn-press flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                {m.email?.toLowerCase() !== "tamfa0x@gmail.com" && (
                  <button
                    type="button"
                    onClick={() => onDeleteStaff(m.id)}
                    title="Xóa tài khoản"
                    className="btn-press flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 text-rose-500 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Thêm / Sửa tài khoản */}
      <SpringModal
        open={openCreateModal}
        onClose={() => {
          setEditingStaff(null);
          setOpenCreateModal(false);
        }}
        title={
          editingStaff
            ? `Sửa tài khoản — ${editingStaff.fullName}`
            : "Tạo tài khoản Chủ shop / Nhân viên mới"
        }
      >
        <form onSubmit={handleSaveAccount} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Họ và tên *
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: Minh Anh (Cắt tỉa)"
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Email đăng nhập *
              </label>
              <input
                type="email"
                required
                disabled={editingStaff?.email?.toLowerCase() === "tamfa0x@gmail.com"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nhanvien@gmail.com"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base disabled:opacity-60 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {editingStaff
                  ? "Đặt lại / Kích hoạt mật khẩu mới (tùy chọn, ≥ 6 ký tự)"
                  : "Mật khẩu khởi tạo (≥ 6 ký tự) *"}
              </label>
              <input
                type="password"
                minLength={6}
                required={!editingStaff}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  editingStaff
                    ? "Để trống nếu giữ nguyên mật khẩu cũ"
                    : "••••••"
                }
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Vai trò phân quyền
              </label>
              <select
                value={role}
                disabled={editingStaff?.email?.toLowerCase() === "tamfa0x@gmail.com"}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base disabled:opacity-60 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="admin">Admin (Quản trị)</option>
                <option value="owner">Chủ shop</option>
                <option value="vet">Bác sĩ thú y</option>
                <option value="groomer">Nhân viên cắt tỉa (Spa)</option>
                <option value="cashier">Thu ngân / Bán hàng</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Số điện thoại (dùng để đăng nhập bằng SĐT)
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09xx..."
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-base sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <KeyRound className="h-3.5 w-3.5 shrink-0" />
            {editingStaff
              ? "Cập nhật thông tin hiển thị, SĐT đăng nhập và vai trò của tài khoản."
              : "Tài khoản sẽ nhận quyền hiển thị đúng theo bảng Phân quyền bên ngoài."}
          </p>
          <button
            type="submit"
            disabled={creating}
            className="btn-press w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {creating
              ? "Đang lưu..."
              : editingStaff
              ? "Lưu thay đổi tài khoản"
              : "Tạo tài khoản & Phân quyền"}
          </button>
        </form>
      </SpringModal>
    </div>
  );
}
