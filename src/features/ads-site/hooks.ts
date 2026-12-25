"use client";

import { useQuery } from "@tanstack/react-query";
import { adsApi } from "./api/adsApi";
import type { Catalogue } from "./api/adsTypes";

/** The public catalogue: traffic, markets, placements and prices. `initial` is what the server already fetched. */
export function useCatalogue(initial?: Catalogue | null) {
  return useQuery({
    queryKey: ["ads", "catalogue"],
    queryFn: ({ signal }) => adsApi.catalogue(signal),
    staleTime: 5 * 60_000,
    ...(initial ? { initialData: initial } : {}),
  });
}

export const useCampaigns = (aid: string | null | undefined) =>
  useQuery({ queryKey: ["ads", "campaigns", aid], enabled: !!aid, queryFn: () => adsApi.campaigns(aid as string) });

export const useCreatives = (aid: string | null | undefined) =>
  useQuery({ queryKey: ["ads", "creatives", aid], enabled: !!aid, queryFn: () => adsApi.creatives(aid as string) });

export const useBilling = (aid: string | null | undefined) =>
  useQuery({ queryKey: ["ads", "billing", aid], enabled: !!aid, queryFn: () => adsApi.billing(aid as string) });

export const useProposals = (aid: string | null | undefined) =>
  useQuery({ queryKey: ["ads", "proposals", aid], enabled: !!aid, queryFn: () => adsApi.proposals(aid as string) });

export const useLeads = (aid: string | null | undefined) =>
  useQuery({ queryKey: ["ads", "leads", aid], enabled: !!aid, queryFn: () => adsApi.leads(aid as string) });

export const useMembers = (aid: string | null | undefined) =>
  useQuery({ queryKey: ["ads", "members", aid], enabled: !!aid, queryFn: () => adsApi.members(aid as string) });

export const useCampaign = (cid: string | null | undefined) =>
  useQuery({ queryKey: ["ads", "campaign", cid], enabled: !!cid, queryFn: () => adsApi.campaign(cid as string) });

export const useReport = (cid: string | null | undefined, enabled: boolean) =>
  useQuery({ queryKey: ["ads", "report", cid], enabled: !!cid && enabled, queryFn: () => adsApi.report(cid as string) });
