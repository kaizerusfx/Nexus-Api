"use client";

import { useState } from "react";
import { RedeemGiftCard } from "@/components/gift-cards/redeem-gift-card";

export function RedeemGiftCardModal() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="btn" type="button" onClick={() => setOpen(true)}>
        核销礼品卡 <span className="mono kbd">G</span>
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal gift-card-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Redeem Gift Card</h2>
              <button className="modal-close" type="button" onClick={() => setOpen(false)} aria-label="Close">×</button>
            </div>
            <div className="modal-body">
              <p className="dim">Enter the gift card code provided by your admin. Upon successful redemption, the amount will be added to your account balance.</p>
              <RedeemGiftCard embedded />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
