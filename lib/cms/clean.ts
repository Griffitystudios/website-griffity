import "server-only";
import sanitizeHtml from "sanitize-html";
import { current, extraFields, isShown, type Field } from "./schema";

export type Data = Record<string, unknown>;

/** A problem that can be shown to the person using the admin panel. */
export class Problem extends Error {}

const safeLink = (value: string) => /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(value);
const safeFile = (value: string) => /^\/(media|images|video|logos)\/[^\\]+$/.test(value) && !value.includes("..");

/** Keeps the formatting the editor can make, and drops everything else (scripts, styles, frames). */
export const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "del", "a", "ul", "ol", "li", "blockquote", "hr", "br", "code", "pre", "img", "table", "thead", "tbody", "tr", "th", "td"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt"], th: ["colspan", "rowspan"], td: ["colspan", "rowspan"], ol: ["start"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    exclusiveFilter: (frame) => frame.tag === "img" && !safeFile(frame.attribs.src ?? ""),
    transformTags: {
      h1: "h2",
      a: (tagName, { href = "" }) => {
        const attribs: Record<string, string> = { href };
        if (/^https?:/i.test(href) && !/^https?:\/\/(www\.)?griffitystudios\.com/i.test(href)) Object.assign(attribs, { target: "_blank", rel: "noopener noreferrer" });
        return { tagName, attribs };
      },
    },
  }).trim();

const words = (value: unknown, max: number, label: string) => {
  const text = typeof value === "string" ? value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim() : "";
  if (text.length > max) throw new Problem(`“${label}” is too long. The most is ${max} letters.`);
  return text;
};

/** Copies only known fields and checks each one. `strict` also checks that required fields are filled in. */
export function clean(input: unknown, fields: Field[], strict: boolean): Data {
  const from = (input && typeof input === "object" ? input : {}) as Data;
  const out: Data = {};
  for (const f of fields) {
    const value = from[f.name];
    const list = Array.isArray(value) ? value : [];
    if (list.length > (f.limit ?? 50)) throw new Problem(`“${f.label}” can have ${f.limit ?? 50} at most.`);
    switch (f.type) {
      case "switch": out[f.name] = f.on ? value !== false : value === true; break;
      case "cover": continue; // only a preview, nothing to keep
      case "pills": {
        // The look follows the logo until someone chooses one, so what is only suggested is not stored
        const chosen = f.name === "look" ? String(value ?? "") : current(from, f.name);
        out[f.name] = f.options!.includes(chosen) ? chosen : "";
        break;
      }
      case "choices": out[f.name] = f.options!.filter((o) => list.includes(o)); break;
      case "colour": out[f.name] = /^#[0-9a-f]{6}$/i.test(String(value)) ? String(value).toLowerCase() : ""; break;
      case "select": out[f.name] = f.options!.includes(String(value)) ? value : ""; break;
      case "richtext": {
        const html = words(value, 400_000, f.label);
        const result = cleanHtml(html);
        out[f.name] = result.replace(/<[^>]*>|\s|&nbsp;/g, "") || /<img/.test(result) ? result : "";
        break;
      }
      case "list": out[f.name] = list.map((v) => words(v, 400, f.label).replace(/\n+/g, " ")).filter(Boolean); break;
      case "images": out[f.name] = list.filter((v) => typeof v === "string" && safeFile(v)); break;
      case "image": case "video": out[f.name] = typeof value === "string" && safeFile(value) ? value : ""; break;
      case "group": out[f.name] = list.map((row) => clean(row, f.fields!, false)).filter((row) => Object.values(row).some(Boolean)); break;
      case "date": {
        const date = words(value, 10, f.label);
        out[f.name] = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) ? date : "";
        break;
      }
      case "url": {
        let link = words(value, 600, f.label);
        if (link && !safeLink(link)) link = `https://${link}`;
        if (/\s/.test(link)) throw new Problem(`“${f.label}” is not a correct link.`);
        out[f.name] = link;
        break;
      }
      case "email": {
        const email = words(value, 254, f.label);
        if (email && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email)) throw new Problem(`“${f.label}” is not a correct email address.`);
        out[f.name] = email;
        break;
      }
      default: {
        const text = words(value, f.max ?? 5000, f.label);
        out[f.name] = f.type === "text" ? text.replace(/\s+/g, " ") : text;
      }
    }
    const empty = Array.isArray(out[f.name]) ? !(out[f.name] as unknown[]).length : !out[f.name];
    if (strict && f.required && empty && isShown(f, { ...from, ...out })) throw new Problem(`“${f.label}” is empty. Fill it in to publish.`);
  }
  for (const name of extraFields(fields)) out[name] = /^\d{1,3}% \d{1,3}%$/.test(String(from[name])) ? from[name] : "";
  return out;
}

export const slugify = (text: string) =>
  text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90).replace(/-+$/, "");
