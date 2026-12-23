import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gocopet — Quản lý Phòng khám Thú y & Petshop",
  description:
    "Hệ thống quản lý phòng khám thú y, spa cắt tỉa, bán hàng petshop, kho và sổ quỹ Gocopet.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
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
