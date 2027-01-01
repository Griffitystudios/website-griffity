import { amountText, bankLines, type ForWords } from "./send-words";
import type { Bank } from "./banks";

// The look of the invoice and receipt emails, as designed in Figma ("Amber in ten places"). The words stay exactly what the
// person wrote. Only the amounts and the bank account get their own boxes, when they are still in the text.
// Email apps only understand tables and styles inside the tags.

export type CardPicture = "amber-letter" | "amber-invoice";
const font = "font-family:Poppins,Arial,Helvetica,sans-serif;";
const safe = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const table = `cellpadding="0" cellspacing="0" border="0" role="presentation"`;
const gap = (high: number) => `<div style="height:${high}px;line-height:${high}px;font-size:0">&nbsp;</div>`;

/** Each pair is a line in the box. The last one is the big one. */
function amounts(lines: [string, string][], number: string) {
  const [label, value] = lines.at(-1)!;
  const small = lines.slice(0, -1).map(([k, v]) => `<tr><td style="${font}font-size:14px;line-height:20px;color:#5d676d;padding:0 0 8px">${safe(k)}</td><td align="right" style="${font}font-size:14px;line-height:20px;font-weight:bold;color:#00324d;padding:0 0 8px;white-space:nowrap">${safe(v)}</td></tr>`).join("");
  return `<table ${table} width="100%" style="border:1px solid #dba039;border-radius:14px;border-collapse:separate"><tr><td style="padding:16px 18px"><table ${table} width="100%">${small}${small && `<tr><td colspan="2" style="border-top:1px solid #e3e7ea;height:10px;line-height:10px;font-size:0">&nbsp;</td></tr>`}<tr><td style="${font}font-size:14px;line-height:20px;color:#5d676d">${safe(label)}</td><td align="right" style="${font}font-size:13px;line-height:20px;color:#5d676d">${safe(number)}</td></tr><tr><td colspan="2" style="${font}font-size:27px;line-height:36px;font-weight:bold;letter-spacing:-.6px;color:#00324d">${safe(value)}</td></tr></table></td></tr></table>`;
}
const account = (rows: [string, string][]) => `<table ${table} width="100%" style="border:1px solid #dde2e5;border-radius:14px;border-collapse:separate">${rows.map(([k, v], i) => `<tr>${[`width="36%" style="${font}font-size:14px;line-height:20px;color:#5d676d;padding:11px 8px 11px 18px;${i ? "border-top:1px solid #dde2e5" : ""}">${safe(k)}`, `style="${font}font-size:14px;line-height:20px;font-weight:bold;color:#00324d;padding:11px 18px 11px 0;word-break:break-word;${i ? "border-top:1px solid #dde2e5" : ""}">${safe(v)}`].map((c) => `<td ${c}</td>`).join("")}</tr>`).join("")}</table>`;
const words = (text: string) => `<div style="${font}font-size:16px;line-height:26px;color:#04202f">${safe(text).replace(/\n/g, "<br>")}</div>`;

/** The name is text and not a picture, so it turns white by itself in dark mode */
function card({ kind, title, line, picture, alt, blocks }: { kind: string; title: string; line: string; picture: CardPicture; alt: string; blocks: string[] }) {
  const src = (p: CardPicture) => `cid:${p}@griffitystudios`;
  return `<table ${table} width="600" style="width:100%;max-width:600px">
<tr><td style="padding:0 0 18px"><table ${table} width="100%"><tr><td style="font-family:Montserrat,Arial,Helvetica,sans-serif;font-size:19px;line-height:24px;color:#04202f"><b style="font-weight:600">GRIFFITY</b><span style="font-weight:300">STUDIOS</span></td><td align="right" style="${font}font-size:13px;line-height:20px;color:#5d676d">${kind}</td></tr></table></td></tr>
<tr><td bgcolor="#f7efdf" style="background:#f7efdf;border-radius:16px;padding:16px 20px 0 24px"><table ${table} width="100%"><tr><td valign="middle" style="padding:0 0 16px"><div style="${font}font-size:32px;line-height:38px;font-weight:bold;letter-spacing:-1px;color:#04202f">${title}</div><div style="${font}font-size:15px;line-height:22px;color:#04202f;padding:6px 0 0">${line}</div></td><td width="118" align="right" valign="bottom"><img src="${src(picture)}" width="118" height="154" alt="${alt}" style="display:block;border:0;width:118px;height:154px"></td></tr></table></td></tr>
<tr><td style="padding:26px 0 0">${blocks.join(gap(16))}</td></tr>
</table>`;
}
const paragraphs = (body: string) => body.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
const pairs = (text: string): [string, string][] => text.split("\n").map((l) => { const at = l.lastIndexOf(": "); return [l.slice(0, at), l.slice(at + 2)]; });

export function invoiceCard(body: string, i: ForWords, bank: Bank) {
  const own = bankLines(bank), bankBlock = own.map(([k, v]) => `${k}: ${v}`).join("\n"), money = amountText(i);
  const list = paragraphs(body);
  const hasMoney = list.includes(money);
  const blocks = list.flatMap((p) => {
    // The amount comes before the bank account, so it is the first thing people see
    if (p === "You can make the payment using the bank details below:" && list.includes(bankBlock)) return [...(hasMoney ? [amounts(pairs(money), i.number)] : []), `<div style="${font}font-size:16px;line-height:24px;font-weight:bold;color:#04202f;padding:6px 0 0">Pay to this bank account</div>`];
    if (p === bankBlock) return [account(own)];
    if (p === money) return list.includes("You can make the payment using the bank details below:") && list.includes(bankBlock) ? [] : [amounts(pairs(money), i.number)];
    return [words(p)];
  });
  return card({ kind: "Invoice", title: "Your invoice", line: "Amber brings it to you.", picture: "amber-invoice", alt: "Amber, the dog of the team, with your invoice in her mouth", blocks });
}
export const receiptCard = (body: string) => card({ kind: "Receipt", title: "Thank you!", line: "Amber has your payment.", picture: "amber-letter", alt: "Amber, the dog of the team, with your letter in her mouth", blocks: paragraphs(body).map(words) });
