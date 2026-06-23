import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { AnnouncementSurface } from "@/components/announcement";
import { announcementFromSettings } from "@/lib/announcement";
import { getSettingsAsync } from "@/lib/settings";
import { SiteLogo } from "./site-logo";

export async function LandingNav() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettingsAsync()]);
  const primaryHref = user ? "/dashboard" : "/register";
  const primaryLabel = user ? "Console" : "Get Access";
  const announcement = announcementFromSettings(settings);

  return (
    <>
      <header className="landing-nav">
        <Link href="/" className="landing-brand" aria-label={settings.siteName}>
          <SiteLogo logoUrl={settings.siteLogoUrl} alt={settings.siteName} className="landing-logo" />
          <span>{settings.siteName}</span>
        </Link>
        <nav className="landing-links" aria-label="Navigation">
          <Link href="/#routing">Integration</Link>
          <Link href="/model-square">Models</Link>
          <Link href="/#control">Features</Link>
          <Link href="/docs">Docs</Link>
        </nav>
        <div className="landing-actions">
          {!user && <Link className="btn ghost" href="/login">Sign In</Link>}
          <Link className="btn primary" href={primaryHref}>{primaryLabel}</Link>
        </div>
      </header>
      <AnnouncementSurface announcement={announcement} scope="landing" />
    </>
  );
}
