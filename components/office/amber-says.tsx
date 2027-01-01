import Amber from "@/components/site/amber";
import { box, gold } from "@/components/admin/styles";

/** A list with nothing in it yet */
export function Empty({ title, text = "Amber's folder is empty. Make the first one, and she keeps it safe.", action, onAction }: { title: string; text?: string; action?: string | false; onAction?: () => void }) {
  return (
    <div className={`${box} flex flex-col items-center px-5 pb-9 pt-9 text-center md:pb-12 md:pt-11`}>
      <Amber pose="folder" className="[--h:180px] md:[--h:220px]" />
      <p className="mt-5 text-[22px] font-bold tracking-[-0.01em]">{title}</p>
      <p className="mt-1 max-w-[340px] text-soft">{text}</p>
      {action && <button type="button" onClick={onAction} className={`${gold} mt-5`}>{action}</button>}
    </div>
  );
}

/** Good news: paid, all done, a birthday */
export function Moment({ pose, title, text, children, plain }: { pose: "paid" | "done" | "birthday"; title: string; text: React.ReactNode; children?: React.ReactNode; /** Without the box, inside a window */ plain?: boolean }) {
  return (
    <div className={`${plain ? "pt-7" : `${box} px-6 pb-8 pt-9`} flex flex-col items-center text-center`}>
      <Amber pose={pose} className={{ paid: "[--h:190px]", done: "[--h:190px]", birthday: "[--h:222px]" }[pose]} />
      <p className="mt-5 text-[23px] font-bold leading-[1.25] tracking-[-0.01em]">{title}</p>
      <p className="mt-1.5 max-w-[320px] text-soft">{text}</p>
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{children}</div>}
    </div>
  );
}
