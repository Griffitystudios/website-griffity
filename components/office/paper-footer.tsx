import { bellefair } from "@/fonts";
import { getAwards } from "@/lib/content";
import { getSetting } from "@/lib/office/settings";

/** Phone numbers, awards and email at the bottom of every office paper */
export default async function PaperFooter() {
  const paper = getSetting("paper");
  const awards = await getAwards();
  return (
    <footer className="flex items-center justify-between border-t border-[#e2e5e8] pt-[10pt] text-[7.5pt] leading-[1.6] text-[#5d676d]">
      <p className="w-[120pt]">{paper.phones.split(",").map((p) => <span key={p} className="block">{p.trim()}</span>)}</p>
      <div className={`flex gap-[14pt] ${bellefair.className}`}>{awards.map((a) => <span key={a.lines.join()} className="award w-[68pt]"><span className="award-text"><span className="block text-[8.5cqw]">BEST</span>{a.lines.map((line) => <span key={line} className={`block ${line.length > 9 ? "text-[8.3cqw]" : "text-[10.4cqw]"}`}>{line}</span>)}<span className="block pt-[1cqw] text-[7cqw]">COMPANY {a.year}</span></span></span>)}</div>
      <p className="w-[120pt] text-right">{paper.email}<br />{paper.website}</p>
    </footer>
  );
}
