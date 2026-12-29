import Link from "next/link";
import { plain } from "@/components/admin/styles";
import { Scan } from "@/components/office/scan";
import { limit, requireUser } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { scanDoor, scanHome } from "@/lib/office/door";

export const metadata = { title: "Check in" };

/** Opened by the phone's camera, from the code at the door or the one on the person's own computer */
export default async function ScanPage({ searchParams }: { searchParams: Promise<{ d?: string; h?: string }> }) {
  const user = await requireUser();
  const { d, h } = await searchParams;
  let ready: Awaited<ReturnType<typeof scanDoor>> | null = null;
  let problem = "Scan the code on the screen at the door.";
  try {
    limit(`scan:${user.id}`, 60, 15);
    if (h) ready = await scanHome(user, h);
    else if (d) ready = await scanDoor(user, d);
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    problem = error.message;
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-[400px] flex-col justify-center p-6">
      {ready ? <Scan ticket={ready.ticket} options={ready.options} step={ready.step} name={user.name} /> : <div className="text-center"><h1 className="text-[24px] font-semibold">Not checked in</h1><p className="mb-7 mt-2 text-soft">{problem}</p><div className="flex justify-center gap-2.5"><Link href="/office/phone" className={plain}>My phone</Link><Link href="/office" className={plain}>Open the office</Link></div></div>}
    </main>
  );
}
