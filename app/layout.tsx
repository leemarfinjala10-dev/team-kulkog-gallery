import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter, Saira_Stencil_One } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import OfflineBanner from "@/components/OfflineBanner";
import PwaRegister from "@/components/PwaRegister";
import { FULL_NAME, SITE_DESCRIPTION } from "@/lib/site";

/* 3 families, latin subset only, swap so text paints immediately. */
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  weight: ["400", "500", "600"],
});

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-barlow",
  weight: ["500", "600", "700"],
});

const stencil = Saira_Stencil_One({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-stencil",
  weight: ["400"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: FULL_NAME,
  description: SITE_DESCRIPTION,
  applicationName: "TEAM KULKOG",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TEAM KULKOG",
  },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website",
    locale: "tl_PH",
    siteName: "TEAM KULKOG",
    title: FULL_NAME,
    description: SITE_DESCRIPTION,
    url: siteUrl,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: FULL_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: FULL_NAME,
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
  ],
};

/* Runs before first paint: no theme flash, and slow devices get a
   "slow" flag so CSS can turn off non-essential animation. */
const bootScript = `(function(){try{
var d=document.documentElement;
var t=localStorage.getItem('tk-theme');
if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}
d.classList.add(t);
var c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
if(c&&(c.saveData||/\\b(2g|slow-2g)\\b/.test(c.effectiveType||''))){d.dataset.net='slow';}
}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fil" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <link
            rel="preconnect"
            href={process.env.NEXT_PUBLIC_SUPABASE_URL}
            crossOrigin=""
          />
        )}
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
      </head>
      <body className={`${inter.variable} ${barlow.variable} ${stencil.variable} antialiased`}>
        <div className="relative z-10 flex min-h-dvh flex-col">
          <Header />
          <OfflineBanner />
          {children}
          <footer className="mt-auto">
            <div className="caution" />
            <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 text-center sm:pb-8">
              <p className="font-head text-[0.62rem] font-semibold uppercase leading-relaxed tracking-[0.12em] text-fg/50 sm:text-[0.7rem] sm:tracking-[0.2em]">
                Mga alaala ng TEAM KULKOG - OLD LANDFILL FIGHTERS
              </p>
            </div>
          </footer>
        </div>
        <PwaRegister />
      </body>
    </html>
  );
}
