import Link from "next/link";
import { LandingNav } from "@/components/landing-nav";
import { ModelSquareList } from "@/components/models/model-square-list";
import { publicModelsAsync } from "@/lib/model-catalog";
import { getSettingsAsync } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ModelSquarePage() {
  const [models, settings] = await Promise.all([publicModelsAsync(), getSettingsAsync()]);
  const claude = models.filter(model => model.provider === "claude");
  const openai = models.filter(model => model.provider === "openai");

  return (
    <div className="landing-page model-square-page">
      <LandingNav />

      <main className="model-square-shell">
        <section className="model-square-hero">
          <span className="landing-kicker mono">model square</span>
          <h1>{settings.siteName} Model Square</h1>
          <p>Browse all publicly available models. The catalog is managed from the admin panel — only enabled and visible models are shown here.</p>
          <div className="model-square-stats mono" aria-label="Model Stats">
            <span>{models.length} models</span>
            <span>{claude.length} claude</span>
            <span>{openai.length} openai</span>
          </div>
        </section>

        {models.length === 0 ? (
          <section className="model-square-empty">
            <span className="landing-kicker mono">empty catalog</span>
            <h2>No models available yet.</h2>
            <p>Admins can enable models and toggle visibility in the Models page. They will appear here automatically.</p>
            <Link className="btn" href="/docs">View API Docs</Link>
          </section>
        ) : (
          <div className="model-square-sections">
            <ModelGroup title="Claude" caption="Anthropic-compatible models" models={claude} />
            <ModelGroup title="OpenAI" caption="OpenAI-compatible models" models={openai} />
          </div>
        )}
      </main>
    </div>
  );
}

function ModelGroup({ title, caption, models }: { title: string; caption: string; models: Awaited<ReturnType<typeof publicModelsAsync>> }) {
  if (models.length === 0) return null;
  return (
    <section className="model-square-group">
      <div className="model-square-group-head">
        <div>
          <span className="landing-kicker mono">{caption}</span>
          <h2>{title}</h2>
        </div>
        <span className="mono model-square-count">{models.length}</span>
      </div>
      <ModelSquareList models={models} />
    </section>
  );
}
