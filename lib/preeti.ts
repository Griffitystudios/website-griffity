// Text typed in the old Preeti font looks like random English letters. This turns it into real Nepali letters (Unicode).

const keys: Record<string, string> = {
  a: "ब", b: "द", c: "अ", d: "म", e: "भ", f: "ा", g: "न", h: "ज", i: "ष्", j: "व", k: "प", l: "ि", n: "ल", o: "य", p: "उ", q: "त्र", r: "च", s: "क", t: "त", u: "ग", v: "ख", w: "ध", x: "ह", y: "थ", z: "श",
  A: "ब्", B: "द्य", C: "ऋ", D: "म्", E: "भ्", F: "ँ", G: "न्", H: "ज्", I: "क्ष्", J: "व्", K: "प्", L: "ी", M: "ः", N: "ल्", O: "इ", P: "ए", Q: "त्त", R: "च्", S: "क्", T: "त्", U: "ग्", V: "ख्", W: "ध्", X: "ह्", Y: "थ्", Z: "श्",
  "0": "ण्", "1": "ज्ञ", "2": "द्द", "3": "घ", "4": "द्ध", "5": "छ", "6": "ट", "7": "ठ", "8": "ड", "9": "ढ",
  "!": "१", "@": "२", "#": "३", $: "४", "%": "५", "^": "६", "&": "७", "*": "८", "(": "९", ")": "०",
  "-": "(", _: ")", "+": "ं", "=": ".", "[": "ृ", "]": "े", "}": "ै", "\\": "्", "|": "्र", ";": "स", ":": "स्", "'": "ु", '"': "ू", ",": ",", ".": "।", "/": "र", "<": "?", ">": "श्र", "?": "रु", "`": "ञ", "~": "ञ्",
  "¡": "ज्ञ्", "¢": "द्घ", "£": "घ्", "¤": "झ्", "¥": "र्\u200d", "§": "ट्ट", "©": "र", "ª": "ङ", "«": "्र", "°": "ङ्ढ", "±": "+", "´": "झ", "¶": "ठ्ठ", "¿": "रू", "‰": "झ्", "•": "ड्ड", "…": "‘", "›": "द्र", "‹": "ङ्घ", "„": "ध्र", "ˆ": "फ्", "˜": "ऽ",
  "Å": "हृ", "Æ": "”", "æ": "“", "Ë": "ङ्ग", "Ì": "न्न", "Í": "ङ्क", "Î": "ङ्ख", "Ö": "=", "Ø": "्य", "Ù": ";", "Ú": "’", "Û": "!", "Ü": "%", "Ý": "ट्ठ", "ß": "द्म", "å": "द्व", "ç": "ॐ", "÷": "/", "×": "×",
};
const sign = "[\u093e-\u094c\u0901-\u0903]", letter = "[\u0905-\u0939]";
const cluster = `(?:${letter}\u094d)*${letter}`;

export function preetiToUnicode(text: string): string {
  let t = "";
  for (const c of text) t += c === "{" ? "\ue000" : c === "m" ? "\ue001" : (keys[c] ?? c);
  // A half letter with the upright line is a whole letter
  t = t.replace(/\u094d(\u093f?)\u093e/g, "$1");
  // The hook that turns one letter into another
  t = t.replace(/त्र\ue001/g, "क्र").replace(/त्त\ue001/g, "क्त").replace(/प(\u094d?[^\ue001]?)\ue001/g, "फ$1").replace(/उ(.?)\ue001/g, "ऊ$1").replace(/भ(.?)\ue001/g, "झ$1").replace(/\ue001/g, "");
  // The short i is typed before its letter, but belongs after it
  t = t.replace(new RegExp(`\u093f(${cluster})`, "g"), "$1\u093f");
  // The r on top is typed after its letter, but belongs before it
  t = t.replace(/इ\ue000/g, "ई").replace(new RegExp(`(${cluster})(${sign}*)\ue000(${sign}*)`, "g"), "र्$1$2$3").replace(/\ue000/g, "र्");
  t = t.replace(/अ\u093e\u0947|अ\u0947\u093e/g, "ओ").replace(/अ\u093e\u0948|अ\u0948\u093e/g, "औ").replace(/अ\u093e/g, "आ").replace(/ए\u0947/g, "ऐ");
  t = t.replace(/\u093e\u0947|\u0947\u093e/g, "\u094b").replace(/\u093e\u0948|\u0948\u093e/g, "\u094c");
  // Dots and moons come last, and never twice
  return t.replace(/([\u0901\u0902])([\u093e-\u094c]+)/g, "$2$1").replace(/([\u093e-\u094c\u0901\u0902])\1+/g, "$1");
}
/** Preeti has no Nepali letters in it, so text that already has some is left alone */
export const looksLikePreeti = (text: string) => !/[\u0900-\u097f]/.test(text) && /[a-zA-Z][\]\[{}\\|;/]|[\]\[{}\\|/][a-zA-Z]/.test(text);
