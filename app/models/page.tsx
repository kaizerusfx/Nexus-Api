import { PageHead } from "@/components/page-head";
import { ModelsTable } from "@/components/models/models-table";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ModelsPage() {
  await requireAdmin();
  return (
    <div className="container data-container">
      <PageHead
        title="Models"
        sub={
          <>
            <span>Name</span>
            <span className="sep">/</span>
            <span>Display & Enable</span>
            <span className="sep">/</span>
            <span>Mapping model config</span>
          </>
        }
      />
      <ModelsTable />
    </div>
  );
}
