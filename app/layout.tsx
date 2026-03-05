import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bảng Giá Vàng",
  description: "Hệ thống bảng giá vàng trực tuyến",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
