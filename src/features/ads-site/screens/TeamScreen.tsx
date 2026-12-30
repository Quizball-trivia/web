"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText } from "../api/adsApi";
import type { Member, Role } from "../api/adsTypes";
import { useToast } from "../context";
import { useMembers } from "../hooks";
import { ROLE_HELP, ROLE_LABEL, can } from "../lib/copy";
import { useAdsSession } from "../session";
import { ErrorNote, Loading, Modal, Pill } from "../components/ui";

const INVITABLE: Role[] = ["manager", "creative", "billing", "viewer"];
const ALL_ROLES: Role[] = ["owner", "manager", "creative", "billing", "viewer"];

export function TeamScreen() {
  const session = useAdsSession();
  const aid = session.account?.advertiser.id ?? null;
  const role = session.account?.role ?? "viewer";
  const members = useMembers(aid);
  const queryClient = useQueryClient();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("manager");
  const [removing, setRemoving] = useState<Member | null>(null);
  const owner = can.team(role);
  // The API takes invitations for a checked company only.
  const waitingForCheck = session.account?.advertiser.status === "pending";

  const invite = useMutation({
    mutationFn: () => adsApi.inviteMember(aid as string, email.trim().toLowerCase(), inviteRole),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["ads", "members"] });
      toast(`Invitation sent to ${email.trim()}.`);
      setEmail("");
    },
  });
  const remove = useMutation({
    mutationFn: (member: Member) => adsApi.removeMember(aid as string, member.userId),
    onSuccess: async () => {
      setRemoving(null);
      await queryClient.invalidateQueries({ queryKey: ["ads", "members"] });
      toast("Removed from the account.");
    },
  });

  return (
    <>
      <header><div><h2>Team</h2><p>Give colleagues or your agency their own sign-in, with access limited to their role.</p></div></header>

      {members.isPending ? <Loading label="Loading the team…" />
        : members.isError ? <ErrorNote onRetry={() => void members.refetch()}>The team could not be loaded.</ErrorNote>
        : (
          <div className="card flush"><div className="tblwrap"><table className="fit">
            <thead><tr><th>Person</th><th>Role</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {members.data.map((member, index) => {
                const self = !!member.userId && member.userId === session.user?.id;
                return (
                  <tr key={member.userId || `${member.email}-${index}`}>
                    <td><b>{member.name || member.email || "Team member"}</b>{self ? <>&ensp;<Pill plain>You</Pill></> : null}{member.name && member.email ? <div className="small muted">{member.email}</div> : null}</td>
                    <td>{ROLE_LABEL[member.role]} {member.pending ? <Pill tone="warn" plain>Invited</Pill> : null}</td>
                    <td className="r">
                      {owner && !self && member.userId && member.role !== "owner"
                        ? <button type="button" className="btn sm ghost danger" onClick={() => setRemoving(member)}>Remove</button> : null}
                    </td>
                  </tr>
                );
              })}
              {members.data.length ? null : <tr><td colSpan={3} className="muted">Nobody yet.</td></tr>}
            </tbody>
          </table></div></div>
        )}

      {owner ? (
        <form className="card stack" onSubmit={(event) => { event.preventDefault(); if (aid && !waitingForCheck && !invite.isPending) invite.mutate(); }}>
          <h3>Invite a team member</h3>
          {waitingForCheck ? <div className="note warn">You can invite colleagues once we have verified your business, usually the same working day.</div> : null}
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="f grow">Email<input className="in" type="email" required maxLength={200} placeholder="colleague@company.com" disabled={waitingForCheck} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label className="f grow">Role
              <select className="in" disabled={waitingForCheck} value={inviteRole} onChange={(event) => setInviteRole(event.target.value as Role)}>
                {INVITABLE.map((item) => <option key={item} value={item}>{ROLE_LABEL[item]}</option>)}
              </select>
            </label>
          </div>
          <p className="small muted">{ROLE_HELP[inviteRole]} The invitation is sent by email and works for that address only.</p>
          {invite.error ? <div className="note bad" role="alert">{errorText(invite.error, "The invitation could not be sent. Try again.")}</div> : null}
          <div><button className="btn primary" disabled={waitingForCheck || invite.isPending}>{invite.isPending ? "Sending…" : "Send invitation"}</button></div>
        </form>
      ) : <div className="note">Only the account owner can invite or remove people.</div>}

      <div className="card flush">
        <div className="cardhead"><h3>Roles</h3></div>
        <div className="tblwrap"><table className="fit"><tbody>
          {ALL_ROLES.map((item) => <tr key={item}><td className="nw"><b>{ROLE_LABEL[item]}</b></td><td>{ROLE_HELP[item]}</td></tr>)}
        </tbody></table></div>
      </div>

      {removing ? (
        <Modal title="Remove this person?" onClose={() => setRemoving(null)}>
          <p>{removing.name || removing.email || "This person"} loses access to this ad account immediately. You can invite them again later.</p>
          {remove.error ? <div className="note bad" role="alert">{errorText(remove.error, "The person could not be removed. Try again.")}</div> : null}
          <div className="row">
            <button type="button" className="btn primary" disabled={remove.isPending} onClick={() => remove.mutate(removing)}>{remove.isPending ? "Removing…" : "Remove"}</button>
            <button type="button" className="btn ghost" onClick={() => setRemoving(null)}>Keep</button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
