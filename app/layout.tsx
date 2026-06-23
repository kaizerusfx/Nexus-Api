import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/toast";
import { getSettingsAsync } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettingsAsync().catch(() => ({ siteName: "api-proxy", siteLogoUrl: "" }));
  return {
    title: settings.siteName,
    description: "Unified API gateway for Claude & OpenAI — one endpoint, reliable access, clear usage tracking.",
    icons: settings.siteLogoUrl ? { icon: settings.siteLogoUrl, shortcut: settings.siteLogoUrl, apple: settings.siteLogoUrl } : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
