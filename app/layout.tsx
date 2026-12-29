import type { Metadata } from "next";
import { Bebas_Neue, Inter, Oswald } from "next/font/google";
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
    default: `${SITE_NAME} – Filmer`,
    template: `%s · ${SITE_NAME}`,
  },
  description: `Se filmer på ${SITE_NAME}. Streamingsajt för ${SITE_DOMAIN}.`,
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
              {SITE_NAME} · {SITE_DOMAIN}
            </footer>
          }
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
