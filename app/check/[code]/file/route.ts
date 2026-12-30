import { limit, visitor } from "@/lib/admin/auth";
import { shownFile } from "@/lib/office/custom-codes";
import { sendMade } from "@/lib/office/send-made";

/** The original behind a QR code, when a super admin chose to show it */
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  try { limit(`check-file:${await visitor()}`, 30, 15); } catch { return new Response("Too many tries. Wait a little.", { status: 429 }); }
  return sendMade(await shownFile((await params).code), true);
}
