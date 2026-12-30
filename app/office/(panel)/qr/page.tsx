import QrCodes from "@/components/office/qr-codes";
import { requireAdmin } from "@/lib/admin/auth";
import { listCodes } from "@/lib/office/custom-codes";
import { today } from "@/lib/office/references";

export const metadata = { title: "QR codes" };

export default async function Page() {
  await requireAdmin();
  return <QrCodes list={listCodes()} today={today()} test={process.env.NEXT_PUBLIC_SITE_ENV === "test"} />;
}
