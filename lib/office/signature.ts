import { socials } from "@/content/start/site";

// The signature under every email, as designed in Figma ("Email signatures with Amber"). Email apps only understand tables and styles inside the tags.

export type Sign = { title: string; mail: string; phone: string; /** Automatic emails lead to info@ instead of the consultation */ receipts?: boolean };
export type SignLook = { /** Not in emails that have her at the top already */ amber?: boolean; /** Not when the email itself ends with it */ regards?: boolean };
/** Pictures in public/images/signature, with the size they are shown at. They are drawn three times larger. */
export const signaturePictures = { amber: [150, 207], wordmark: [148, 16], awards: [270, 55], linkedin: [28, 28], instagram: [28, 28], facebook: [28, 28] } as const;
export type SignaturePicture = keyof typeof signaturePictures;

const site = "https://www.griffitystudios.com";
const office = ["Shovahiti, Mahalaxmisthan, Lalitpur 44600, Nepal"];
const ask = "info@griffitystudios.com";
const note = (s: Sign) => (s.receipts ? `This email was sent automatically. Please write to ${ask} instead of replying.` : "This email is meant only for the person it was sent to. If it reached you by mistake, please tell us and delete it.");
const safe = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Does the text end with “Best regards,” or “Kind regards, Ram”? Then the signature does not say it again. */
export const hasRegards = (text: string) => /\bregards\b[,.!]?[^\n]{0,40}(\n[^\n]{0,40}){0,3}$/i.test(text.trim());

/** `src` gives the address of each picture: inside the email, or on the website */
export function signatureHtml(s: Sign, src: (picture: SignaturePicture) => string, { amber = true, regards = true }: SignLook = {}) {
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const img = (name: SignaturePicture, alt: string) => { const [w, h] = signaturePictures[name]; return `<img src="${src(name)}" width="${w}" height="${h}" alt="${alt}" style="display:block;border:0;width:${w}px;height:${h}px">`; };
  const link = (href: string, text: string) => `<a href="${href}" style="color:#04202f;text-decoration:none">${safe(text)}</a>`;
  const row = (value: string, color = "#04202f") => `<div style="${font}font-size:14px;line-height:23px;color:${color}">${value}</div>`;
  const button = s.receipts ? { text: "Write to us", href: `mailto:${ask}` } : { text: "Get a free consultation", href: `${site}/#consultation` };
  const icons = (["linkedin", "instagram", "facebook"] as const).map((n, i) => `<td style="padding:0 0 0 ${i ? 9 : 0}px"><a href="${socials[n]}">${img(n, { linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" }[n])}</a></td>`).join("");
  const table = `cellpadding="0" cellspacing="0" border="0" role="presentation"`;
  // Side by side on a computer, below each other on a phone. No media queries, because Gmail drops them.
  const pair = (left: string, right: string, [l, r]: [number, number], top: number) => `<tr><td style="font-size:0;padding:${top}px 0 0"><div style="display:inline-block;width:100%;max-width:${l}px;vertical-align:middle;padding:0 0 14px">${left}</div><div style="display:inline-block;width:100%;max-width:${r}px;vertical-align:middle;padding:0 0 14px">${right}</div></td></tr>`;
  // She gets a third of the width at most, so she is smaller on a phone. Her feet stand on the line.
  const [aw, ah] = signaturePictures.amber;
  const dog = amber ? `<td width="28%" align="right" valign="bottom" style="padding:0 6px 0 8px;font-size:0;line-height:0"><img src="${src("amber")}" width="${aw}" alt="Amber, the dog of the team" style="display:block;border:0;width:100%;max-width:${aw}px;height:auto;max-height:${ah}px;margin:0 0 0 auto"></td>` : "";
  return `<table ${table} width="600" style="width:100%;max-width:600px;margin:${regards ? 28 : 14}px 0 0;border-collapse:collapse">
<tr><td><table ${table} width="100%"><tr><td valign="bottom" style="padding:0 0 18px">${regards ? `<div style="${font}font-size:15px;line-height:22px;color:#04202f">Best regards,</div>` : ""}<div style="${font}font-size:28px;line-height:36px;font-weight:bold;letter-spacing:-.7px;color:#04202f;padding:2px 0 10px">${safe(s.title)}</div>${row(link(`mailto:${s.mail}`, s.mail))}${row(link(`tel:${s.phone.replace(/[^\d+]/g, "")}`, s.phone))}${row(office.join("<br>"), "#5d676d")}${row(link(site, "www.griffitystudios.com"))}</td>${dog}</tr></table></td></tr>
<tr><td style="padding:0"><div style="height:2px;line-height:2px;font-size:0;background:#dba039">&nbsp;</div></td></tr>
${pair(`<table ${table}><tr><td bgcolor="#dba039" style="border-radius:10px"><a href="${button.href}" style="display:inline-block;padding:13px 24px;${font}font-size:14px;line-height:20px;font-weight:bold;color:#04202f;text-decoration:none">${button.text}</a></td></tr></table>`, img("awards", "Best Custom Software Development, Best Graphic Design and Best Branding Company, Nepal 2026"), [325, 270], 20)}
${pair(img("wordmark", "GRIFFITYSTUDIOS"), `<table ${table}><tr>${icons}</tr></table>`, [494, 104], 2)}
<tr><td style="${font}font-size:11px;line-height:17px;color:#6f7c84;padding:0">${note(s)}</td></tr>
</table>`;
}
export const signatureText = (s: Sign, { regards = true }: SignLook = {}) => `${regards ? "Best regards,\n" : ""}${s.title}\n${s.mail} | ${s.phone}\n${office.join(", ")}\nwww.griffitystudios.com${s.receipts ? "" : `\nGet a free consultation: ${site}/#consultation`}\n\n${note(s)}`;
