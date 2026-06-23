import { PricingTable } from "@/components/pricing/pricing-table";
import { requireAdmin } from "@/lib/auth";

export default async function PricingPage() {
  await requireAdmin();
  return (
    <section>
      <div className="section-title">
        <h1>Model Pricing</h1>
        <p>Configure input/output token prices per channel and model. Unassigned prices serve as provider defaults.</p>
      </div>
      <PricingTable />
    </section>
  );
}
