import { socials } from "@/content/start/site";

// The signature under every email, as designed in Figma ("Paper"). Email apps only understand tables and styles inside the tags.

export type Sign = { title: string; mail: string; phone: string; /** Automatic emails lead to info@ instead of the consultation */ receipts?: boolean };
/** Pictures in public/images/signature, with the size they are shown at */
export const signaturePictures = { mark: [32, 65], wordmark: [148, 16], awards: [270, 55], linkedin: [28, 28], instagram: [28, 28], facebook: [28, 28] } as const;
export type SignaturePicture = keyof typeof signaturePictures;

const site = "https://www.griffitystudios.com";
const office = ["Shovahiti, Mahalaxmisthan", "Lalitpur 44600, Nepal"];
const ask = "info@griffitystudios.com";
const note = (s: Sign) => (s.receipts ? `This email was sent automatically. Please write to ${ask} instead of replying.` : "This email is meant only for the person it was sent to. If it reached you by mistake, please tell us and delete it.");
const safe = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** `src` gives the address of each picture: inside the email, or on the website */
export function signatureHtml(s: Sign, src: (picture: SignaturePicture) => string) {
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const img = (name: SignaturePicture, alt: string) => { const [w, h] = signaturePictures[name]; return `<img src="${src(name)}" width="${w}" height="${h}" alt="${alt}" style="display:block;border:0;width:${w}px;height:${h}px">`; };
  const link = (href: string, text: string) => `<a href="${href}" style="color:#04202f;text-decoration:none">${safe(text)}</a>`;
  const cell = (label: string, value: string) => `<div style="display:inline-block;width:100%;max-width:290px;vertical-align:top;padding:0 0 14px"><div style="${font}font-size:10px;line-height:15px;font-weight:bold;letter-spacing:.3px;color:#8a5e10">${label}</div><div style="${font}font-size:14px;line-height:21px;color:#04202f">${value}</div></div>`;
  const line = (color: string, high: number, top: number, bottom: number) => `<tr><td style="padding:${top}px 0 ${bottom}px"><div style="height:${high}px;line-height:${high}px;font-size:0;background:${color}">&nbsp;</div></td></tr>`;
  const button = s.receipts ? { text: "Write to us", href: `mailto:${ask}` } : { text: "Get a free consultation", href: `${site}/#consultation` };
  const words = s.receipts ? "Do you have<br>a question?" : "Let creativity<br>grow your business";
  const icons = (["linkedin", "instagram", "facebook"] as const).map((n, i) => `<td style="padding:0 0 0 ${i ? 9 : 0}px"><a href="${socials[n]}">${img(n, { linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" }[n])}</a></td>`).join("");
  const table = `cellpadding="0" cellspacing="0" border="0" role="presentation"`;
  return `<table ${table} width="600" style="width:100%;max-width:600px;margin:28px 0 0;border-collapse:collapse">
<tr><td><table ${table} width="100%"><tr><td style="${font}font-size:28px;line-height:34px;font-weight:bold;letter-spacing:-.8px;color:#04202f">${safe(s.title)}</td><td align="right" width="40">${img("mark", "Griffity Studios")}</td></tr></table></td></tr>
${line("#d9dee1", 1, 14, 16)}
<tr><td style="font-size:0">${cell("EMAIL", link(`mailto:${s.mail}`, s.mail))}${cell("PHONE", link(`tel:${s.phone.replace(/[^\d+]/g, "")}`, s.phone))}${cell("OFFICE", office.join("<br>"))}${cell("WEBSITE", link(site, "www.griffitystudios.com"))}</td></tr>
${line("#dba039", 2, 6, 20)}
<tr><td style="font-size:0"><div style="display:inline-block;width:100%;max-width:396px;vertical-align:middle;padding:0 0 14px;${font}font-size:19px;line-height:25px;font-weight:bold;color:#04202f">${words}</div><div style="display:inline-block;vertical-align:middle;padding:0 0 14px"><table ${table}><tr><td bgcolor="#dba039" style="border-radius:10px"><a href="${button.href}" style="display:inline-block;padding:13px 24px;${font}font-size:14px;line-height:20px;font-weight:bold;color:#04202f;text-decoration:none">${button.text}</a></td></tr></table></div></td></tr>
<tr><td style="font-size:0;padding:8px 0 0"><div style="display:inline-block;width:100%;max-width:180px;vertical-align:middle;padding:0 0 14px">${img("wordmark", "GRIFFITYSTUDIOS")}</div><div style="display:inline-block;width:100%;max-width:305px;vertical-align:middle;padding:0 0 14px">${img("awards", "Best Custom Software Development, Best Graphic Design and Best Branding Company, Nepal 2026")}</div><div style="display:inline-block;vertical-align:middle;padding:0 0 14px"><table ${table}><tr>${icons}</tr></table></div></td></tr>
<tr><td style="${font}font-size:11px;line-height:17px;color:#6f7c84;padding:4px 0 0">${note(s)}</td></tr>
</table>`;
}
export const signatureText = (s: Sign) => `${s.title}\n${s.mail} | ${s.phone}\n${office.join(", ")}\nwww.griffitystudios.com${s.receipts ? "" : `\nGet a free consultation: ${site}/#consultation`}\n\n${note(s)}`;
