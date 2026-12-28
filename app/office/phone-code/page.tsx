import { redirect } from "next/navigation";
import { Card } from "@/components/admin/sign-in";
import PhoneCode from "@/components/office/phone-code";
import { currentUser } from "@/lib/admin/auth";

export const metadata = { title: "Set up your phone code" };

/** Shown instead of the office while the phone code is needed for everyone and this person has none. */
export default async function PhoneCodePage() {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.codeOn) redirect("/office");
  return <Card title="Set up your phone code"><PhoneCode on={false} spare={0} needed onDone="/office" /></Card>;
}
