import { redirect } from "next/navigation";
import { box, pageTitle, plain } from "@/components/admin/styles";
import { cash, money } from "@/components/office/time";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { lettersByKind, moneyByMonth, outstanding, payrollByMonth, projectsByStatus } from "@/lib/office/reports";

export const metadata = { title: "Reports" };

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const head = "px-5 py-3 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-soft";
const right = "text-right";
const cell = "px-5 py-3 tabular-nums";
const dayOf = (value: string) => (value ? new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "–");

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className={`${box} mb-6 overflow-hidden`}>
      <div className="px-5 pt-5"><h2 className="text-[18px] font-semibold">{title}</h2>{note && <p className="mt-1 text-[13px] text-soft">{note}</p>}</div>
      <div className="mt-3 overflow-x-auto">{children}</div>
    </section>
  );
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const user = await requireUser();
  const canMoney = levelOf(user, "money") >= 1;
  const canWork = levelOf(user, "work") >= 1;
  const canLetters = levelOf(user, "letters") >= 1;
  const canPay = levelOf(user, "payroll") >= 2 || levelOf(user, "overview") >= 1;
  if (!canMoney && !canWork && !canLetters && !canPay) redirect("/office");
  const { year: asked } = await searchParams;
  const current = new Date().getFullYear();
  const year = /^\d{4}$/.test(asked ?? "") ? String(asked) : String(current);
  const years = [current, current - 1, current - 2, current - 3, current - 4].map(String);
  const moneyReport = moneyByMonth(user, year);
  const moneyRows = moneyReport ? moneyReport.months.filter((m) => m.invoiced || m.received || m.billed || m.paid) : [];
  const totals = moneyReport?.totals;
  const late = outstanding(user);
  const projects = projectsByStatus(user);
  const letters = lettersByKind(user, year);
  const pay = payrollByMonth(user, year);
  const scope = levelOf(user, "money") >= 2 ? "Whole company" : "Your department";
  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className={pageTitle}>Reports</h1>
      <p className="mb-6 mt-1.5 text-soft">Numbers from the office records. Amounts are in rupees. Other currencies are counted with the rate on their invoice, or with what the bank gave.</p>
      <form method="get" className="mb-8 flex flex-wrap items-end gap-3">
        <label className="text-[14px] font-medium"><span className="mb-1.5 block">Year</span><select name="year" defaultValue={year} className="h-10 rounded-md border border-ink/20 bg-card px-3">{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></label>
        <button type="submit" className={plain}>Show</button>
        <a href={`/office/pdf/reports?year=${year}`} className={plain}>PDF</a>
      </form>

      {moneyReport && (
        <Panel title={`Money in ${year}`} note={`${scope}. Invoiced and received are sales; bills and paid out are costs.`}>
          <table className="w-full min-w-[620px] text-[15px]">
            <thead><tr className="border-b border-ink/10"><th className={head}>Month</th><th className={`${head} ${right}`}>Invoiced</th><th className={`${head} ${right}`}>Received</th><th className={`${head} ${right}`}>Bills</th><th className={`${head} ${right}`}>Paid out</th></tr></thead>
            <tbody>
              {moneyRows.length ? moneyRows.map((r) => (
                <tr key={r.month} className="border-b border-ink/5"><td className={cell}>{monthNames[Number(r.month) - 1]}</td><td className={`${cell} ${right}`}>{money(r.invoiced)}</td><td className={`${cell} ${right}`}>{money(r.received)}</td><td className={`${cell} ${right}`}>{money(r.billed)}</td><td className={`${cell} ${right}`}>{money(r.paid)}</td></tr>
              )) : <tr><td colSpan={5} className="px-5 py-6 text-center text-soft">Nothing recorded in {year}.</td></tr>}
            </tbody>
            {totals && moneyRows.length > 0 && (
              <tfoot><tr className="font-semibold"><td className={cell}>Total</td><td className={`${cell} ${right}`}>{money(totals.invoiced)}</td><td className={`${cell} ${right}`}>{money(totals.received)}</td><td className={`${cell} ${right}`}>{money(totals.billed)}</td><td className={`${cell} ${right}`}>{money(totals.paid)}</td></tr></tfoot>
            )}
          </table>
        </Panel>
      )}

      {moneyReport && (
        <Panel title="Still to be paid by clients" note="Invoices with a balance left, oldest due date first.">
          <table className="w-full min-w-[520px] text-[15px]">
            <thead><tr className="border-b border-ink/10"><th className={head}>Invoice</th><th className={head}>Client</th><th className={head}>Due</th><th className={`${head} ${right}`}>Balance</th></tr></thead>
            <tbody>
              {late.length ? late.map((r) => (
                <tr key={r.number} className="border-b border-ink/5"><td className={`${cell} tabular-nums`}>{r.number}</td><td className={cell}>{r.client}</td><td className={cell}>{dayOf(r.due)}</td><td className={`${cell} ${right}`}>{money(r.balance)}{r.currency !== "NPR" && <span className="block text-[13px] text-soft">{cash(r.own, r.currency)}</span>}</td></tr>
              )) : <tr><td colSpan={4} className="px-5 py-6 text-center text-soft">Nothing is owed right now.</td></tr>}
            </tbody>
          </table>
        </Panel>
      )}

      {projects && (
        <Panel title="Projects by status" note={levelOf(user, "work") >= 2 ? "Every department" : "Your department"}>
          <table className="w-full min-w-[320px] text-[15px]">
            <thead><tr className="border-b border-ink/10"><th className={head}>Status</th><th className={`${head} ${right}`}>Projects</th></tr></thead>
            <tbody>{projects.length ? projects.map((p) => <tr key={p.status} className="border-b border-ink/5"><td className={cell}>{p.status}</td><td className={`${cell} ${right}`}>{p.count}</td></tr>) : <tr><td colSpan={2} className="px-5 py-6 text-center text-soft">No projects yet.</td></tr>}</tbody>
          </table>
        </Panel>
      )}

      {letters && (
        <Panel title={`Letters and contracts in ${year}`} note={levelOf(user, "letters") >= 2 ? "Every department" : "Your department"}>
          <table className="w-full min-w-[320px] text-[15px]">
            <thead><tr className="border-b border-ink/10"><th className={head}>Kind</th><th className={`${head} ${right}`}>Made</th></tr></thead>
            <tbody>{letters.length ? letters.map((l) => <tr key={l.type} className="border-b border-ink/5"><td className={cell}>{l.name}</td><td className={`${cell} ${right}`}>{l.count}</td></tr>) : <tr><td colSpan={2} className="px-5 py-6 text-center text-soft">None in {year}.</td></tr>}</tbody>
          </table>
        </Panel>
      )}

      {pay && (
        <Panel title={`Payroll in ${year}`} note="Only months that are marked paid. Cost is pay plus the company share of SSF.">
          <table className="w-full min-w-[520px] text-[15px]">
            <thead><tr className="border-b border-ink/10"><th className={head}>Month</th><th className={`${head} ${right}`}>People</th><th className={`${head} ${right}`}>Net pay</th><th className={`${head} ${right}`}>Total cost</th></tr></thead>
            <tbody>{pay.length ? pay.map((r) => <tr key={r.month} className="border-b border-ink/5"><td className={cell}>{monthNames[Number(r.month) - 1]}</td><td className={`${cell} ${right}`}>{r.people}</td><td className={`${cell} ${right}`}>{money(r.net)}</td><td className={`${cell} ${right}`}>{money(r.cost)}</td></tr>) : <tr><td colSpan={4} className="px-5 py-6 text-center text-soft">No paid months in {year}.</td></tr>}</tbody>
          </table>
        </Panel>
      )}

      {!moneyReport && !projects && !letters && !pay && <p className={`${box} px-5 py-10 text-center text-soft`}>There are no reports for your role.</p>}
    </div>
  );
}
