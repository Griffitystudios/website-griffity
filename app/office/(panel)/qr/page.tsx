import QrCodes from "@/components/office/qr-codes";
import { requireAdmin } from "@/lib/admin/auth";
import { listCodes, numberChoices } from "@/lib/office/custom-codes";
import { today } from "@/lib/office/references";

export const metadata = { title: "QR codes" };

export default async function Page() {
  const user = await requireAdmin();
  return <QrCodes list={listCodes()} choices={numberChoices(user)} today={today()} test={process.env.NEXT_PUBLIC_SITE_ENV === "test"} />;
}
