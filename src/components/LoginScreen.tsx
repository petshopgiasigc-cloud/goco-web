"use client";

import { useState } from "react";
import { KeyRound, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface LoginScreenProps {
  isPasswordRecovery?: boolean;
  onLoginSuccess: () => void;
  onPasswordUpdated?: () => void;
}

export default function LoginScreen({
  isPasswordRecovery = false,
  onLoginSuccess,
  onPasswordUpdated,
}: LoginScreenProps) {
  const [mode, setMode] = useState<"login" | "forgot" | "reset">(
    isPasswordRecovery ? "reset" : "login"
  );
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const supabase = createClient();
    if (!supabase) {
      setError("Chưa cấu hình biến môi trường Supabase trong .env.local");
      setLoading(false);
      return;
    }

    let loginEmail = identifier.trim();
    if (!loginEmail.includes("@")) {
      // Tra cứu email từ số điện thoại trong bảng staff
      const { data: foundEmail, error: rpcErr } = await supabase.rpc(
        "lookup_email_by_phone",
        { p_phone: loginEmail }
      );
      if (rpcErr || !foundEmail) {
        setError(
          "Không tìm thấy tài khoản nhân viên với số điện thoại này. Vui lòng kiểm tra lại SĐT hoặc đăng nhập bằng Email."
        );
        setLoading(false);
        return;
      }
      loginEmail = String(foundEmail);
    }

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (authError) {
      setError(
        authError.message === "Invalid login credentials"
          ? "Sai Email/SĐT hoặc mật khẩu. Hãy kiểm tra lại hoặc bấm 'Quên mật khẩu?'."
          : authError.message
      );
      setLoading(false);
      return;
    }

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.scrollTo(0, 0);
    setLoading(false);
    onLoginSuccess();
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setError("Chưa cấu hình Supabase.");
      setLoading(false);
      return;
    }
    let resetEmail = identifier.trim();
    if (!resetEmail.includes("@")) {
      const { data: foundEmail } = await supabase.rpc("lookup_email_by_phone", {
        p_phone: resetEmail,
      });
      if (!foundEmail) {
        setError("Không tìm thấy Email gắn với số điện thoại này.");
        setLoading(false);
        return;
      }
      resetEmail = String(foundEmail);
    }
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
      resetEmail,
      {
        redirectTo:
          typeof window !== "undefined" ? window.location.origin : undefined,
      }
    );
    setLoading(false);
    if (resetErr) {
      setError(resetErr.message);
      return;
    }
    setInfo(
      `Đã gửi email khôi phục mật khẩu tới ${resetEmail}. Vui lòng mở hộp thư (kiểm tra cả Spam) và bấm vào link để đặt mật khẩu mới.`
    );
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError("Mật khẩu mới cần ít nhất 6 ký tự.");
      return;
    }
    setError(null);
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setError("Chưa cấu hình Supabase.");
      setLoading(false);
      return;
    }
    const { error: updErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setLoading(false);
    if (updErr) {
      setError(updErr.message);
      return;
    }
    setInfo("Đổi mật khẩu thành công! Đang vào hệ thống...");
    onPasswordUpdated?.();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-sky-50 to-blue-100 p-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo.png"
            alt="Gocopet Logo"
            className="h-16 w-16 rounded-2xl object-cover shadow-md ring-2 ring-blue-100 dark:ring-slate-700"
          />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            GOCOPET
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === "forgot"
              ? "Khôi phục mật khẩu qua Email"
              : mode === "reset"
              ? "Đặt mật khẩu mới cho tài khoản"
              : "Đăng nhập hệ thống Phòng khám Thú y & Petshop"}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        {info && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
            {info}
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Email hoặc Số điện thoại
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Nhập email hoặc số điện thoại..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-base focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Mật khẩu
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfo(null);
                    setMode("forgot");
                  }}
                  className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-base focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Đang đăng nhập..." : "Đăng nhập vào Gocopet"}
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgotPassword} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Nhập Email hoặc SĐT để nhận link lấy lại mật khẩu
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Nhập email hoặc số điện thoại..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-base focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Đang gửi email..." : "Gửi link đặt lại mật khẩu"}
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-blue-600"
            >
              ← Quay lại đăng nhập
            </button>
          </form>
        )}

        {mode === "reset" && (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mật khẩu mới (tối thiểu 6 ký tự)
              </label>
              <div className="relative mt-1">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
