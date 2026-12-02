"use client";

import { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { SHOWCASE_MAX, useCollection, useSaveProfileSettings, type CollectionEntry, type CollectionResponse } from "./api";
import { ItemSheet } from "./ItemSheet";
import { ItemTile } from "./ItemTile";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

/**
 * The Showcase: up to 5 items the player shows first (their picks, else their rarest). Own profile: "Edit" opens the
 * picker; with nothing to show, a "Pick" button. Hidden when the player's Collection isn't visible to the viewer.
 */
export function ShowcaseRow({ data, ownerId, owner, isSelf }: {
  data: CollectionResponse | undefined;
  ownerId: string;
  owner: AvatarCustomization | null;
  isSelf: boolean;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState<CollectionEntry | null>(null);
  const [editing, setEditing] = useState(false);
  if (!data?.visible) return null;
  const items = data.showcase;
  if (items.length === 0 && !(isSelf && (data.summary?.items ?? 0) + (data.summary?.badges ?? 0) > 0)) return null;
  return (
    <section className="mt-5" data-profile-showcase aria-label={t("profileCollection.showcase.title")}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-[13px] uppercase text-white/85 md:text-[14px]" style={H}>{t("profileCollection.showcase.title")}</h2>
        {isSelf && items.length > 0 && (
          <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 font-poppins text-[12px] font-bold uppercase text-brand-yellow hover:underline" data-showcase-edit>
            <Pencil className="size-3" aria-hidden />
            {t("profileCollection.showcase.edit")}
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <button type="button" onClick={() => setEditing(true)} data-showcase-pick
          className="flex h-16 w-full items-center justify-center rounded-[14px] border border-dashed border-white/20 font-poppins text-[12px] font-bold uppercase tracking-wide text-white/65 hover:bg-white/[0.04]">
          {t("profileCollection.showcase.emptySelf")}
        </button>
      ) : (
        <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-[repeat(5,minmax(0,168px))] md:overflow-visible md:px-0">
          {items.map((e) => (
            <ItemTile key={e.key} entry={e} owner={owner} onOpen={setOpen} className="w-[112px] shrink-0 snap-start md:w-auto" />
          ))}
        </div>
      )}
      <ItemSheet entry={open} owner={owner} isSelf={isSelf} onClose={() => setOpen(null)} />
      {isSelf && editing && <ShowcaseEditor onClose={() => setEditing(false)} ownerId={ownerId} owner={owner} start={items.map((e) => e.key)} />}
    </section>
  );
}

/** Mounted while open: starts from what the showcase shows now (the server drops picks no longer owned). */
function ShowcaseEditor({ onClose, ownerId, owner, start }: {
  onClose: () => void;
  ownerId: string;
  owner: AvatarCustomization | null;
  start: string[];
}) {
  const { t, locale } = useLocale();
  const query = useCollection(ownerId, "all", null, true);
  const save = useSaveProfileSettings();
  const [keys, setKeys] = useState<string[]>(start);
  const items = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  const toggle = (e: CollectionEntry) => setKeys((k) => (k.includes(e.key) ? k.filter((x) => x !== e.key) : k.length >= SHOWCASE_MAX ? k : [...k, e.key]));
  const submit = async (showcase: string[] | null) => {
    try {
      await save.mutateAsync({ showcase });
      toast.success(t("profileCollection.showcase.saved"));
      onClose();
    } catch {
      toast.error(t("profileCollection.showcase.failed"));
    }
  };
  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="flex max-h-[min(90dvh,760px)] flex-col gap-0 overflow-hidden border-white/10 bg-surface-play-card p-0 text-white sm:max-w-[640px]" data-showcase-editor>
        <div className="border-b border-white/10 px-5 pb-3 pt-5 pr-12">
          <DialogTitle className="text-[18px] uppercase" style={H}>{t("profileCollection.showcase.pickTitle")}</DialogTitle>
          <DialogDescription className="mt-1.5 font-poppins text-[13px] text-white/60">{t("profileCollection.showcase.pickHint", { n: SHOWCASE_MAX })}</DialogDescription>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {query.isLoading ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-[14px] bg-white/[0.04]" />)}</div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((e) => <ItemTile key={e.key} entry={e} owner={owner} onOpen={toggle} selected={keys.includes(e.key)} />)}
            </div>
          )}
          {query.hasNextPage && (
            <div className="mt-3 flex justify-center">
              <button type="button" onClick={() => void query.fetchNextPage()} className="h-9 rounded-full bg-white/[0.08] px-5 font-poppins text-[12px] font-bold uppercase text-white">{t("profileCollection.collection.showMore")}</button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-white/10 px-4 py-3">
          <span className="mr-auto font-poppins text-[12px] font-semibold tabular-nums text-white/55" data-showcase-picked>
            {t("profileCollection.showcase.picked", { n: keys.length.toLocaleString(locale), max: SHOWCASE_MAX })}
          </span>
          <button type="button" disabled={save.isPending} onClick={() => void submit(null)}
            className="h-10 rounded-full px-4 font-poppins text-[12px] font-bold uppercase text-white/70 hover:text-white disabled:opacity-50">
            {t("profileCollection.showcase.useRarest")}
          </button>
          <button type="button" disabled={save.isPending || keys.length === 0} onClick={() => void submit(keys)} data-showcase-save
            className={cn("h-10 rounded-full bg-brand-yellow px-5 font-poppins text-[12px] font-bold uppercase text-surface-page disabled:opacity-50")}>
            {t("profileCollection.showcase.save")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
