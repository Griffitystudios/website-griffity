import { notFound } from "next/navigation";
import PaperFooter from "@/components/office/paper-footer";
import Print from "@/components/office/print";
import { Wordmark } from "@/components/site/header";
import { requireUser } from "@/lib/admin/auth";
import { getLetter } from "@/lib/office/letters";

export const metadata = { title: "Letter" };

/** A letter on A4 paper. Printing or saving as PDF leaves out the buttons. */
export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("letters");
  const { id } = await params;
  const found = getLetter(user, Number(id));
  if (!found) notFound();
  const { letter, paragraphs, signer, paper, title } = found;
  return (
    <div className="paper-screen">
      <div className="paper-tools">
        <Print pdf={`/office/pdf/letter?id=${letter.id}`} />
        {letter.cancelled !== null && <p className="mt-3 text-[14px] text-red-600">Cancelled: {letter.cancelled}</p>}
      </div>
      <main className="paper">
        <header className="flex items-start justify-between"><Wordmark className="text-[14.5pt] leading-none" /><p className="text-right text-[7.5pt] leading-[1.7] text-[#5d676d]"><b className="font-medium text-[#051e2c]">{paper.name}</b><br />{paper.address}{paper.pan && <><br />PAN {paper.pan}</>}</p></header>
        <div className="mt-[38pt] flex items-start justify-between gap-[20pt]">
          <h1 className="text-[30pt] font-bold leading-[1.1] tracking-[-0.02em]">{title}</h1>
          <p className="whitespace-nowrap text-right text-[9pt] leading-[1.6]"><span className="paper-label block">Reference</span><span className="font-medium tabular-nums">{letter.number}</span></p>
        </div>
        <p className="mt-[8pt] text-[#5d676d]">{letter.department}</p>
        <div className="mt-[26pt] space-y-[10pt] text-[10.5pt] leading-[1.65]">
          {paragraphs.map((line, i) => <p key={i}>{line}</p>)}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-[34pt] pb-[20pt] pt-[30pt]">
          <div className="border-t border-[#00324d] pt-[5pt]"><p className="min-h-[13pt] font-medium">{signer}</p><p className="text-[#5d676d]">For {paper.name}</p></div>
          <div className="border-t border-[#00324d] pt-[5pt]"><p className="min-h-[13pt] font-medium">{letter.recipient}</p><p className="text-[#5d676d]">Received by</p></div>
        </div>
        <PaperFooter />
      </main>
    </div>
  );
}
