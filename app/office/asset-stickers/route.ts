import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin/auth";
import { stickers, type StickerSize } from "@/lib/office/asset-words";
import { stickersFor } from "@/lib/office/assets";
import { sendMade } from "@/lib/office/send-made";
import { getSetting } from "@/lib/office/settings";
import { stickerPdf } from "@/lib/office/stickers";

/** ?ids=1,2 &size=large or small &paper=a4 or label &skip= places already used on the sheet */
export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  const q = new URL(request.url).searchParams, size: StickerSize = q.get("size") === "small" ? "small" : "large", sheet = q.get("paper") !== "label";
  const list = stickersFor(user, (q.get("ids") ?? "").split(",").slice(0, 1000).map(Number).filter(Number.isInteger));
  if (!list.length) return new Response("Nothing to print.", { status: 404 });
  const most = stickers[size].across * stickers[size].down - 1, skip = Math.min(most, Math.max(0, Math.trunc(Number(q.get("skip")) || 0)));
  const data = await stickerPdf(list, { size, sheet, skip, phone: getSetting("paper").phones.split(",")[0].trim() });
  return sendMade({ data, type: "application/pdf", name: list.length === 1 ? `Sticker ${list[0].number}.pdf` : `Stickers ${list[0].number} to ${list.at(-1)!.number}.pdf` }, true);
}
