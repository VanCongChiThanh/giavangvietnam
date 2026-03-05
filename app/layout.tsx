import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Bảng Giá Vàng Trực Tuyến | Cập Nhật Liên Tục",
    template: "%s | Giá Vàng Việt Nam",
  },
  description:
    "Hệ thống bảng giá vàng trực tuyến cho tiệm vàng. Cập nhật giá vàng 9999, vàng 98, vàng tây theo thời gian thực. Tạo bảng giá vàng riêng cho cửa hàng của bạn.",
  keywords: [
    "giá vàng",
    "bảng giá vàng",
    "giá vàng hôm nay",
    "giá vàng 9999",
    "giá vàng 98",
    "giá vàng tây",
    "giá vàng trực tuyến",
    "tiệm vàng",
    "gold price vietnam",
  ],
  metadataBase: new URL("https://giavangvietnam.vercel.app"),
  openGraph: {
    title: "Bảng Giá Vàng Trực Tuyến | Cập Nhật Liên Tục",
    description:
      "Hệ thống bảng giá vàng trực tuyến cho tiệm vàng. Cập nhật giá vàng theo thời gian thực.",
    url: "https://giavangvietnam.vercel.app",
    siteName: "Giá Vàng Việt Nam",
    locale: "vi_VN",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  alternates: {
    canonical: "https://giavangvietnam.vercel.app",
  },
  verification: {
    // Thêm mã xác minh Google Search Console ở đây sau khi đăng ký
    // google: "mã-xác-minh-của-bạn",
  },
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
