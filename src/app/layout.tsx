import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "NeuroDesk — Aurora Studio",
  description: "A personal AI studio for thinking, creating and building with clarity.",
  applicationName: "NeuroDesk",
  appleWebApp: { capable: true, title: "NeuroDesk", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#090d18",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
