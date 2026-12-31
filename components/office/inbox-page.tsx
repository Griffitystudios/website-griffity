import { notFound } from "next/navigation";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { ownCopy } from "@/lib/office/emails";
import { getInbox, inboxCounts, listInbox } from "@/lib/office/inbox";
import { states, type InboxKind } from "@/lib/office/inbox-words";
import { InboxList, InboxView } from "./inbox";

const section = (kind: InboxKind) => (kind === "message" ? "messages" : "applications");

export async function InboxListPage({ kind, search }: { kind: InboxKind; search: Promise<{ state?: string; q?: string; page?: string }> }) {
  await requireUser(section(kind));
  const s = await search;
  const state = (states[kind] as readonly string[]).find((x) => x === s.state) ?? "";
  const q = String(s.q ?? "").slice(0, 100), page = Math.min(1000, Math.max(1, Math.floor(Number(s.page)) || 1));
  return <InboxList kind={kind} state={state} search={q} page={page} counts={inboxCounts(kind)} {...listInbox(kind, state, q, page)} />;
}
export async function InboxItemPage({ kind, params }: { kind: InboxKind; params: Promise<{ id: string }> }) {
  const user = await requireUser(section(kind));
  const item = getInbox(user, kind, Number((await params).id));
  if (!item) notFound();
  return <InboxView key={item.id} item={item} level={levelOf(user, section(kind))} canEmail={levelOf(user, "email") > 0 && Boolean(ownCopy(user))} canClient={kind === "message" && levelOf(user, "messages") >= 2 && levelOf(user, "work") >= 1} />;
}
