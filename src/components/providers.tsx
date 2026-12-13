"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { RPC2Provider } from "@/contexts/RPC2Context";
import { PublicInfoProvider } from "@/contexts/PublicInfoContext";
import { NodeListProvider } from "@/contexts/NodeListContext";
import { LiveDataProvider } from "@/contexts/LiveDataContext";
import { GlassToaster } from "@/components/liquid-glass/glass-toast";
import { setGlassTempo } from "@/components/liquid-glass/engine";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { PWAUpdatePrompt } from "@/components/PWAUpdatePrompt";
import i18n, { detectExplicitLanguage } from "@/i18n/config";

function ClientBootSync() {
  React.useEffect(() => {
    setGlassTempo("quick");
    const explicitLanguage = detectExplicitLanguage();
    if (explicitLanguage && i18n.language !== explicitLanguage) {
      void i18n.changeLanguage(explicitLanguage);
    }
  }, []);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      storageKey="komari-next-theme"
      enableSystem={false}
      disableTransitionOnChange
    >
      <ClientBootSync />
      <ThemeProvider>
        <RPC2Provider>
          <PublicInfoProvider>
            <NodeListProvider>
              <LiveDataProvider>
                {children}
                <GlassToaster side="top" align="end" gather={false} />
                <OfflineIndicator />
                <PWAInstallPrompt />
                <PWAUpdatePrompt />
              </LiveDataProvider>
            </NodeListProvider>
          </PublicInfoProvider>
        </RPC2Provider>
      </ThemeProvider>
    </NextThemesProvider>
  );
}
