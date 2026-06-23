import { PageHead } from "@/components/page-head";
import { RankingsTabs } from "@/components/rankings/rankings-tabs";
import { getDashboardStatsAsync } from "@/lib/stats";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RankingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = sp.tab === "users" || sp.tab === "models" ? sp.tab : "keys";
  const stats = await getDashboardStatsAsync("24h");

  return (
    <div className="container data-container">
      <PageHead
        title="Rankings"
        sub={
          <>
            <span>Last 24 hours</span>
            <span className="sep">/</span>
            <span>Keys, Users & Model Usage</span>
          </>
        }
      />

      <RankingsTabs tab={tab} topKeys={stats.topKeys} topUsers={stats.topUsers} modelStats={stats.modelStats} />
    </div>
  );
}
