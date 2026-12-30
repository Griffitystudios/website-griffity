import type { Fact, Look } from "./doc-words";

// The ready papers, after the designs in Figma ("Company documents"). Only a start: every word can be changed in the editor.
// {key} is filled in from the form. What was left empty, and what the form does not ask, stays in [brackets] to be written in the paper.
// Have a lawyer check changes in the contracts and in the warning.

export type Field = { key: string; label: string; kind?: "text" | "long" | "date" | "choice" | "money" | "number" | "client" | "person" | "department"; options?: string[]; required?: boolean; value?: string; help?: string };
export type Template = {
  key: string; type: string; group: "For the team" | "For clients and others"; title: string; about: string; fields: Field[];
  look: Exclude<Look, "">; /** Big, on the paper */ subject: string; facts: [string, string][]; html: string;
  /** Who it is for, in the list */ to: string;
  /** "me" is the person who writes it. "name" can sign in the office when they work here. */ signers: ["me" | string, string][];
};

/** Papers with someone's pay, and warnings. Only roles with "Contracts, pay and warnings" open them, and the person who signs. */
export const privateTypes = ["OFF", "CON", "SAL", "PRO", "WAR"];

const kinds = ["Full-time", "Part-time", "Contract"];
const name: Field = { key: "name", label: "Full name", kind: "person", required: true };
const position: Field = { key: "position", label: "Job title", required: true };
const department: Field = { key: "department", label: "Department", kind: "department", required: true };
const client: Field = { key: "client", label: "Client", kind: "client", help: "Needed to show it in the client's portal." };
const us = "For {company}";

const p = (...list: string[]) => list.map((t) => `<p>${t}</p>`).join("");
const clauses = (from: number, list: [string, string][]) => `<ol${from > 1 ? ` start="${from}"` : ""}>${list.map(([h, t]) => `<li><p><strong>${h}</strong><br>${t}</p></li>`).join("")}</ol>`;
const table = (widths: number[], rows: string[][], right = false) => `<table><tbody>${rows.map((r, n) => `<tr>${r.map((c, i) => { const tag = n ? "td" : "th"; return `<${tag} colspan="1" rowspan="1" colwidth="${widths[i]}"><p${right && i ? ' style="text-align: right"' : ""}>${c}</p></${tag}>`; }).join("")}</tr>`).join("")}</tbody></table>`;
const strong = (t: string) => `<strong>${t}</strong>`;

export const templates: Template[] = [
  {
    key: "offer", type: "OFF", group: "For the team", title: "Offer letter", about: "For someone who is about to join us.", look: "title", subject: "Offer Letter", to: "{name}",
    fields: [name, position, department, { key: "start", label: "First day", kind: "date", required: true }, { key: "kind", label: "Type of work", kind: "choice", options: kinds, required: true, value: "Full-time" }, { key: "reports", label: "Reports to" }, { key: "probation", label: "Trial period in months", kind: "number", value: "3", help: "Six at most, by law." }, { key: "pay", label: "Pay each month, before tax", kind: "money" }, { key: "until", label: "Answer until", kind: "date" }],
    facts: [["For", "{name}"], ["Date", "{date}"], ["Job", "{position}"], ["Department", "{department}"], ["First day", "{start}"], ["Type of work", "{kind}"], ["Reports to", "{reports}"], ["Trial period", "{probation} months"], ["Pay each month", "Rs {pay} before tax"], ["Office hours", "Monday to Friday, 10 am to 5 pm"]],
    html: p("Dear {name},", "We enjoyed meeting you, and we would like you to join our team. Above you see the most important points of the job.", "Social security (SSF), tax and leave follow the law and our work rules. You get the full employment contract before your first day.", "To accept, please sign this letter and send it back by {until}. On your first day, please bring your citizenship card, PAN card, certificates and bank details.", "We are looking forward to working with you."),
    signers: [["me", us], ["{name}", "I accept this offer. Date:"]],
  },
  {
    key: "contract", type: "CON", group: "For the team", title: "Employment contract", about: "All terms of a job. Have a lawyer check it before the first one is signed.", look: "title", subject: "Employment Contract", to: "{name}",
    fields: [name, { key: "address", label: "Address of the person" }, position, department, { key: "start", label: "First day", kind: "date", required: true }, { key: "end", label: "Last day (leave empty if there is none)", kind: "date" }, { key: "kind", label: "Type of work", kind: "choice", options: kinds, required: true, value: "Full-time" }, { key: "reports", label: "Reports to" }, { key: "probation", label: "Trial period in months", kind: "number", value: "3", help: "Six at most, by law." }, { key: "basic", label: "Basic pay each month", kind: "money" }, { key: "allowances", label: "Allowances each month", kind: "money" }],
    facts: [["The company", "{company}\n{company_address}"], ["The employee", "{name}\n{address}, citizenship no [number]"], ["Job", "{position}"], ["First day", "{start}"], ["Type of work", "{kind_end}"]],
    html: clauses(1, [
      ["The job", "The employee works as {position} in the {department} department and reports to {reports}. The main tasks are: [tasks]."],
      ["Trial period", "The first {probation} months are a trial period. By law it can be six months at most."],
      ["Place and hours", "The work is done at the office in Lalitpur, Monday to Friday, 10 am to 5 pm. Work from home has to be agreed first. Extra hours are paid as the law says."],
      ["Pay", "The pay is Rs {pay} a month before tax: basic pay Rs {basic} and allowances Rs {allowances}. It is paid by bank transfer by [day] of the month."],
      ["Social security and tax", "Both sides pay into the Social Security Fund (SSF) as the law says. Income tax is taken from the pay and sent to the tax office."],
      ["Leave and holidays", "The employee gets public holidays, home leave, sick leave and all other leave that the law gives, and what the work rules add."],
      ["Festival allowance", "Once a year the employee gets the festival allowance as the law says."],
      ["Private information", "The employee keeps everything about clients, prices, designs, code and plans private, during the job and after it."],
      ["Work belongs to the company", "Designs, code, texts, photos and ideas made for the job belong to {company}. The employee may show finished and published work in a portfolio, after asking."],
      ["Equipment and accounts", "Laptops, phones, keys and accounts stay the property of the company and are given back on the last day."],
      ["Other work", "The employee tells the company before taking other paid work. Work for a competitor or a client of the company is not allowed during the job."],
      ["Respect and safety", "Everyone treats each other with respect. Harassment and discrimination are not accepted and can be reported to [name]."],
      ["Ending the contract", "Both sides can end this contract in writing. The notice is as long as the law says, [30] days after the trial period. The last pay and all benefits are paid within the time the law gives."],
      ["Changes and law", "Changes are only valid in writing and signed by both. The laws of Nepal apply. If something here is less than the law gives, the law counts."],
    ]) + p("Both sides have read this contract, understand it and got a signed copy."),
    signers: [["me", us], ["{name}", "The employee"], ["", "Witness 1"], ["", "Witness 2"]],
  },
  {
    key: "experience", type: "EXP", group: "For the team", title: "Experience letter", about: "When someone leaves, to confirm the work they did with us.", look: "title", subject: "Experience Letter", to: "{name}",
    fields: [name, position, department, { key: "from", label: "Worked from", kind: "date", required: true }, { key: "until", label: "Worked until", kind: "date", required: true }, { key: "tasks", label: "Main tasks and projects" }, { key: "good", label: "What did they do well?", kind: "long", help: "A full sentence, like: Sita was reliable and good with clients." }],
    facts: [["Name", "{name}"], ["Date", "{date}"], ["Job", "{position}"], ["Department", "{department}"], ["Worked from", "{from}"], ["Worked until", "{until}"]],
    html: p("To whom it may concern,", "This is to confirm that {name} worked with {company} as {position} from {from} to {until}.", "During this time {name} worked on {tasks}.", "{good} We were happy with the work and with how {name} worked with the team.", "{name} left on their own wish. We thank {name} for everything and wish them all the best.", "If you have a question, please call or write to us. Scan the code below to see that this letter is real."),
    signers: [["me", us]],
  },
  {
    key: "salary", type: "SAL", group: "For the team", title: "Salary certificate", about: "For a bank, a visa or a rent. Have the accountant check the numbers.", look: "title", subject: "Salary Certificate", to: "{name}",
    fields: [name, position, { key: "since", label: "Works here since", kind: "date", required: true }, { key: "basic", label: "Basic pay each month", kind: "money" }, { key: "allowances", label: "Allowances each month", kind: "money" }, { key: "festival", label: "Festival allowance, once a year", kind: "money" }, { key: "ssf", label: "Paid by the company into SSF each month", kind: "money" }, { key: "reason", label: "What is it for?", help: "Like: a bank loan" }],
    facts: [["Name", "{name}"], ["Date", "{date}"], ["Job", "{position}"], ["Works here since", "{since}"], ["PAN", "[number]"], ["Type of work", "[Full-time, no end date]"]],
    html: p("To whom it may concern,", "This is to confirm that {name} works with {company} and gets this pay:")
      + table([400, 170, 170], [["What", "A month", "A year"], ["Basic pay", "{basic}", "{basic_year}"], ["Allowances", "{allowances}", "{allowances_year}"], ["Festival allowance", "", "{festival}"], ["Paid by the company into SSF", "{ssf}", "{ssf_year}"], [strong("Together"), strong("Rs {total}"), strong("Rs {total_year}")]], true)
      + p("Income tax and the employee's part of SSF are taken from this. We made this certificate because {name} asked for it, for {reason}. The company takes no responsibility for loans or payments of {name}."),
    signers: [["me", us]],
  },
  {
    key: "promotion", type: "PRO", group: "For the team", title: "Promotion and new pay", about: "A new job, a higher pay, or both.", look: "title", subject: "Congratulations!", to: "{name}",
    fields: [name, { key: "position", label: "Job until now", required: true }, { key: "next", label: "New job", required: true }, { key: "start", label: "Starts on", kind: "date", required: true }, { key: "pay", label: "Pay until now, each month", kind: "money" }, { key: "more", label: "New pay, each month", kind: "money" }, { key: "good", label: "What did they do well?", help: "Goes on after “We noticed how you…”" }, { key: "reports", label: "Reports to" }],
    facts: [["For", "{name}"], ["Starts on", "{start}"], ["Job until now", "{position}"], ["New job", "{next}"], ["Pay until now", "Rs {pay} a month"], ["New pay", "Rs {more} a month"]],
    html: p("Dear {name},", "You did very good work this year. We noticed how you {good}, and our clients noticed it too.", "That is why we are happy to give you a new job and a higher pay from {start}. You will now [new tasks] and report to {reports}.", "Everything else in your contract stays the same. Please sign one copy for us.", "Thank you for being part of Griffity Studios. We are looking forward to what comes next."),
    signers: [["me", us], ["{name}", "I have read it and agree. Date:"]],
  },
  {
    key: "warning", type: "WAR", group: "For the team", title: "Warning letter", about: "Only facts, and what has to change. Ask a lawyer before the last one.", look: "title", subject: "Written Warning", to: "{name}",
    fields: [name, position, { key: "about", label: "What is it about?", required: true }, { key: "which", label: "Warning", kind: "choice", options: ["First", "Second", "Last"], required: true, value: "First" }, { key: "when", label: "When did it happen?", required: true }, { key: "talk", label: "When did you talk about it, and with whom?" }, { key: "what", label: "What happened?", kind: "long" }, { key: "change", label: "What has to change, and until when?", kind: "long" }, { key: "help", label: "How do we help?", kind: "long" }],
    facts: [["For", "{name}, {position}"], ["Date", "{date}"], ["What it is about", "{about}"], ["Warning", "{which}"], ["When it happened", "{when}"], ["Talked about it on", "{talk}"]],
    html: `${p("Dear {name},")}<h4>What happened</h4>${p("{what}")}<h4>What has to change</h4>${p("{change}")}<h4>How we help</h4>${p("{help}")}<h4>What happens next</h4>${p("We look at it together on [date]. If nothing changes, we may have to take further steps, as the law and our work rules say. You can write your own view below or send it within [7] days.")}<h4>Your view</h4><p></p><hr><p></p><hr>`,
    signers: [["me", us], ["{name}", "I got this letter. Date:"]],
  },
  {
    key: "relieving", type: "REL", group: "For the team", title: "Relieving letter", about: "When someone leaves: the last day, and what is finished before it.", look: "title", subject: "Relieving Letter", to: "{name}",
    fields: [name, position, { key: "came", label: "Their letter came on", kind: "date" }, { key: "last", label: "Last working day", kind: "date", required: true }, { key: "left", label: "Leave days left", kind: "number" }, { key: "to", label: "Gives the work to" }],
    facts: [["For", "{name}"], ["Date", "{date}"], ["Job", "{position}"], ["Your letter came on", "{came}"], ["Last working day", "{last}"], ["Leave days left", "{left}"]],
    html: p("Dear {name},", "We got your letter and accept your wish to leave. Your last working day is {last}.", "Before that day, please give your work to {to}.", strong("To finish together"))
      + `<ul data-type="taskList">${["Laptop, phone, keys and ID card are given back", "Files are in the shared folders, passwords are handed over", "Accounts are closed", "Last pay, leave days and SSF papers are ready", "Experience letter is given"].map((t) => `<li data-type="taskItem" data-checked="false"><p>${t}</p></li>`).join("")}</ul>`
      + p("Please keep what you know about our clients and work private after you leave.", "Thank you for your time with us. We wish you all the best, and the door stays open."),
    signers: [["me", us], ["{name}", "I have read it. Date:"]],
  },
  {
    key: "internship", type: "INT", group: "For the team", title: "Internship certificate", about: "Landscape, for interns who finished with us.", look: "wide", subject: "Certificate of Internship", to: "{name}",
    fields: [name, { key: "position", label: "Worked as", required: true, value: "Intern" }, department, { key: "from", label: "From", kind: "date", required: true }, { key: "until", label: "Until", kind: "date", required: true }, { key: "tasks", label: "Worked on" }, { key: "skills", label: "Learned" }],
    facts: [],
    html: `<p><span style="color: #5b6b74">This is to confirm that</span></p><p><span style="font-size: 30pt"><strong>{name}</strong></span></p><hr>${p("worked with us as {position} in the {department} department from {from} to {until}. {name} worked on {tasks} and learned {skills}. We were happy with the work and wish them all the best for the future.")}`,
    signers: [["me", us], ["", "Supervisor"]],
  },
  {
    key: "nda", type: "NDA", group: "For clients and others", title: "Confidentiality agreement", about: "Before talks or work with a client, a partner or a freelancer.", look: "title", subject: "Confidentiality", to: "{party}",
    fields: [client, { key: "party", label: "Name or company", required: true }, { key: "address", label: "Address" }, { key: "contact", label: "Who signs for them?" }, { key: "about", label: "Which project or talks?", required: true }, { key: "start", label: "Starts on", kind: "date", required: true }, { key: "years", label: "Years it lasts after the work", kind: "number", value: "3" }],
    facts: [["Between", "{company}\n{company_address}"], ["And", "{party}\n{address}"], ["What it is about", "{about}"], ["Starts on", "{start}"]],
    html: clauses(1, [
      ["What is private", "Everything one side shares with the other that is not public: plans, prices, designs, code, client names and numbers. It does not matter if it was said, sent or shown."],
      ["What both sides promise", "We use it only for the work above, keep it safe, and share it only with people who need it for this work and keep the same promise."],
      ["What is not private", "What is already public, what the other side knew before, and what the law or a court asks us to show."],
      ["Giving it back", "When one side asks, the other gives back or deletes what it got, and confirms this in writing."],
      ["How long it lasts", "This agreement lasts during the work and {years} years after it."],
      ["If someone breaks it", "The side that breaks this agreement is responsible for the damage, as the law says. The laws of Nepal apply."],
    ]),
    signers: [["me", us], ["{contact}", "For {party}"]],
  },
  {
    key: "agreement", type: "AGR", group: "For clients and others", title: "Client agreement", about: "What we make, the price, and the rules of the project. Have a lawyer check it once.", look: "title", subject: "Client Agreement", to: "{party}",
    fields: [client, { key: "party", label: "Company", required: true }, { key: "address", label: "Address" }, { key: "contact", label: "Who signs for them?" }, { key: "project", label: "Project", required: true }, { key: "start", label: "Start", kind: "date", required: true }, { key: "end", label: "Planned end", kind: "date" }, { key: "price", label: "Price without VAT", kind: "money" }],
    facts: [["The studio", "{company}\n{company_address}"], ["The client", "{party}, PAN [number]\n{address}"], ["Project", "{project}"], ["Start", "{start}"], ["Planned end", "{end}"]],
    html: clauses(1, [["What we do", "We make what is listed here. Everything else is extra and gets its own quotation."]])
      + table([420, 160, 160], [["What you get", "How many", "Ready by"], ["[logo and brand guide]", "[1]", "[date]"], ["[website with 8 pages]", "[1]", "[date]"], ["[social media posts]", "[12 a month]", "[date]"]])
      + clauses(2, [
        ["Price and payment", "The price is Rs {price} plus VAT if it applies. [50]% is paid before we start, [30]% after the design is approved and [20]% before we hand over. Invoices are due within [7] days."],
        ["Costs from others", "Ads, domains, hosting, fonts, stock pictures and printing are paid by the client, after the client said yes to the price."],
        ["Changes", "[2] rounds of changes for each design are included. More rounds are paid by the hour, Rs [amount], after we agree."],
        ["What we need from you", "Texts, pictures, access and answers on time, and one person who decides. If we wait for these, the end date moves too."],
        ["Approval", "You check our work and say yes or tell us what to change within [7] days. If we hear nothing, we remind you and wait before we go on."],
        ["Who owns the work", "After the full payment, the finished work is yours. Ideas that were not chosen, our own tools and open files stay with us, unless we agree otherwise."],
        ["Showing the work", "We may show the finished work in our portfolio and on social media after it is public. Tell us if you do not want this."],
        ["Private information", "Both sides keep private what they learn about each other, during the project and after it."],
        ["Care after the project", "We repair our own mistakes for free for [30] days after the handover. After that, care and hosting need their own agreement."],
        ["Results", "We work with care, but we cannot promise sales, followers or a place on Google."],
        ["Ending early", "Both sides can end this agreement in writing with [15] days notice. The client pays for the work done until then."],
        ["Problems and law", "We first try to solve problems by talking. If that does not work, the laws of Nepal apply and the courts in [Lalitpur] decide."],
      ]) + p("Both sides have read this agreement and got a signed copy."),
    signers: [["me", us], ["{contact}", "For {party}"]],
  },
  {
    key: "handover", type: "HAN", group: "For clients and others", title: "Project handover", about: "When a project is finished: what the client gets, and a signature for it.", look: "title", subject: "Project Handover", to: "{party}",
    fields: [client, { key: "party", label: "Company", required: true }, { key: "contact", label: "Contact person", required: true }, { key: "project", label: "Project", required: true }, { key: "until", label: "Free repairs until", kind: "date" }],
    facts: [["Client", "{party}"], ["Date", "{date}"], ["Project", "{project}"], ["Our contact", "{me}"]],
    html: p("Dear {contact},", "Your project is finished. Thank you for working with us. This is what you get today:")
      + table([280, 340, 120], [["What", "Where you find it", "Given"], ["[logo files]", "[link in the client portal]", "[yes]"], ["[brand guide]", "[link in the client portal]", "[yes]"], ["[website and its login]", "[sent on its own, never in this letter]", "[yes]"], ["[short training]", "[date, online or at the office]", "[yes]"]])
      + p("We repair our own mistakes for free until {until}. Please write to us if you see something.", "Please check everything and sign below. With this, the project is complete.", "We would love to hear how it goes, and we are here when you need us again."),
    signers: [["me", us], ["{contact}", "For {party}. Received on:"]],
  },
];

export const templateFor = (key: string) => templates.find((t) => t.key === key) ?? null;
/** What a paper is called, by the kind in its number */
export const typeName = (type: string) => templates.find((t) => t.type === type)?.title.toLowerCase() ?? "letter";

const longDay = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const safe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rupees = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** The paper with the answers filled in, ready for the editor */
export function paperFrom(t: Template, values: Record<string, string>, own: { company: string; address: string; me: string }) {
  const amount = (key: string) => (values[key] ? Number(values[key]) : null);
  const got: Record<string, string> = { company: own.company, company_address: own.address, me: own.me };
  for (const f of t.fields) { const v = values[f.key]; if (v) got[f.key] = f.kind === "date" ? longDay(v) : f.kind === "money" ? rupees(Number(v)) : v; }
  // Sums, only when all their parts are there
  const add = (key: string, parts: (number | null)[]) => { if (parts.every((n) => n !== null)) got[key] = rupees(parts.reduce<number>((s, n) => s + n!, 0)); };
  const year = (key: string) => { const n = amount(key); return n === null ? null : n * 12; };
  if (t.key === "contract") { add("pay", [amount("basic"), amount("allowances")]); got.kind_end = `${values.kind}, ${values.end ? `until ${longDay(values.end)}` : "no end date"}`; }
  if (t.key === "salary") {
    for (const key of ["basic", "allowances", "ssf"]) add(`${key}_year`, [year(key)]);
    add("total", [amount("basic"), amount("allowances"), amount("ssf")]);
    add("total_year", [year("basic"), year("allowances"), year("ssf"), amount("festival")]);
  }
  const blank = (key: string) => { const f = t.fields.find((x) => x.key === key); return `[${!f || f.kind === "money" ? "amount" : f.kind === "date" ? "date" : f.label.replace(/\?$/, "").replace(/^./, (c) => c.toLowerCase())}]`; };
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_, key: string) => got[key] ?? blank(key));
  const signer = (who: string) => (/^\{(\w+)\}$/.test(who) && !got[who.slice(1, -1)] ? "" : fill(who));
  return {
    to: fill(t.to), subject: t.subject, look: t.look,
    // The date is not text: it follows the date of the paper, in English or Nepali
    facts: t.facts.map(([label, value]): Fact => (value === "{date}" ? { label, value: "", day: true } : { label, value: fill(value), day: false })),
    html: t.html.replace(/\{(\w+)\}/g, (_, key: string) => (key in got ? safe(got[key]).replace(/\n/g, "<br>") : blank(key))).replace(/(?<!\.)\.\.(?!\.)/g, "."), // “Pvt. Ltd.” at the end of a sentence
    signers: t.signers.map(([who, role]) => ({ who: who === "me" ? "me" : signer(who), role: fill(role).slice(0, 120) })),
  };
}
