import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { cash } from "@/components/office/time";
import { getCompany } from "@/lib/content";
import { limit, visitor } from "@/lib/admin/auth";
import { getSetting } from "@/lib/office/settings";
import { checkDoc } from "@/lib/office/docs";
import { checkCustom } from "@/lib/office/custom-codes";
import { checkPaper, type Checked } from "@/lib/office/sign";

export const metadata: Metadata = { title: "Check a paper | Griffity Studios", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Row = [name: string, value: string, href?: string];

const AMBER = {
  real: "Amber, our dog, brings the paper with a gold tick",
  cancelled: "Amber, our dog, next to a paper with a red cross",
  newer: "Amber, our dog, brings the newer paper",
  unknown: "Amber, our dog, looks for the paper with a magnifying glass",
  wait: "Amber, our dog, is asleep",
};

const day = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What opens when someone scans the code on a paper */
export default async function CheckPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let paper: Checked | null = null, doc: ReturnType<typeof checkDoc> = null, file: ReturnType<typeof checkCustom> = null, wait = false;
  try { limit(`check:${await visitor()}`, 60, 15); paper = checkPaper(code); doc = paper ? null : checkDoc(code); file = paper || doc ? null : checkCustom(code); } catch { wait = true; }
  const { phones, email: office } = getSetting("paper"), email = doc || file ? office : getSetting("mail").invoices;
  const phone = phones.split(",")[0].trim();
  const good = file ? !file.cancelled : doc ? !doc.cancelled && !doc.newer : Boolean(paper && !paper.cancelled);
  const rows = file ? ([["Number", file.number], ["What", file.title], ["For", file.person], ["Date", day(file.day)], ["Note", file.note]].filter(([, v]) => v) as Row[]) : doc ? ([
    ["Number", doc.number], ["Date", day(doc.date)], ["Version", String(doc.version)],
    ...doc.signed.map((s) => ["Signed by", `${s.name}, ${day(s.day)}`]),
  ] as Row[]) : paper ? ([
    ["Number", paper.number],
    [paper.what === "receipt" ? "Received on" : "Date", day(paper.date)],
    !(paper.cancelled && paper.what === "receipt") && [paper.what === "receipt" ? "Amount received" : paper.what === "invoice" ? "Total of this invoice" : "Total", cash(paper.amount, paper.currency)],
    paper.account && !paper.cancelled && ["Pay to the account ending in", paper.account],
    paper.until && ["Valid until", day(paper.until)],
    paper.signed && ["Signed by", `${paper.signed.name}, ${day(paper.signed.day)}`],
  ].filter(Boolean) as Row[]) : [];
  const answer = wait ? "wait" : good ? "real" : doc && !doc.cancelled ? "newer" : paper || doc || file ? "cancelled" : "unknown";
  // Nothing to show about the paper: then the card says how to ask us
  const whatsapp = (await getCompany()).socials.whatsapp;
  const ask = ([["Call", phone, `tel:${phone.replace(/[^\d+]/g, "")}`], ["Email", office, `mailto:${office}`], whatsapp && ["WhatsApp", `+${whatsapp.replace(/\D/g, "").replace(/^(977)(\d+)$/, "$1 $2")}`, whatsapp]].filter(Boolean)) as Row[];
  return (
    <>
      <SiteHeader />
      <SiteFestival calm>
        <main className="wrap grid min-h-[78svh] content-start gap-x-14 pb-20 pt-[116px] md:pt-[170px] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:pt-[150px]">
          <div className="lg:pt-16">
            {wait ? <h1 className="title max-md:text-[42px]">Too many tries. <span className="text-gold">Wait a little.</span></h1>
              : file ? <h1 className="title max-md:text-[42px]">This document {file.cancelled ? <>was <span className="text-gold">cancelled.</span></> : <>is <span className="text-gold">real.</span></>}</h1>
              : doc ? <h1 className="title max-md:text-[42px]">{doc.what === "minutes" ? "These minutes" : `This ${doc.what}`} {doc.cancelled ? <>{doc.what === "minutes" ? "were" : "was"} <span className="text-gold">cancelled.</span></> : doc.newer ? <>{doc.what === "minutes" ? "have" : "has"} <span className="text-gold">a newer version.</span></> : <>{doc.what === "minutes" ? "are" : "is"} <span className="text-gold">real.</span></>}</h1>
              : !paper ? <h1 className="title max-md:text-[42px]">We don&apos;t know <span className="text-gold">this paper.</span></h1>
              : <h1 className="title max-md:text-[42px]">This {paper.what} {paper.cancelled ? <>was <span className="text-gold">cancelled.</span></> : <>is <span className="text-gold">real.</span></>}</h1>}
            <p className="mt-4 max-w-[500px] text-[17px] leading-[1.55] text-soft md:mt-5 md:text-[20px]">
              {wait ? "Scan the code again in a few minutes." : file ? (file.cancelled ? "It does not count any more. Please ask us if you have a question." : "It was made by Griffity Studios. Compare it with the one in your hand.") : doc ? (doc.cancelled ? "It does not count any more. Please ask us if you have a question." : doc.newer ? `Yours is version ${doc.version}. It was corrected after that. Please ask us for the newest one.` : `${doc.what === "minutes" ? "They were" : "It was"} made by Griffity Studios. Compare ${doc.what === "minutes" ? "them" : "it"} with the paper in your hand.`) : !paper ? "The link may be incomplete. Scan the code on the paper again. If this stays, please ask us before you pay." : paper.cancelled ? `It does not count any more. ${paper.what === "invoice" ? "Please do not pay it." : "Please ask us for a new one."}` : "It was made by Griffity Studios. Compare it with the paper in your hand."}
            </p>
          </div>
          {/* Amber sits on the card. What she does shows the answer. */}
          <div className="mt-5 lg:row-span-2 lg:mt-0">
            <Image src={`/images/amber/check-${answer}.svg`} alt={AMBER[answer]} width={204} height={242} unoptimized priority className="relative mx-auto -mb-[4px] h-[190px] w-auto md:-mb-[6px] md:h-[300px]" />
            <dl className="rounded-[22px] border border-line bg-card px-5 py-2 md:px-8 md:py-3.5">
              {(rows.length ? rows : ask).map(([name, value, href]) => (
                <div key={name} className="grid grid-cols-[88px_minmax(0,1fr)] gap-2.5 border-t border-line py-3.5 text-[15px] leading-[1.45] first:border-t-0 md:grid-cols-[180px_minmax(0,1fr)] md:gap-4 md:py-[17px] md:text-[17px]">
                  <dt className="text-soft">{name}</dt>
                  <dd className="font-medium tabular-nums max-md:text-[14px] [overflow-wrap:anywhere]">{href ? <a href={href} className="hover:text-label hover:underline hover:underline-offset-4">{value}</a> : value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-7 lg:mt-9">
            {rows.length > 0 && <p className="max-w-[500px] leading-[1.6] text-soft">{good ? (doc || file ? "Is something different on your paper? Call " : "Is something different on your paper? Do not pay it. Call ") : "Call "}<a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="whitespace-nowrap text-label underline underline-offset-4">{phone}</a> or write to <a href={`mailto:${email}`} className="text-label underline underline-offset-4">{email}</a>.</p>}
            <div className={`flex flex-col gap-3 sm:flex-row ${rows.length ? "mt-6 md:mt-7" : ""}`}>
              {file?.shown && <a href={`/check/${code}/file`} target="_blank" className="btn-gold">OPEN THE ORIGINAL</a>}
              <Link href="/" className="btn-line">BACK TO HOME</Link>
            </div>
          </div>
        </main>
      </SiteFestival>
      <Footer />
    </>
  );
}
