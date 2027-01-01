import Amber from "@/components/site/amber";

/** “Mr. Ram Rai” is Ram. Without a name it is the company. */
export const firstName = (contact: string, company: string) => contact.replace(/^(mr|mrs|ms|miss|dr|er)\.?\s+/i, "").split(/[\s,]/)[0] || company;

/** The top of the client portal. After a yes she brings the answer to the team. */
export default function Hello({ name, company, thanks, children }: { name: string; company: string; thanks?: boolean; children?: React.ReactNode }) {
  return (
    <header className="border-b border-ink/10">
      <div className="flex items-start justify-between gap-4"><p className="pt-2 text-[13px] text-soft">Griffity Studios · Client portal</p>{children}</div>
      <div className="mt-4 flex items-end md:mt-8 justify-between gap-3 md:gap-8">
        <div className="min-w-0 pb-6 md:pb-9">
          <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.025em] [overflow-wrap:anywhere] md:text-[46px]">{thanks ? "Thank you" : "Namaste"}, {name}!</h1>
          <p className="mt-2.5 max-w-[460px] text-[15px] text-soft md:text-[18px]" role={thanks ? "status" : undefined}>{thanks ? "Amber brings your answer to the team. We start right away." : "Amber kept your projects, papers and invoices ready for you."}</p>
          {name !== company && <p className="mt-2 text-[14px] font-medium">{company}</p>}
        </div>
        <Amber now pose={thanks ? "thanks" : "hello"} alt="Amber, the dog of the team" className="-mb-[3px] [--h:128px] md:[--h:190px]" />
      </div>
    </header>
  );
}
