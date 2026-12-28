"use server";

import { redirect } from "next/navigation";
import { Problem } from "@/lib/cms/clean";
import { portalSignIn as signIn, portalSignOut as signOut } from "@/lib/portal/auth";

type Result = { ok: true; value: true } | { ok: false; error: string };

export async function portalSignIn(email: string, password: string): Promise<Result> {
  try {
    await signIn(String(email ?? ""), String(password ?? ""));
    return { ok: true, value: true };
  } catch (error) {
    if (error instanceof Problem) return { ok: false, error: error.message };
    throw error;
  }
}

export async function portalSignOut() {
  await signOut();
  redirect("/portal/login");
}
