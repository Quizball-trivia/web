"use client";

import { AvatarPreview } from "@/components/AvatarPreview";
import { JERSEY_PARTS } from "@/lib/avatars/parts";
import { AvatarKitProvider } from "@/lib/avatars/kitContext";

const SKINS = ["skin_male_white", "skin_male_white_alt", "skin_male_dark", "skin_male_dark_alt"];

/** Every jersey on the full-body avatar, with its team shorts and socks. */
export function ShirtsPreview() {
  return (
    <AvatarKitProvider value>
      <main className="min-h-screen bg-background p-6 text-white">
        <h1 className="mb-4 text-2xl font-semibold">Jerseys + matching shorts</h1>
        <section data-hero className="mb-6 flex flex-wrap justify-center gap-6 rounded-2xl bg-store-card p-6">
          {["jersey_wl_retro_away", "jersey_barcelona", "jersey_celtic", "jersey_germany_retro"].map((id, i) => (
            <AvatarPreview key={id} customization={{ skin: SKINS[i], jersey: id, hair: "hair_boy_basic", boots: ["boots_copper_hat_trick_22", "boots_teal_pride_18", "boots_golden_night_22", "boots_kite_flyer_25"][i] } as never} width={280} fullBody />
          ))}
        </section>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-4">
          {JERSEY_PARTS.map((p, i) => (
            <figure key={p.id} data-shirt={p.id} className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-store-card p-3">
              <AvatarPreview customization={{ skin: SKINS[i % 4], jersey: p.id, hair: "hair_boy_basic" } as never} width={150} fullBody />
              <figcaption className="text-xs text-white/70">{p.name}</figcaption>
            </figure>
          ))}
        </div>
      </main>
    </AvatarKitProvider>
  );
}
