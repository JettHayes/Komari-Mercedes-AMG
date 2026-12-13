import type { Metadata } from "next";
import "@/global.css";
import { SpatialBackdrop } from "@/components/SpatialBackdrop";
import { Providers } from "@/components/providers";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import RemainingValueCalculator from "@/components/RemainingValueCalculator";
import WelcomeBubble from "@/components/race/WelcomeBubble";
import DocumentTitleSync from "@/components/DocumentTitleSync";

// Komari server replaces these exact placeholders with site title/description.
// See: https://komari-document.pages.dev/dev/theme
export const metadata: Metadata = {
  title: "Komari Monitor",
  description: "A simple server monitor tool.",
  icons: {
    icon: [{ url: "/assets/aperture-logo.png", type: "image/png" }],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/assets/pwa-icon.png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground min-h-dvh flex flex-col">
        <Providers>
          <SpatialBackdrop />
          <DocumentTitleSync />
          <NavBar />
          <main className="flex-1 pt-4 pb-8 md:pt-6 md:pb-12">{children}</main>
          <Footer />
          <RemainingValueCalculator />
          <WelcomeBubble />
        </Providers>
      </body>
    </html>
  );
}
