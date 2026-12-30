import type { DateStyle } from "@/lib/nepali";

// Letters, minutes and board papers: what they hold, and the words on them. For the screens and for the PDF.

export type Kind = "letter" | "minutes" | "board";
export type Signer = { user: number | null; name: string; role: string; /** Only the name, without a line. Nobody is asked to sign. */ plain?: boolean };
export type Topic = { title: string; talk: string; decided: string };
export type Todo = { what: string; user: number | null; who: string; due: string; task: boolean; made?: number };
export type Director = { user: number | null; name: string; role: string; present: boolean };
export type Decision = { title: string; text: string; yes: string; no: string; none: string; other: string; /** The chairperson decides when both sides are equal */ tie: "" | "yes" | "no" };
/** A letter, a paper with a big title and lines under it, or the same in landscape */
export type Look = "" | "title" | "wide";
/** One line under the title. `day`: the date of the paper. */
export type Fact = { label: string; value: string; day: boolean };
export type Body = {
  /** Headings on the paper in Nepali */ np: boolean;
  to: string; subject: string; close: string; look: Look; facts: Fact[];
  start: string; finish: string; place: string; lead: string; writer: string; came: string; away: string; next: string; topics: Topic[]; todo: Todo[];
  no: string; chair: string; notice: string; directors: Director[]; last: { decided: string; since: string }[]; decisions: Decision[];
  signers: Signer[];
};
export const emptyBody: Body = { np: false, to: "", subject: "", close: "", look: "", facts: [], start: "", finish: "", place: "", lead: "", writer: "", came: "", away: "", next: "", topics: [], todo: [], no: "", chair: "", notice: "", directors: [], last: [], decisions: [], signers: [] };
export type DocInput = { day: string; style: DateStyle; title: string; client: number | null; department: number | null; html: string; body: Body; /** When this screen last saw it saved, so nobody writes over someone else */ seen: number };

export const kindNames: Record<Kind, { one: string; many: string; href: string; type: string }> = {
  letter: { one: "letter", many: "Letters and contracts", href: "/office/letters", type: "LET" },
  minutes: { one: "minutes", many: "Minutes", href: "/office/minutes", type: "MIN" },
  board: { one: "board paper", many: "Board meetings", href: "/office/board", type: "BRD" },
};

/** Two in a row, and three in the last row when their number is odd */
export const factRows = (facts: Fact[]) => { const rows: Fact[][] = []; const pairs = facts.length % 2 && facts.length > 1 ? facts.length - 3 : facts.length; for (let i = 0; i < pairs; i += 2) rows.push(facts.slice(i, i + 2)); if (pairs < facts.length) rows.push(facts.slice(pairs)); return rows; };
/** What still has to be written, like [amount] */
export const openParts = (d: { html: string; body: Body }) => [...new Set([d.html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " "), ...d.body.facts.map((f) => f.value), d.body.to, d.body.subject, ...d.body.signers.flatMap((s) => [s.name, s.role])].flatMap((t) => t.match(/\[[^\[\]\n]{1,60}\]/g) ?? []))];

/** More than half has to come. 51 percent, as the Companies Act says for a board. */
export const enough = (directors: Director[]) => { const all = directors.filter((d) => d.name.trim()), here = all.filter((d) => d.present); const share = all.length ? Math.round((here.length / all.length) * 100) : 0; return { all: all.length, here: here.length, share, ok: all.length > 0 && here.length / all.length >= 0.51 }; };
/** Nothing until votes are written */
export function result(d: Pick<Decision, "yes" | "no" | "tie">): "" | "yes" | "no" | "tie" {
  if (!d.yes.trim() && !d.no.trim()) return "";
  const yes = Number(d.yes) || 0, no = Number(d.no) || 0;
  return yes > no ? "yes" : no > yes ? "no" : yes ? d.tie || "tie" : "no";
}

const en = {
  ref: "Ref", subject: "Subject", minutes: "Minutes", board: "Board Meeting", decisions: "Decisions", meeting: "Meeting", date: "Date", time: "Time", to: "to", place: "Place", lead: "Led by", writer: "Written by", came: "Who came", away: "Who could not come", talk: "What we talked about", decided: "What we decided", todo: "To do", who: "Who", when: "By when", next: "Next meeting", more: "More",
  no: "Meeting no", start: "Started at", finish: "Ended at", chair: "Chairperson", notice: "Notice sent on", total: "Directors in total", present: "Directors present", enough: "Enough to decide?", directors: "Directors", role: "Role", here: "Present", about: "What we decide about", last: "Decided last time", since: "What happened since", yesVotes: "For", noVotes: "Against", noneVotes: "No vote", other: "Other opinion or personal interest", result: "Result", accepted: "Accepted", refused: "Not accepted", tie: "Equal votes", signed: "Signed by the directors present", signature: "Signature", yes: "Yes", nope: "No", page: "Page", of: "of", version: "version", draft: "Draft, not finished", scan: "Scan to see that it is real.",
};
export type Words = Record<keyof typeof en, string>;
const np: Words = {
  ref: "पत्र संख्या", subject: "विषय", minutes: "बैठकको माइन्युट", board: "सञ्चालक समितिको बैठक", decisions: "निर्णयहरू", meeting: "बैठक", date: "मिति", time: "समय", to: "देखि", place: "स्थान", lead: "सञ्चालन गर्ने", writer: "माइन्युट लेख्ने", came: "उपस्थित", away: "अनुपस्थित", talk: "छलफलका विषय", decided: "निर्णय", todo: "गर्नुपर्ने काम", who: "जिम्मेवार व्यक्ति", when: "कहिलेसम्म", next: "अर्को बैठक", more: "थप",
  no: "बैठक नं.", start: "सुरु भएको", finish: "सकिएको", chair: "अध्यक्ष", notice: "सूचना पठाएको मिति", total: "जम्मा सञ्चालक", present: "उपस्थित सञ्चालक", enough: "गणपूरक संख्या पुग्यो?", directors: "सञ्चालकहरू", role: "पद", here: "उपस्थित", about: "प्रस्तावहरू", last: "अघिल्लो निर्णय", since: "त्यसपछिको प्रगति", yesVotes: "पक्षमा", noVotes: "विपक्षमा", noneVotes: "तटस्थ", other: "फरक मत वा व्यक्तिगत स्वार्थ", result: "नतिजा", accepted: "पारित", refused: "पारित भएन", tie: "मत बराबर", signed: "उपस्थित सञ्चालकको नाम", signature: "हस्ताक्षर", yes: "छ", nope: "छैन", page: "पृष्ठ", of: "/", version: "संस्करण", draft: "मस्यौदा", scan: "सक्कली हो कि होइन, स्क्यान गरेर हेर्नुहोस्।",
};
export const words = (nepali: boolean): Words => (nepali ? np : en);
/** 14:30 to 15:45, or १४:३० देखि १५:४५ */
export const plainText = (html: string) => html.replace(/<(br|\/p|\/li|\/h\d|\/tr)[^>]*>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\n{2,}/g, "\n").trim();
