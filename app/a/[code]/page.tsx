import type { Metadata } from "next";
import Link from "next/link";
import { AssetMoves } from "@/components/office/assets";
import { cash } from "@/components/office/time";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import Amber from "@/components/site/amber";
import Footer from "@/components/site/footer";
import { currentUser, limit, visitor } from "@/lib/admin/auth";
import { getCompany } from "@/lib/content";
import { scanned } from "@/lib/office/assets";
import { activePeople } from "@/lib/office/people";
import { getSetting } from "@/lib/office/settings";

export const metadata: Metadata = { title: "This belongs to Griffity Studios", robots: { index: false, follow: false }, referrer: "no-referrer" };

const day = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What opens when someone scans the sticker on one of our things. The team sees what it is; everyone else only how to give it back. */
export default async function StickerPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const signed = await currentUser(), user = signed && !signed.mustSetCode ? signed : null;
  let found: ReturnType<typeof scanned> = null, wait = false;
  try { limit(`asset:${await visitor()}`, 60, 15); found = scanned(code, user); } catch { wait = true; }
  const { phones, email, address } = getSetting("paper"), phone = phones.split(",")[0].trim(), whatsapp = (await getCompany()).socials.whatsapp;
  const a = found?.seen, [first, ...rest] = a?.name.split(" ") ?? [];
  const rows = (a
    ? [["Status", a.state], ["Who has it", a.holder ? `${a.holder}, since ${a.since}` : "Nobody"], ["Serial", a.serial], ["Bought", a.bought && day(a.bought)], ["Price", a.price !== null && cash(a.price)], ["Note", a.note]]
    : [["Owner", "Griffity Studios"], ["Number", found?.number], ["Bring it to", address]]).filter(([, v]) => v) as [string, string][];
  return (
    <>
      <SiteHeader />
      <SiteFestival calm>
        <main className="wrap grid min-h-[78svh] content-start gap-x-14 pb-20 pt-[116px] md:pt-[170px] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:pt-[150px]">
          <div className="lg:pt-16">
            <h1 className="title [overflow-wrap:anywhere] max-md:text-[42px]">{wait ? <>Too many tries. <span className="text-gold">Wait a little.</span></> : a ? <>{rest.length > 0 && `${first} `}<span className="text-gold">{rest.length ? rest.join(" ") : first}</span></> : found ? <>This belongs <span className="whitespace-nowrap text-gold">to us.</span></> : <>We don&apos;t know <span className="text-gold">this sticker.</span></>}</h1>
            <p className="mt-4 max-w-[500px] text-[17px] leading-[1.55] text-soft md:mt-5 md:text-[20px]">{wait ? "Scan the sticker again in a few minutes." : a ? [a.number, a.category].filter(Boolean).join(" · ") : found ? "Did you find it? Thank you! Please tell us, and we will come and get it." : "Scan it once more. If this stays and it has our name on it, please tell us."}</p>
          </div>
          <div className={`lg:row-span-2 lg:mt-0 ${a ? "mt-7 lg:pt-16" : "mt-11"}`}>
            {!a && <Amber now pose={wait ? "nap" : "hello"} alt="Amber, our dog" className="relative mx-auto -mb-[4px] [--h:170px] md:-mb-[6px] md:[--h:240px]" />}
            <dl className="rounded-[22px] border border-line bg-card px-5 py-2 md:px-8 md:py-3.5">
              {rows.map(([name, value]) => (
                <div key={name} className="grid grid-cols-[88px_minmax(0,1fr)] gap-2.5 border-t border-line py-3.5 text-[15px] leading-[1.45] first:border-t-0 md:grid-cols-[180px_minmax(0,1fr)] md:gap-4 md:py-[17px] md:text-[17px]">
                  <dt className="text-soft">{name}</dt><dd className="whitespace-pre-line font-medium max-md:text-[14px] [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-7 lg:mt-9">
            {a ? (
              <>
                <p className="max-w-[500px] leading-[1.6] text-soft">Only people of the team who are signed in see this.</p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{found!.more && <AssetMoves big id={a.id} state={a.state} names={activePeople().map((p) => p.name)} />}{found!.more && <Link href={`/office/assets/${a.id}`} className="btn-line">OPEN IN THE OFFICE</Link>}</div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"><a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="btn-gold">CALL US</a>{whatsapp && <a href={`${whatsapp}${whatsapp.includes("?") ? "&" : "?"}text=${encodeURIComponent(`Hello! I found something of yours.${found ? ` The sticker says ${found.number}.` : ""}`)}`} className="btn-line">WHATSAPP</a>}<a href={`mailto:${email}?subject=${encodeURIComponent(`I found something of yours${found ? `, ${found.number}` : ""}`)}`} className="btn-line">WRITE AN EMAIL</a></div>
                {!user && found && <p className="mt-6 text-[15px] text-soft">Do you work here? <Link href="/office/login" className="text-label underline underline-offset-4">Sign in</Link>, then scan it again.</p>}
              </>
            )}
          </div>
        </main>
      </SiteFestival>
      <Footer />
    </>
  );
}
