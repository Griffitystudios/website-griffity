import Account from "@/components/admin/account";
import { requireUser } from "@/lib/admin/auth";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const { name, email, role } = await requireUser();
  return <Account name={name} email={email} role={role} />;
}
