import { redirect } from "next/navigation";
import { PortalLogin } from "@/components/portal/login";
import { portalAccount } from "@/lib/portal/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await portalAccount()) redirect("/portal");
  return <PortalLogin />;
}
