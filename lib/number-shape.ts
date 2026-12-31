/** What a number on a project page looks like. The value is what people typed: "100%", "360°", "0", "3x", "24", "4 weeks", "10k+". */
export type Shape =
  | { kind: "fill"; part: number } // a circle that fills up
  | { kind: "turn"; part: number } // a dial that goes round
  | { kind: "empty" }
  | { kind: "times"; n: number } // circles that get bigger
  | { kind: "grow"; from: number } // before and after, by area
  | { kind: "dots"; n: number } // one dot for each
  | { kind: "many" }
  | { kind: "ring" }; // everything else

export function shapeOf(value: string): Shape {
  const v = value.trim();
  const n = parseFloat(v.replace(/^[+×x]\s*/i, "").replace(/,/g, ""));
  if (/^24\s*\/\s*7$/.test(v)) return { kind: "turn", part: 1 };
  if (Number.isNaN(n) || /^[-−–]/.test(v)) return { kind: "ring" };
  if (/^\+?[\d.,]+\s*%\+?$/.test(v)) return n === 0 ? { kind: "empty" } : v[0] === "+" ? { kind: "grow", from: 1 / (1 + n / 100) } : n > 100 ? { kind: "grow", from: 100 / n } : { kind: "fill", part: n / 100 };
  if (/^[\d.]+\s*[°º]$/.test(v) && n <= 360) return n === 0 ? { kind: "empty" } : { kind: "turn", part: n / 360 };
  if (/^0(\s.*)?$/.test(v)) return { kind: "empty" };
  if (/^([\d.]+\s*[x×]|[x×]\s*[\d.]+)\+?$/i.test(v)) return n > 1 ? (Number.isInteger(n) && n <= 6 ? { kind: "times", n } : { kind: "grow", from: 1 / n }) : { kind: "ring" };
  if (/^\d{1,3}\+?(\s+\S.*)?$/.test(v) && n <= 100) return { kind: "dots", n };
  if (/^(19|20)\d\d$/.test(v)) return { kind: "ring" }; // a year
  return /^[\d.,]+\s*(k|m|lakh)?\s*\+?(\s+\S.*)?$/i.test(v) ? { kind: "many" } : { kind: "ring" };
}
