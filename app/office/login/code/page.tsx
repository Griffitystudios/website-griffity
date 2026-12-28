import { redirect } from "next/navigation";
import { CodeForm } from "@/components/admin/sign-in";
import { waitingUser } from "@/lib/admin/auth";

export const metadata = { title: "Phone code" };

export default async function CodePage() {
  if (!(await waitingUser())) redirect("/office/login");
  return <CodeForm />;
}
