import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gocopet — Quản lý Phòng khám Thú y & Petshop",
  description:
    "Hệ thống nội bộ quản lý lịch hẹn, hồ sơ thú cưng, bệnh án, lưu chuồng, bán hàng petshop và tự động nhắc hẹn khách cũ.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="antialiased">{children}</body>
    </html>
  );
}
