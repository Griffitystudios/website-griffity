import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { cash } from "@/components/office/time";
import { limit, visitor } from "@/lib/admin/auth";
import { getSetting } from "@/lib/office/settings";
import { checkDoc } from "@/lib/office/docs";
import { checkCustom } from "@/lib/office/custom-codes";
import { checkPaper, type Checked } from "@/lib/office/sign";

export const metadata: Metadata = { title: "Check a paper | Griffity Studios", robots: { index: false, follow: false }, referrer: "no-referrer" };

const day = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What opens when someone scans the code on a paper */
export default async function CheckPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let paper: Checked | null = null, doc: ReturnType<typeof checkDoc> = null, file: ReturnType<typeof checkCustom> = null, wait = false;
  try { limit(`check:${await visitor()}`, 60, 15); paper = checkPaper(code); doc = paper ? null : checkDoc(code); file = paper || doc ? null : checkCustom(code); } catch { wait = true; }
  const { phones, email: office } = getSetting("paper"), email = doc || file ? office : getSetting("mail").invoices;
  const phone = phones.split(",")[0].trim();
  const good = file ? !file.cancelled : doc ? !doc.cancelled && !doc.newer : Boolean(paper && !paper.cancelled);
  const rows = file ? ([["Number", file.number], ["What", file.title], ["For", file.person], ["Date", day(file.day)], ["Note", file.note]].filter(([, v]) => v) as [string, string][]) : doc ? ([
    ["Number", doc.number], ["Date", day(doc.date)], ["Version", String(doc.version)],
    ...doc.signed.map((s) => ["Signed by", `${s.name}, ${day(s.day)}`]),
  ] as [string, string][]) : paper ? ([
    ["Number", paper.number],
    [paper.what === "receipt" ? "Received on" : "Date", day(paper.date)],
    !(paper.cancelled && paper.what === "receipt") && [paper.what === "receipt" ? "Amount received" : paper.what === "invoice" ? "Total of this invoice" : "Total", cash(paper.amount, paper.currency)],
    paper.account && !paper.cancelled && ["Pay to the account ending in", paper.account],
    paper.until && ["Valid until", day(paper.until)],
    paper.signed && ["Signed by", `${paper.signed.name}, ${day(paper.signed.day)}`],
  ].filter(Boolean) as [string, string][]) : [];
  return (
    <>
      <SiteHeader />
      <SiteFestival calm>
        <main className="wrap min-h-[78svh] pb-20 pt-[130px] md:pt-[170px]">
          {wait ? <h1 className="title">Too many tries. <span className="text-gold">Wait a little.</span></h1>
            : file ? <h1 className="title">This document {file.cancelled ? <>was <span className="text-gold">cancelled.</span></> : <>is <span className="text-gold">real.</span></>}</h1>
            : doc ? <h1 className="title">{doc.what === "minutes" ? "These minutes" : `This ${doc.what}`} {doc.cancelled ? <>{doc.what === "minutes" ? "were" : "was"} <span className="text-gold">cancelled.</span></> : doc.newer ? <>{doc.what === "minutes" ? "have" : "has"} <span className="text-gold">a newer version.</span></> : <>{doc.what === "minutes" ? "are" : "is"} <span className="text-gold">real.</span></>}</h1>
            : !paper ? <h1 className="title">We don&apos;t know <span className="text-gold">this paper.</span></h1>
            : <h1 className="title">This {paper.what} {paper.cancelled ? <>was <span className="text-gold">cancelled.</span></> : <>is <span className="text-gold">real.</span></>}</h1>}
          <p className="mt-5 max-w-[560px] text-[17px] leading-[1.55] text-soft md:text-[20px]">
            {wait ? "Scan the code again in a few minutes." : file ? (file.cancelled ? "It does not count any more. Please ask us if you have a question." : "It was made by Griffity Studios. Compare it with the one in your hand.") : doc ? (doc.cancelled ? "It does not count any more. Please ask us if you have a question." : doc.newer ? `Yours is version ${doc.version}. It was corrected after that. Please ask us for the newest one.` : "It was made by Griffity Studios. Compare it with the paper in your hand.") : !paper ? "The link may be incomplete. Scan the code on the paper again. If this stays, please ask us before you pay." : paper.cancelled ? `It does not count any more. ${paper.what === "invoice" ? "Please do not pay it." : "Please ask us for a new one."}` : "It was made by Griffity Studios. Compare it with the paper in your hand."}
          </p>
          {rows.length > 0 && <dl className="mt-10 max-w-[720px] border-b border-ink/15">{rows.map(([name, value]) => <div key={name} className="grid gap-1 border-t border-ink/15 py-4 sm:grid-cols-[260px_minmax(0,1fr)]"><dt className="text-soft">{name}</dt><dd className="font-medium tabular-nums [overflow-wrap:anywhere]">{value}</dd></div>)}</dl>}
          {file?.shown && <a href={`/check/${code}/file`} target="_blank" className="btn-line mt-9 inline-flex">OPEN THE ORIGINAL</a>}
          {!wait && <p className="mt-8 max-w-[560px] leading-[1.6] text-soft">{good ? (doc || file ? "Is something different on your paper? Call " : "Is something different on your paper? Do not pay it. Call ") : "Call "}<a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="text-label underline underline-offset-4">{phone}</a> or write to <a href={`mailto:${email}`} className="text-label underline underline-offset-4">{email}</a>.</p>}
          <Link href="/" className="btn-line mt-9 inline-flex">BACK TO HOME</Link>
        </main>
      </SiteFestival>
      <Footer />
    </>
  );
}
