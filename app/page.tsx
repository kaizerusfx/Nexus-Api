import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LandingNav } from "@/components/landing-nav";
import { getSettingsAsync } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettingsAsync()]);
  const primaryHref = user ? "/dashboard" : "/register";
  const primaryLabel = user ? "Console" : "Get Access";

  return (
    <div className="landing-page">
      <LandingNav />

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <div className="landing-kicker mono">{settings.siteName} / OpenAI gateway</div>
          <h1>One gateway, reliable access to leading AI models.</h1>
          <p>
            A model access gateway for products, developers, and teams. Use a unified API to call Claude and OpenAI, reducing integration differences with stable responses and clear usage tracking.
          </p>
          <div className="landing-hero-actions">
            <Link className="btn primary" href={primaryHref}>{primaryLabel}</Link>
            <Link className="btn" href="/model-square">Model Square</Link>
            <Link className="btn" href="/docs">API Docs</Link>
          </div>
        </div>

        <div className="landing-console landing-orbit" aria-label="AI Gateway Dashboard Preview">
          <div className="landing-console-head">
            <span className="dot live" />
            <span className="mono">gateway.session</span>
            <span className="landing-console-status mono">stable</span>
          </div>
          <div className="orbit-body">
            <div className="orbit-map mono">
              <div className="orbit-ring ring-a" />
              <div className="orbit-ring ring-b" />
              <div className="orbit-core">
                <span>API</span>
                <strong>one endpoint</strong>
              </div>
              <div className="orbit-chip chip-a"><span className="dot ok" />Claude</div>
              <div className="orbit-chip chip-b"><span className="dot warn" />OpenAI</div>
              <div className="orbit-chip chip-c"><span className="dot live" />Agents</div>
            </div>
            <div className="orbit-side">
              <div className="orbit-panel mono">
                <span className="dim">model</span>
                <strong>gpt-5-mini</strong>
                <em>ready</em>
              </div>
              <div className="orbit-panel mono">
                <span className="dim">tokens</span>
                <strong>18.4K</strong>
                <em>tracked</em>
              </div>
              <div className="orbit-panel mono">
                <span className="dim">latency</span>
                <strong>842ms</strong>
                <em>p50</em>
              </div>
            </div>
          </div>
          <div className="landing-code mono orbit-trace">
            <div><span className="dim">POST</span> /v1/chat/completions</div>
            <div><span className="dim">200</span> response streamed in 842ms</div>
            <div><span className="dim">usage</span> input 2.1K · output 16.3K</div>
          </div>
        </div>
      </section>

      <section id="routing" className="landing-band">
        <div className="band-copy">
          <span className="landing-kicker mono">one integration</span>
          <h2>Write less glue code, ship more product.</h2>
        </div>
        <div className="landing-rail">
          <div className="rail-row"><span className="mono">unified entry</span><strong>One Base URL for multiple model providers</strong></div>
          <div className="rail-row"><span className="mono">compatible</span><strong>Drop-in OpenAI-compatible API</strong></div>
          <div className="rail-row"><span className="mono">reliable</span><strong>Model access as team infrastructure</strong></div>
        </div>
      </section>

      <section id="control" className="landing-panels">
        <div className="landing-panel tall">
          <span className="landing-kicker mono">teams</span>
          <h3>Secure access for everyone.</h3>
          <p>Issue independent credentials for team members with transparent call logs and usage. Use the same gateway across dev, test, and production.</p>
        </div>
        <div className="landing-panel">
          <span className="landing-kicker mono">usage</span>
          <h3>Know where your tokens go.</h3>
          <p>Track requests, tokens, latency, and cost trends. Pinpoint consumption sources without guesswork.</p>
        </div>
        <div className="landing-panel">
          <span className="landing-kicker mono">ship</span>
          <h3>From prototype to production.</h3>
          <p>Chat, code assistants, data analysis, and Agent workflows — all start from the same interface.</p>
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <span className="landing-kicker mono">start building</span>
          <h2>Integrate AI into your product.</h2>
        </div>
        <Link className="btn primary" href={primaryHref}>{primaryLabel}</Link>
      </section>
    </div>
  );
}
