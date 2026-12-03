import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "APEX 30 — Персональный план тренировок на 30 дней",
  description:
    "Умный домашний фитнес-помощник на 30 дней: гантели, отжимания, пресс, планка, безопасная прогрессия нагрузки и контроль восстановления.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050507",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="dark">
      <body className="min-h-screen bg-[#050507] text-[#f4f4f7] bg-mesh-purple selection:bg-violet-500/30 selection:text-violet-100">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
