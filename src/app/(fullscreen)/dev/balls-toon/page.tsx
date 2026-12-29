"use client";

/**
 * Dev harness (owner sample, 12-01): the store's realistic 3D ball next to the same design in the house toon style,
 * spinning, at store-card and confirm-modal size; and the tap preview (your avatar with a foot on the ball). Tap a
 * toon card for the real confirm modal. `?still=1` stops the spin (screenshots); `?all=1` every ball, toon, at card size;
 * `?render=<id>` one toon ball alone at 384 device px, readable, for ballImage's pictures; `?sheet=1` the Quiz Match shop sheet
 * open at its balls (the shared spinning canvas: fps checks). Guarded by NODE_ENV.
 */

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

import { BallCanvas, type BallLook } from "@/features/balls/BallCanvas";
import { BallStance } from "@/features/balls/BallStance";
import { BALL_ITEMS, RARITY_PRICE } from "@/features/play-redesign/cosmetics/locker";
import { H, StoreCard } from "@/features/play-redesign/cosmetics/CosmeticControls";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { QuizMatchShopSheet } from "@/features/play-redesign/cosmetics/GameShops";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { BALL_STYLES, ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";

const SAMPLES: BallStyle[] = ["quizball", "triads78"];
const LOOK_NAME: Record<BallLook, string> = { real: "Now (realistic)", toon: "Toon sample" };

export default function DevBallsToonPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}

const itemOf = (id: BallStyle) => BALL_ITEMS.find((i) => i.id === id)!;

function Lab() {
  const params = useSearchParams();
  const still = params.get("still") === "1";
  const asked = params.get("render");
  const render = BALL_STYLES.find((b) => b.id === asked)?.id ?? null;
  const [open, setOpen] = useState<BallStyle | null>(null);
  if (render) {
    return (
      <div className="p-4" data-render={render}>
        <BallCanvas id={render} look="toon" spin={false} capture className="size-[192px]" />
      </div>
    );
  }
  if (params.get("all") === "1") return <AllBalls />;
  if (params.get("sheet") === "1") return <QuizMatchShopSheet focus="balls" onClose={() => {}} />;
  return (
    <div className="min-h-dvh bg-surface-page px-4 py-6 text-white sm:px-8" data-balls-toon>
      <h1 className="text-[22px] uppercase" style={H}>Balls · toon sample</h1>
      <div className="mt-6 flex flex-col gap-10">
        {SAMPLES.map((id) => (
          <section key={id} data-sample={id}>
            <h2 className="mb-3 text-[16px] uppercase text-white/70" style={H}>{itemOf(id).name}</h2>
            <div className="flex flex-wrap items-start gap-6">
              {(["real", "toon"] as const).map((look) => (
                <div key={look} className="flex flex-col items-center gap-3" data-look={look}>
                  <span className="text-[11px] uppercase text-white/55" style={H}>{LOOK_NAME[look]}</span>
                  <div className="w-[170px] sm:w-[200px]" data-size="card">
                    <StoreCard data={`toon-${id}-${look}`} title={itemOf(id).name} subtitle="Store card size" price={RARITY_PRICE[itemOf(id).rarity]}
                      onBuy={() => setOpen(id)}
                      art={
                        <button type="button" onClick={() => setOpen(id)} className="flex w-full justify-center" aria-label={itemOf(id).name}>
                          <BallCanvas id={id} look={look} spin={!still} className="aspect-square w-[58%] max-w-[118px]" />
                        </button>
                      } />
                  </div>
                  <div className="flex size-[236px] items-center justify-center rounded-[24px] border-[3px] border-store-accent bg-store-card" data-size="modal">
                    <BallCanvas id={id} look={look} spin={!still} className="size-[220px]" />
                  </div>
                </div>
              ))}
              <div className="flex flex-col items-center gap-3" data-look="stance">
                <span className="text-[11px] uppercase text-white/55" style={H}>Tap preview</span>
                <StanceModal id={id} onConfirm={() => setOpen(null)} />
              </div>
            </div>
          </section>
        ))}
      </div>
      <PurchaseConfirmModal open={!!open} onClose={() => setOpen(null)} onConfirm={() => setOpen(null)} name={open ? itemOf(open).name : ""}
        price={open ? RARITY_PRICE[itemOf(open).rarity].toLocaleString() : ""} priceInCoins
        preview={open ? <BallStance id={open} className="w-[210px]" /> : null} />
    </div>
  );
}

/** Every ball the store sells or awards, toon, at store-card size. */
function AllBalls() {
  return (
    <div className="min-h-dvh bg-surface-page px-4 py-6 text-white" data-balls-all>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
        {BALL_ITEMS.map((item) => (
          <StoreCard key={item.id} data={`all-${item.id}`} title={item.name} subtitle={item.rarity} price={RARITY_PRICE[item.rarity]} onBuy={() => {}}
            art={
              // eslint-disable-next-line @next/next/no-img-element -- the ball's static picture (what ballImage serves).
              <img src={ballImage(item.id)} alt="" className="aspect-square w-[58%] max-w-[118px]" />
            } />
        ))}
      </div>
    </div>
  );
}

/** The confirm modal's body, inline (for side-by-side screenshots). */
function StanceModal({ id, onConfirm }: { id: BallStyle; onConfirm: () => void }) {
  const item = itemOf(id);
  return (
    <div className="flex w-[300px] flex-col items-center rounded-[24px] border-[3px] border-store-accent bg-store-card p-6" data-stance-modal={id}>
      <BallStance id={id} className="w-[210px]" />
      <div className="mt-2 text-center text-[24px] uppercase" style={H}>{item.name}</div>
      <div className="mt-3 flex items-center gap-2">
        <span className="text-[28px] tabular-nums" style={H}>{RARITY_PRICE[item.rarity].toLocaleString()}</span>
        <CoinIcon size={28} />
      </div>
      <button type="button" onClick={onConfirm} className="mt-5 flex h-[48px] w-full items-center justify-center rounded-[16px] text-[14px] uppercase" style={{ ...H, backgroundColor: "var(--color-action)", color: "var(--color-play-ink)" }}>
        Confirm
      </button>
    </div>
  );
}
