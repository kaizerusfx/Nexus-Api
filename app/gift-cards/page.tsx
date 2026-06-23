import { AdminGiftCards } from "@/components/gift-cards/admin-gift-cards";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function GiftCardsPage() {
  await requireAdmin();
  return (
    <section>
      <div className="section-title">
        <h1>Gift Cards</h1>
        <p>Generate one-time gift cards that users can redeem for account credit.</p>
      </div>
      <AdminGiftCards />
    </section>
  );
}
