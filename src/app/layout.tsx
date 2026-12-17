import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";

const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Reply Pocket", template: "%s | Reply Pocket" },
  description:
    "丁寧さはそのままに、返信をもっと手軽に。自分らしい定型文を、ワンタップでコピーできます。",
  appleWebApp: { capable: true, title: "Reply Pocket" },
  // 定型文の中の数字を、電話番号のリンクにしない。
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fff5f1",
  // スマホの下の操作バーと重ならないよう、余白の値（safe-area）を使えるようにする。
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${notoSansJp.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
