"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText } from "../api/adsApi";
import type { CreativeDraft, CreativeStatus } from "../api/adsTypes";
import { A, useAdsMemory, useToast } from "../context";
import { useCampaigns, useCatalogue, useCreatives } from "../hooks";
import { can, placementCopy, type Tone } from "../lib/copy";
import { BOARD_NAME_MAX } from "../lib/wallet";
import { useAdsSession } from "../session";
import { ImagePicker, Swatches, withColor } from "../components/BrandFields";
import { BoardPanels, StageBox } from "../components/Stage";
import { Empty, ErrorNote, Loading, Modal, Pill } from "../components/ui";

const STATUS: Record<CreativeStatus, { label: string; tone: Tone }> = {
  draft: { label: "Not submitted", tone: "mute" },
  review: { label: "In review", tone: "warn" },
  approved: { label: "Approved", tone: "good" },
  rejected: { label: "Changes needed", tone: "bad" },
};

function UploadDialog({ aid, onClose }: { aid: string; onClose: () => void }) {
  const { brand } = useAdsMemory();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState("");
  const [creative, setCreative] = useState<CreativeDraft>({ ...brand });

  const save = useMutation({
    mutationFn: () => adsApi.createCreative(aid, {
      name: name.trim() || creative.text.trim() || "Creative",
      spec: { text: creative.text.trim(), line: creative.line.trim(), bg: creative.bg, fg: creative.fg },
      ...(creative.imageUrl?.startsWith("data:") ? { imageDataUrl: creative.imageUrl } : {}),
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["ads", "creatives"] });
      toast("Saved to your library. It is reviewed when a campaign uses it.");
      onClose();
    },
  });
  const ready = !!(creative.text.trim() || creative.imageUrl);

  return (
    <Modal title="New creative" wide onClose={onClose} as="form" onSubmit={() => { if (ready && !save.isPending) save.mutate(); }}>
      <div className="grid g2 top">
        <div className="stack">
          <label className="f">Name in your library<input className="in" maxLength={80} placeholder={creative.text || "Winter offer"} value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label className="f">Brand name on the board<input className="in" maxLength={BOARD_NAME_MAX} value={creative.text} onChange={(event) => setCreative({ ...creative, text: event.target.value })} /></label>
          <label className="f">Second panel, alternating (optional)<input className="in" maxLength={26} value={creative.line} onChange={(event) => setCreative({ ...creative, line: event.target.value })} /></label>
          <div><span className="flabel">Board colour</span><div style={{ marginTop: 6 }}><Swatches light value={creative.bg} onPick={(bg) => setCreative(withColor(creative, bg))} /></div></div>
          <ImagePicker creative={creative} onChange={setCreative} addLabel="Upload a finished board or logo" changeLabel="Change the image" />
          <p className="small muted">Recommended size 1392 × 240 px, PNG, JPG or WebP, up to 2 MB. No club crests, player photos or league marks unless you hold the licence.</p>
        </div>
        <StageBox compact placements={["boards"]} creative={creative} />
      </div>
      {save.error ? <div className="note bad" role="alert">{errorText(save.error, "The creative could not be saved. Try again; a picture over 2 MB is too large.")}</div> : null}
      <div className="row">
        <button className="btn primary" disabled={!ready || save.isPending}>{save.isPending ? "Saving…" : "Save creative"}</button>
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}

export function CreativesScreen() {
  const session = useAdsSession();
  const aid = session.account?.advertiser.id ?? null;
  const role = session.account?.role ?? "viewer";
  const creatives = useCreatives(aid);
  const campaigns = useCampaigns(aid);
  const catalogue = useCatalogue();
  const [uploading, setUploading] = useState(false);
  // Only what is on sale right now, as the catalogue lists it.
  const ids = catalogue.data?.placements.map((placement) => placement.id) ?? [];

  return (
    <>
      <header>
        <div><h2>Creatives</h2><p>Your library of board creatives. Each is reviewed within one working day of the campaign that first uses it.</p></div>
        <div className="row">
          {can.creatives(role) && aid ? <button type="button" className="btn" onClick={() => setUploading(true)}>New creative</button> : null}
          {can.campaigns(role) ? <A className="btn primary" to="/app/campaigns/new">New campaign</A> : null}
        </div>
      </header>
      {creatives.isPending ? <Loading label="Loading your creatives…" />
        : creatives.isError ? <ErrorNote onRetry={() => void creatives.refetch()}>Your creatives could not be loaded.</ErrorNote>
        : creatives.data.length ? (
          <div className="grid g3">
            {creatives.data.map((creative) => {
              const used = (campaigns.data ?? []).filter((campaign) => campaign.creativeId === creative.id).map((campaign) => campaign.name);
              const status = STATUS[creative.status];
              return (
                <div className="card creative" key={creative.id}>
                  <div className="face"><BoardPanels creative={{ ...creative.spec, imageUrl: creative.imageUrl }} label={`${creative.name} on the stadium boards`} /></div>
                  <div className="body">
                    <div className="row between"><h4>{creative.name}</h4><Pill tone={status.tone}>{status.label}</Pill></div>
                    {creative.reviewNote ? <p className="small" style={{ color: "var(--bad)" }}>{creative.reviewNote}</p> : null}
                    <p className="small muted">{used.length ? `Used in ${used.join(", ")}` : "Not used in a campaign yet"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : <Empty title="No creatives yet">Create one inside a campaign, or add one here: enter your brand name or upload an image and preview it in the stadium.</Empty>}
      <div className="card flush">
        <div className="cardhead"><h3>Creative specifications</h3></div>
        {ids.length ? (
          <div className="tblwrap"><table className="fit">
            <thead><tr><th scope="col">Placement</th><th scope="col">Specification</th></tr></thead>
            <tbody>{ids.map((id) => { const copy = placementCopy(id); return copy.spec ? <tr key={id}><td className="nw"><b>{copy.name}</b></td><td>{copy.spec}</td></tr> : null; })}</tbody>
          </table></div>
        ) : <p className="muted cardfoot">{catalogue.isPending ? "Loading the placements…" : "The placements are unavailable right now."}</p>}
      </div>
      {uploading && aid ? <UploadDialog aid={aid} onClose={() => setUploading(false)} /> : null}
    </>
  );
}
