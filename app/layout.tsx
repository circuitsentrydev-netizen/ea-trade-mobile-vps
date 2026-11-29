import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Ea Fab",
  description: "Ea Fab — your mobile control centre for Expert Advisor hosting, MT5 account management and mentor signals.",
  applicationName: "Ea Fab",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Ea Fab" }
};

export const viewport: Viewport = {
  themeColor: "#090D14",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-ZA"><body><div className="flex min-h-screen flex-col"><div className="flex-1">{children}</div><SiteFooter /></div></body></html>;
}
