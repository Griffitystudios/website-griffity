import { socials } from "@/content/start/site";

// The signature under every email, as designed in Figma ("Email signatures: normal, person, department"). Email apps only understand
// tables and styles inside the tags. They change the colours of text in dark mode but never a picture, so everything with a
// background of its own is a picture. That way one signature works in light and dark.

export type Sign = { title: string; mail: string; phone: string; /** Automatic emails lead to info@ instead of the consultation */ receipts?: boolean };
export type SignLook = { /** Not in emails that have her at the top already */ amber?: boolean; /** Not when the email itself ends with it */ regards?: boolean };
/** Pictures in public/images/signature, with the size they are shown at on a computer. They are drawn three times larger. */
export const signaturePictures = { consultation: [294, 118], "consultation-plain": [294, 118], write: [294, 118], "round-linkedin": [26, 26], "round-instagram": [26, 26], "round-facebook": [26, 26] } as const;
export type SignaturePicture = keyof typeof signaturePictures;

const site = "https://www.griffitystudios.com";
const address = ["Shovahiti, Mahalaxmisthan, Lalitpur,", "44600 Bagmati Province, Nepal"];
const ask = "info@griffitystudios.com";
const note = (s: Sign) => (s.receipts ? `This email was sent automatically. Please write to ${ask} instead of replying.` : "The content of this email is confidential and intended for the recipient specified in message only. It is strictly forbidden to share any part of this message with any third party, without a written consent of the sender. If you received this message by mistake, please reply to this message and follow with its deletion.");
const safe = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** The company itself signs without “Best regards” and without a name */
const plain = (s: Sign) => s.title === "Griffity Studios";
/** Does the text end with “Best regards,” or “Kind regards, Ram”? Then the signature does not say it again. */
export const hasRegards = (text: string) => /\bregards\b[,.!]?[^\n]{0,40}(\n[^\n]{0,40}){0,3}$/i.test(text.trim());
const box = (s: Sign, amber: boolean): { picture: SignaturePicture; href: string; alt: string } => (s.receipts
  ? { picture: "write", href: `mailto:${ask}`, alt: "Any question? We are here to help. Write to us" }
  : { picture: amber ? "consultation" : "consultation-plain", href: socials.whatsapp, alt: "Let creativity grow your business. Get a free consultation" });
/** The pictures this signature needs */
export const picturesOf = (s: Sign, { amber = true }: SignLook = {}): SignaturePicture[] => [box(s, amber).picture, "round-linkedin", "round-instagram", "round-facebook"];

/** `src` gives the address of each picture: inside the email, or on the website */
export function signatureHtml(s: Sign, src: (picture: SignaturePicture) => string, { amber = true, regards = true }: SignLook = {}) {
  const font = "font-family:Arial,Helvetica,sans-serif;", ink = "#04202f";
  const table = `cellpadding="0" cellspacing="0" border="0" role="presentation"`;
  const link = (href: string, text: string) => `<a href="${href}" style="color:${ink};text-decoration:none">${safe(text)}</a>`;
  const row = (value: string, more = "") => `<div style="${font}font-size:14px;line-height:21px;color:${ink};${more}">${value}</div>`;
  const label = (text: string, top = 7) => row(`<b>${text}</b>`, top ? `padding:${top}px 0 0` : "");
  const mail = link(`mailto:${s.mail}`, s.mail), phone = link(`tel:${s.phone.replace(/[^\d+]/g, "")}`, s.phone);
  const details = plain(s)
    ? label("Email:", 0) + row(mail) + label("Mobile:") + row(phone)
    : (regards ? label("Best Regards,", 0) : "") + `<div style="${font}font-size:19px;line-height:25px;font-weight:bold;color:${ink};padding:1px 0 3px">${safe(s.title)}</div>` + row(mail) + row(phone);
  const icons = (["linkedin", "instagram", "facebook"] as const).map((n, i) => `<td width="26" style="width:26px;padding:0 0 0 ${i ? 10 : 0}px"><a href="${socials[n]}"><img src="${src(`round-${n}`)}" width="26" height="26" alt="${{ linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" }[n]}" style="display:block;border:0;width:26px;height:26px"></a></td>`).join("");
  const look = box(s, amber);
  return `<table ${table} width="600" style="width:100%;max-width:600px;margin:${plain(s) || regards ? 28 : 14}px 0 0;border-collapse:collapse">
<tr><td style="padding:0 0 18px">${details}${label("Address:")}${row(address.join("<br>"), "font-size:13px;line-height:20px;color:#4b5563")}</td></tr>
<tr><td style="border-top:1px solid #cfd6da;padding:14px 0 10px"><table ${table} width="100%"><tr><td style="${font}font-size:14px;line-height:26px;font-weight:bold"><a href="${site}" style="color:#dba039;text-decoration:none">www.griffitystudios.com</a></td><td align="right"><table ${table} align="right"><tr>${icons}</tr></table></td></tr></table></td></tr>
<tr><td style="padding:0 0 12px"><a href="${look.href}"><img src="${src(look.picture)}" width="${signaturePictures[look.picture][0]}" alt="${look.alt}" style="display:block;border:0;width:100%;max-width:${signaturePictures[look.picture][0]}px;height:auto;${font}font-size:13px;line-height:18px;color:#b9832a"></a></td></tr>
<tr><td style="${font}font-size:10px;line-height:15px;color:#7c868c;padding:2px 0 0">${note(s)}</td></tr>
</table>`;
}
export const signatureText = (s: Sign, { regards = true }: SignLook = {}) => `${plain(s) ? "" : `${regards ? "Best Regards,\n" : ""}${s.title}\n`}${s.mail} | ${s.phone}\n${address.join(" ")}\nwww.griffitystudios.com${s.receipts ? "" : `\nGet a free consultation: ${socials.whatsapp}`}\n\n${note(s)}`;
