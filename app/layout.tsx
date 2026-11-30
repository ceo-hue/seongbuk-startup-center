import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/app/components/shell/SiteChrome";
import { SiteFooter } from "@/app/components/shell/SiteFooter";
import { SETTINGS_BOOT_SCRIPT } from "@/app/components/shell/settings";
import { RevealObserver } from "@/app/components/fx/RevealObserver";
import { GeometryFx } from "@/app/components/fx/GeometryFx";
import { CENTER } from "@/app/components/shell/nav-items";

// 본문·제목: Noto Sans KR (제목은 900으로 아주 굵게). 라벨: IBM Plex Mono (무료 OFL 글꼴)
const noto = Noto_Sans_KR({
  weight: ["400", "500", "700", "900"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-noto",
});

const plex = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plex",
});

const siteUrl = URL.parse(process.env.NEXT_PUBLIC_SITE_URL ?? "");
const publicSiteUrl = siteUrl && ["http:", "https:"].includes(siteUrl.protocol)
  && !["localhost", "127.0.0.1", "[::1]"].includes(siteUrl.hostname);

export const metadata: Metadata = {
  metadataBase: process.env.NODE_ENV === "production" && publicSiteUrl ? new URL(siteUrl.origin) : undefined,
  title: CENTER.name,
  description: "다시, 도전할 수 있는 중장년 기술창업의 플랫폼",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: CENTER.name,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F5FA" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0C1E" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      data-theme="light"
      data-text="large"
      className={`${noto.variable} ${plex.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* 저장된 화면 설정을 첫 그리기 전에 적용 (깜빡임 방지) */}
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_BOOT_SCRIPT }} />
      </head>
      <body>
        <SiteChrome />
        <div id="main" tabIndex={-1} style={{ outline: "none" }}>
          {children}
        </div>
        <SiteFooter />
        <RevealObserver />
        <GeometryFx />
      </body>
    </html>
  );
}
