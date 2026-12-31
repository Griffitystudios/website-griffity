export type Click = "call" | "email" | "whatsapp";
export const dayOf = (time: number) => new Date(time).toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });

const names: [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$|^com\.google\./, "Google"], [/(^|\.)bing\.com$/, "Bing"], [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"], [/(^|\.)(search\.)?yahoo\.[a-z.]+$/, "Yahoo"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$|^com\.facebook\./, "Facebook"], [/(^|\.)instagram\.com$|^com\.instagram\./, "Instagram"], [/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$|^com\.linkedin\./, "LinkedIn"], [/(^|\.)tiktok\.com$/, "TikTok"], [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"], [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "X"], [/(^|\.)(wa\.me|whatsapp\.com)$/, "WhatsApp"], [/(^|\.)threads\.(net|com)$/, "Threads"], [/(^|\.)pinterest\.[a-z.]+$/, "Pinterest"], [/(^|\.)behance\.net$/, "Behance"], [/(^|\.)clutch\.co$/, "Clutch"], [/(^|\.)techbehemoths\.com$/, "TechBehemoths"],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, "ChatGPT"], [/(^|\.)perplexity\.ai$/, "Perplexity"], [/(^|\.)claude\.ai$/, "Claude"], [/(^|\.)copilot\.microsoft\.com$/, "Copilot"],
  [/^mail\.|(^|\.)outlook\.(live|office)\.com$/, "Email"],
];
/** "Google", "Facebook" or the name of the website. Empty when the visitor was already here, or typed the address. */
export function sourceOf(from: string, tag: string, own: string) {
  if (tag) { const t = tag.toLowerCase(); return names.find(([, n]) => n.toLowerCase() === t)?.[1] ?? { fb: "Facebook", ig: "Instagram", newsletter: "Email", mail: "Email" }[t] ?? tag; }
  if (!from) return "";
  let host = "";
  try { host = new URL(from).hostname.toLowerCase(); } catch { return ""; }
  if (!host || host === own.split(":")[0] || /(^|\.)griffitystudios\.com$/.test(host)) return "";
  // gemini and mail are parts of Google, but mean something else
  if (/^gemini\.google\./.test(host)) return "Gemini";
  if (/^mail\./.test(host)) return "Email";
  return names.find(([test]) => test.test(host))?.[1] ?? host.replace(/^www\./, "");
}
