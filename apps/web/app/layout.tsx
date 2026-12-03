import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { MOSAFEME_PAGE_ATTR } from "./_components/overlay/selection";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MoSafeMe: trợ lý nhận biết lừa đảo",
  description: "Bôi đen một đoạn tin nhắn để kiểm tra dấu hiệu lừa đảo, kèm bằng chứng rõ ràng.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" {...{ [MOSAFEME_PAGE_ATTR]: "" }}>
      <body className={`${beVietnam.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
