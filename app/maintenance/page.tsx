import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LogoMark } from "@/components/site/icons";
import OpensAgain from "@/components/site/opens-again";
import Square, { quiet } from "@/components/site/square";
import { currentUser } from "@/lib/admin/auth";
import { getCompany } from "@/lib/content";
import { isClosed, opensAt } from "@/lib/maintenance";
import { getSetting } from "@/lib/office/settings";

export const metadata: Metadata = { title: "Back soon | Griffity Studios", description: "We are repairing the website. It opens again soon.", robots: { index: false } };

/** Visitors see this instead of every page of the website while maintenance is on (middleware.ts). Super admins can always look at it. */
export default async function Maintenance() {
  const state = getSetting("maintenance");
  const admin = (await currentUser())?.admin === true;
  if (!isClosed(state) && !admin) notFound();
  const { socials, phones } = await getCompany();
  const when = opensAt(state.until);
  return (
    <>
      <LogoMark className="absolute left-6 top-6 z-20 h-[62px] w-auto text-gold sm:left-[66px] sm:top-[34px] sm:h-[74px]" />
      <Square name="repair" label="[BACK SOON]" white="New roof," gold="same Griffity." text={<>We are repairing the website. It opens again {when ? `${when}, Nepal time` : "soon"}.</>}>
        {socials.whatsapp && <a href={socials.whatsapp} target="_blank" rel="noopener noreferrer" className="btn-gold">WRITE ON WHATSAPP</a>}
        {phones[0] && <a href={`tel:${phones[0].replace(/[^+\d]/g, "")}`} className={quiet}>Call {phones[0]}</a>}
      </Square>
      {!admin && <OpensAgain />}
    </>
  );
}
