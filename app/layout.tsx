import type { Metadata } from "next";
import { Bebas_Neue, Inter, Oswald } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { SiteChrome } from "@/components/SiteChrome";
import { SiteHeader } from "@/components/SiteHeader";
import { SITE_DOMAIN, SITE_NAME } from "@/lib/constants";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const bebas = Bebas_Neue({
  variable: "--font-bebas",
  subsets: ["latin"],
  weight: "400",
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} – Live`,
    template: `%s · ${SITE_NAME}`,
  },
  description: `Titta på livesändningar på ${SITE_NAME}.`,
  applicationName: SITE_NAME,
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="sv"
      className={`${inter.variable} ${bebas.variable} ${oswald.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <SiteChrome
          header={<SiteHeader />}
          footer={
            <footer className="border-t border-[var(--line)] px-4 py-6 text-center text-sm text-[var(--muted)]">
              <p>
                {SITE_NAME} · {SITE_DOMAIN}
              </p>
              <p className="mt-2 flex flex-wrap justify-center gap-4">
                <a href="/installera">Installera appen</a>
                <a href="/tv">Android TV</a>
              </p>
            </footer>
          }
        >
          {children}
        </SiteChrome>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
