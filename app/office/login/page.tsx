import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/sign-in";
import { currentUser } from "@/lib/admin/auth";
import { one } from "@/lib/cms/db";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/office");
  const empty = !one("SELECT id FROM users WHERE password IS NOT NULL");
  return <SignInForm empty={empty} />;
}
