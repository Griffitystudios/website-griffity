"use server";

import { redirect } from "next/navigation";
import { limit } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { answerDoc } from "@/lib/office/docs";
import { clientAnswer, clientComment } from "@/lib/office/projects";
import { portalAccount, portalSignIn as signIn, portalSignOut as signOut } from "@/lib/portal/auth";

type Result = { ok: true; value: true } | { ok: false; error: string };

async function safely(work: () => Promise<void>): Promise<Result> {
  try {
    await work();
    return { ok: true, value: true };
  } catch (error) {
    if (error instanceof Problem) return { ok: false, error: error.message };
    console.error("Client portal:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
async function client() {
  const me = await portalAccount();
  if (!me) throw new Problem("You are signed out. Reload the page and sign in again.");
  limit(`portal-write:${me.account}`, 60, 60);
  return me;
}

export async function portalSignIn(email: string, password: string) {
  return safely(() => signIn(String(email ?? ""), String(password ?? "")));
}
export async function portalComment(project: number, text: string) {
  return safely(async () => clientComment(await client(), Number(project), String(text ?? "")));
}
export async function portalAnswer(milestone: number, yes: boolean, text: string) {
  return safely(async () => clientAnswer(await client(), Number(milestone), yes === true, String(text ?? "")));
}

export async function portalMinutes(id: number, yes: boolean, text: string) {
  return safely(async () => answerDoc(await client(), Number(id), yes === true, String(text ?? "")));
}

export async function portalSignOut() {
  await signOut();
  redirect("/portal/login");
}
