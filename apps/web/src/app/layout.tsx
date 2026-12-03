import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "./sw-register";
import { DEFAULT_LOCALE, dirFor } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Random Video Chat",
  description: "Secure random one-to-one video chat platform.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0f19",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={DEFAULT_LOCALE} dir={dirFor(DEFAULT_LOCALE)}>
      <body>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
