// Letter wording. Plain text, so the form and the server can both use it.
// {name} style words are filled in from the form. {company}, {department} and {date} are filled in by the company.

export type Field = { key: string; label: string; kind?: "text" | "long" | "date" | "choice"; options?: string[]; required?: boolean; value?: string };
export type Template = { key: string; type: string; title: string; about: string; fields: Field[]; body: string[] };

const kinds = ["Full-time", "Part-time", "Contract"];
const name: Field = { key: "name", label: "Full name", required: true };
const position: Field = { key: "position", label: "Job title", required: true };

export const templates: Template[] = [
  {
    key: "offer",
    type: "OFF",
    title: "Offer letter",
    about: "For someone who is about to join us.",
    fields: [
      name,
      position,
      { key: "start", label: "Start date", kind: "date", required: true },
      { key: "kind", label: "Type of work", kind: "choice", options: kinds, required: true, value: "Full-time" },
      { key: "reports", label: "Reports to", required: true },
      { key: "probation", label: "Probation in months", value: "3", required: true },
    ],
    body: [
      "Dear {name},",
      "We are pleased to offer you the post of {position} at {company}, in our {department} department. You will report to {reports}.",
      "Your employment will start on {start} and will be {kind}. The first {probation} months are a probation period, after which we will review your work together.",
      "Your salary, allowances and leave are as agreed with you in writing. Our office hours are Monday to Friday, 10 am to 5 pm.",
      "Please sign and return a copy of this letter before {start} to confirm that you accept this offer.",
      "We are glad to have you join the team.",
    ],
  },
  {
    key: "experience",
    type: "EXP",
    title: "Experience letter",
    about: "When someone leaves, to confirm the work they did with us.",
    fields: [
      name,
      position,
      { key: "from", label: "Worked from", kind: "date", required: true },
      { key: "to", label: "Worked until", kind: "date", required: true },
      { key: "good", label: "What did they do well?", kind: "long", required: true },
    ],
    body: [
      "To whom it may concern,",
      "This is to confirm that {name} worked with {company} as {position} from {from} to {to}, in our {department} department.",
      "{good}",
      "We wish {name} every success in the future.",
    ],
  },
  {
    key: "contract",
    type: "CON",
    title: "Employment contract",
    about: "The main terms of employment. Have it checked before you sign.",
    fields: [
      name,
      position,
      { key: "start", label: "Start date", kind: "date", required: true },
      { key: "end", label: "End date (leave empty if none)", kind: "date" },
      { key: "kind", label: "Type of work", kind: "choice", options: kinds, required: true, value: "Full-time" },
      { key: "probation", label: "Probation in months", value: "3", required: true },
    ],
    body: [
      "This agreement is made between {company} (the Company) and {name} (the Employee).",
      "1. Position. The Employee will work as {position} in the {department} department.",
      "2. Start and type. Employment starts on {start} and is {kind}.{end_clause} The first {probation} months are a probation period.",
      "3. Working hours. Office hours are Monday to Friday, 10 am to 5 pm, unless agreed otherwise in writing.",
      "4. Pay. Salary, allowances, tax and social security (SSF) are set out in the salary schedule that the Company gives the Employee.",
      "5. Leave. The Employee receives leave as set out in the Company's leave rules.",
      "6. Confidentiality. The Employee keeps the Company's work, clients and information private, during and after employment.",
      "7. Ending employment. Either side may end employment with the notice set out in the Company's policies.",
    ],
  },
  {
    key: "letter",
    type: "LET",
    title: "Letter",
    about: "Any other letter. You write the text.",
    fields: [
      name,
      { key: "subject", label: "Subject", required: true },
      { key: "text", label: "Letter text", kind: "long", required: true },
    ],
    body: ["Dear {name},", "{subject}", "{text}"],
  },
];

export const templateFor = (key: string) => templates.find((t) => t.key === key) ?? null;

const longDay = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const safe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** The template's wording with the answers filled in, ready for the editor */
export function letterFrom(key: string, values: Record<string, string>, company: { company: string; department: string; day: string }) {
  const template = templateFor(key);
  if (!template) return null;
  const filled: Record<string, string> = {
    ...values, company: company.company, department: company.department, date: longDay(company.day), end_clause: values.end ? ` It ends on ${longDay(values.end)}.` : "",
    // Dates in the text read as 1 January 2027, not as 2027-01-01
    ...Object.fromEntries(template.fields.filter((f) => f.kind === "date" && values[f.key]).map((f) => [f.key, longDay(values[f.key])])),
  };
  const lines = template.body.map((line) => line.replace(/\{(\w+)\}/g, (whole, name: string) => (name in filled ? filled[name] : whole))).flatMap((line) => line.split("\n")).filter((line) => line.trim());
  return { title: template.title, type: template.type, html: lines.map((l) => `<p>${safe(l)}</p>`).join("") };
}
