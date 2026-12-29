import { PhoneCard } from "@/components/office/scan";
import { requireUser } from "@/lib/admin/auth";
import { myPhone } from "@/lib/office/door";

export const metadata = { title: "My phone" };

export default async function PhonePage() {
  return <PhoneCard phone={await myPhone(await requireUser("team"))} />;
}
