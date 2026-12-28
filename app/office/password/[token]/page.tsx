import Link from "next/link";
import { Card, PasswordForm } from "@/components/admin/sign-in";
import { linkOwner } from "@/lib/admin/auth";

export const metadata = { title: "Choose a password", referrer: "no-referrer" as const };

export default async function PasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const owner = linkOwner(token);
  if (!owner) return <Card title="This link does not work any more"><p className="text-soft">It is older than 3 days or was already used. Ask an admin for a new one.</p><Link href="/office/login" className="mt-5 inline-block font-medium text-label hover:underline">Go to sign in</Link></Card>;
  return <PasswordForm token={token} name={owner.name} email={owner.email} />;
}
