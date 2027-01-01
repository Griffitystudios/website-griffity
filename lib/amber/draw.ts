import "server-only";
import a from "./parts.json";
import type { FestivalKey } from "@/lib/festivals/dates";

// Amber, the dog of the team, as drawn in Figma. Every pose is made here, so a festival can dress her in all of them.
// She sits on 101.5,254. Her own measures are 203 wide and 262 high.

const serious = a.face.replace(/<path d="M89\.8 100\.9[^>]*>|<path d="M94\.3 106\.1[^>]*>|<path d="M101\.6 107\.5[^>]*>/g, "");
const rot = (t: number, x: number, y: number, b: string) => `<g transform="rotate(${t} ${x} ${y})">${b}</g>`;
const closed = `<path d="M78 76Q85.800 82 93.600 76M109.600 76Q117.400 82 125.200 76" stroke="#b98556" stroke-width="3.2" stroke-linecap="round"/>`;
const brows = `<path d="M79 63L91 57M124 63L112 57" stroke="#8a5a3a" stroke-width="3" stroke-linecap="round"/>`;
const headset = `<path d="M58 78C56 20 147 20 145 78" stroke="#167a8b" stroke-width="7.5" stroke-linecap="round"/><path d="M58 78C56 20 147 20 145 78" stroke="#1f9bb0" stroke-width="5" stroke-linecap="round"/><rect x="50" y="68" width="15" height="26" rx="7" fill="#1f9bb0"/><rect x="138" y="68" width="15" height="26" rx="7" fill="#1f9bb0"/><rect x="53.500" y="73" width="4" height="16" rx="2" fill="#f4e58c"/><rect x="145.500" y="73" width="4" height="16" rx="2" fill="#f4e58c"/><path d="M58 93C58 109 68 114 80 112" stroke="#1f9bb0" stroke-width="3.600" stroke-linecap="round"/><rect x="77" y="107" width="12" height="8.500" rx="4.200" fill="#f4e58c"/>`;
const sheet = (w: number, h: number) => `<rect x="1.5" y="2" width="${w}" height="${h}" rx="3" fill="#cbd6da"/><rect width="${w}" height="${h}" rx="3" fill="#fff" stroke="#cbd6da"/>`;
const lines = (x: number, y: number, w: number, n: number) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * 6.2}H${x + (i === n - 1 ? w * 0.6 : w)}" stroke="#c3ced3" stroke-width="2.2" stroke-linecap="round"/>`).join("");
const inMouth = (w: number, b: string, t = -5) => `<g transform="rotate(${t} 101.5 104) translate(${101.5 - w / 2} 101)">${b}</g>`;
const heart = (x: number, y: number, s: number, c = "#dba039") => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 7C-12 -1 -7 -11 0 -5C7 -11 12 -1 0 7Z" fill="${c}"/>`;
const tick = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dba039"/><path d="M${x - r * 0.45} ${y}l${r * 0.33} ${r * 0.36}l${r * 0.6} ${-r * 0.68}" stroke="#fff" stroke-width="${r * 0.24}" stroke-linecap="round" stroke-linejoin="round"/>`;
const envelope = `<rect x="1" y="2" width="63" height="41" rx="4" fill="#cbd6da"/><rect width="63" height="41" rx="4" fill="#fff"/><path d="M1 2L31.500 25L62 2" stroke="#b9c7cd" stroke-width="2.200" stroke-linejoin="round"/>`;
const paws = (y = 140) => `<ellipse cx="65.500" cy="${y}" rx="18" ry="11.400" fill="#3b3843"/><ellipse cx="137.500" cy="${y}" rx="18" ry="11.400" fill="#3b3843"/><path d="M60 ${y + 1}V${y + 9}M71 ${y + 1}V${y + 9}M132 ${y + 1}V${y + 9}M143 ${y + 1}V${y + 9}" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/>`;
const arm = (x1: number, y1: number, x2: number, y2: number) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#b5622b" stroke-width="30" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#26242b" stroke-width="26" stroke-linecap="round"/><ellipse cx="${x2}" cy="${y2}" rx="17" ry="15" fill="#3b3843"/><path d="M${x2 - 5} ${y2 - 9}v-5M${x2 + 5} ${y2 - 9}v-5" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/>`;
const garland = (c1: string, c2: string, from = [63, 128], low = 244, to = [140, 128], n = 17) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), x = (1 - t) ** 2 * from[0] + 2 * t * (1 - t) * 101.5 + t * t * to[0], y = (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * (low + 22) + t * t * to[1]; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.600" fill="${i % 2 ? c2 : c1}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.600" fill="#00000022"/>`; }).join("");
const tika = (c = "#c8322b") => `<path d="M96 50C96 44 107 44 107 50C108 57 105 62 101.500 62C98 62 95 57 96 50Z" fill="${c}"/><circle cx="99.500" cy="52" r="1.300" fill="#fff"/><circle cx="103.500" cy="55" r="1.300" fill="#fff"/><circle cx="101" cy="58.500" r="1.100" fill="#fff"/>`;
const jamara = `<g stroke="#b9c93f" stroke-width="2.600" stroke-linecap="round"><path d="M140 52C146 38 148 28 147 16"/><path d="M142 53C150 41 156 33 160 24"/><path d="M138 52C140 38 138 28 134 20"/><path d="M144 55C154 47 162 43 170 40"/></g>`;
const splash = (x: number, y: number, r: number, c: string) => `<g fill="${c}"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r}" cy="${y - r * 0.5}" r="${r * 0.55}"/><circle cx="${x - r * 0.9}" cy="${y + r * 0.6}" r="${r * 0.5}"/><circle cx="${x + r * 0.5}" cy="${y + r * 1.15}" r="${r * 0.32}"/><circle cx="${x - r * 1.5}" cy="${y - r * 0.5}" r="${r * 0.2}"/><circle cx="${x + r * 1.7}" cy="${y + r * 0.4}" r="${r * 0.22}"/></g>`;
const cake = `<ellipse cx="0" cy="1" rx="36" ry="5" fill="#00000022"/><rect x="-31" y="-26" width="62" height="26" rx="5" fill="#f3e6cf"/><path d="M-31 -21C-31 -26 -28 -28 -25 -28H25C28 -28 31 -26 31 -21V-17C27 -11 23 -11 20 -17C16 -10 11 -10 8 -17C4 -11 -2 -11 -5 -17C-9 -10 -14 -10 -17 -17C-21 -11 -27 -11 -31 -17Z" fill="#dba039"/><path d="M-14 -28V-42M0 -28V-44M14 -28V-42" stroke="#1f9bb0" stroke-width="4"/><path d="M-14 -44c-3-4-1-6 0-9c1 3 3 5 0 9M0 -46c-3-4-1-6 0-9c1 3 3 5 0 9M14 -44c-3-4-1-6 0-9c1 3 3 5 0 9" fill="#f2b33d"/>`;
const folder = `<path d="M0 6C0 3 2 1 5 1H24L30 8H62C65 8 67 10 67 13V46H0Z" fill="#b9832a"/><path d="M-4 18H71L65 47C64 49 63 50 61 50H6C4 50 3 49 2 47Z" fill="#dba039"/>`;
const at = (x: number, y: number, b: string, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;
const cut = (b: string, y = 139) => `<clipPath id="ID"><path d="M-20 -20H240V${y}H-20Z"/></clipPath><g clip-path="url(#ID)">${b}</g>`;
const bust = a.body + a.harness + a.collar + a.bow;
const z = `<path d="M150 46H162L150 60H162" stroke="#dba039" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><path d="M168 24H184L168 42H184" stroke="#dba039" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

// ----- What she wears -----

const P = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const L = (d: string, c: string, w: number) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const O = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const scarf = (c: string, d: string) => P("M118 138L136 132L142 184L122 188Z", c) + L("M121 158L139 154M122 170L140.500 166", d, 4) + P("M64 122C88 140 115 140 139 122L142 137C117 156 86 156 61 137Z", c) + L("M78 133L75 147M94 139L93 152M110 139L111 152M126 133L129 146", d, 4);
const bandana = (c: string, d: string) => P("M62 121C88 139 115 139 141 121L143 131C128 142 116 150 101.500 168C87 150 75 142 60 131Z", c) + O(84, 141, 2.6, d) + O(101.5, 148, 2.6, d) + O(119, 141, 2.6, d);
const strip = (d: string) => `<path d="${d}" stroke="#d8c99a" stroke-width="17.500"/><path d="${d}" stroke="#fbf6e6" stroke-width="15"/>`;
const khada = strip("M69 127C73 150 81 168 82 212") + strip("M134 127C130 150 122 168 121 212") + `<path d="M75 200H89M75 205H89M114 200H128M114 205H128" stroke="#d8c99a" stroke-width="1.600"/><path d="M76 213v6M80 213v6M84 213v6M88 213v6M115 213v6M119 213v6M123 213v6M127 213v6" stroke="#fbf6e6" stroke-width="2"/>`;
const cone = (c: string, d: string) => `<g transform="rotate(-8 101 42)">${P("M82 44L101 2L120 44C108 50 94 50 82 44Z", c)}${P("M87.5 32L112 24.5L115 33L84.5 41Z", d)}${P("M93.5 19L105 12L108.5 19L90 27Z", d)}${O(101, 3, 6, "#f4e58c")}</g>`;
const flower = (x: number, y: number, r: number, c: string, d: string) => [0, 72, 144, 216, 288].map((t) => { const q = ((t - 90) * Math.PI) / 180; return O(+(x + Math.cos(q) * r * 0.75).toFixed(1), +(y + Math.sin(q) * r * 0.75).toFixed(1), +(r * 0.62).toFixed(1), c); }).join("") + O(x, y, +(r * 0.42).toFixed(1), d);
const leaf = (x: number, y: number, turn: number, c: string, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${P("M0 0C-9 -6 -9 -18 0 -25C9 -18 9 -6 0 0Z", c)}${L("M0 0V-18", "#00000033", 1.4)}</g>`;
const santa = P("M66 50C70 12 112 -8 142 22C148 30 151 38 153 46C145 37 137 35 131 39C135 43 137 47 138 51Z", "#c8322b") + `<rect x="58" y="43" width="87" height="15" rx="7.500" fill="#fff"/>` + O(154, 50, 9, "#fff");
const topi = P("M68 51C69 30 78 15 94 11L129 19C137 27 137 40 136 51C114 60 90 60 68 51Z", "#b3262e") + L("M73 40L80 31L87 40L94 31L101 40L108 31L115 40L122 31L131 40", "#f4e58c", 3) + L("M84 24L90 18L97 24L104 18L111 24L118 19L125 25", "#fff", 2.6) + P("M68 51C69 47 69 45 70 43C92 52 113 52 136 43V51C114 60 90 60 68 51Z", "#1c1a20") + L("M76 50L83 52.500M92 54.500L100 55M109 55L117 54M125 52L131 50", "#f4e58c", 2.4);
const witch = P("M74 46C84 24 92 2 116 -18C117 -6 112 6 129 46Z", "#4a3673") + P("M76 42L79 33C94 40 111 40 124.500 34L127.500 42C110 50 92 50 76 42Z", "#e8801f") + `<ellipse cx="101.500" cy="47" rx="52" ry="8.500" fill="#35264f"/>`;
const hearts = L("M70 47C84 36 119 36 133 47", "#c8322b", 5) + L("M84 40L78 20M119 40L125 20", "#c8322b", 3) + heart(77, 12, 1.5, "#e8456b") + heart(126, 12, 1.5, "#e8456b");
const bunny = P("M80 44C64 18 62 -20 76 -23C91 -24 95 14 93 41Z", "#fff") + P("M82 38C72 16 70 -10 77 -13C86 -13 89 14 88 36Z", "#f2a7b8") + P("M123 44C139 18 141 -20 127 -23C112 -24 108 14 110 41Z", "#fff") + P("M121 38C131 16 133 -10 126 -13C117 -13 114 14 115 36Z", "#f2a7b8") + L("M70 48C84 38 119 38 133 48", "#fff", 6);
const crown = ([[68, 54, -50, "#c8502b"], [78, 49, -32, "#e8871e"], [90, 46, -14, "#dba039"], [101.5, 45, 0, "#c8322b"], [113, 46, 14, "#e8871e"], [125, 49, 32, "#dba039"], [135, 54, 50, "#c8502b"]] as [number, number, number, string][]).map((l) => leaf(...l)).join("");
const mimosa = L("M134 58C142 46 148 36 150 20M141 48C150 44 156 40 162 34", "#5b8f3c", 2.6) + [[150, 16, 6], [143, 24, 5], [156, 24, 5.5], [147, 33, 5], [163, 31, 5.5], [155, 39, 5], [138, 40, 4.5], [166, 41, 4]].map(([x, y, r]) => O(x, y, r, "#f4d03f")).join("");
const sprout = L("M101.500 43C101 32 102 24 101.500 14", "#5b9f45", 4) + leaf(101, 20, -62, "#6fb552", 1.15) + leaf(102, 17, 58, "#8acb63", 1.15);
const beanie = P("M66 50C65 22 84 8 101.500 8C119 8 138 22 137 50Z", "#8a3b2e") + L("M84 42C83 30 86 20 91 13M101.500 42V11M119 42C120 30 117 20 112 13", "#6f2c22", 3) + `<rect x="60" y="42" width="83" height="16" rx="8" fill="#e6cfa3"/>` + O(101.5, 6, 9.5, "#e6cfa3");
const lotus = P("M101 46C84 44 74 34 74 24C86 26 96 34 101 46Z", "#f2a7c3") + P("M102 46C119 44 129 34 129 24C117 26 107 34 102 46Z", "#f2a7c3") + P("M101.500 47C90 38 90 20 101.500 10C113 20 113 38 101.500 47Z", "#fbd5e2");
const redEnvelope = `<g transform="rotate(-5 101 104) translate(80 101)"><rect width="42" height="56" rx="4" fill="#d7332b"/><path d="M0 4C0 2 2 0 4 0H38C40 0 42 2 42 4L21 20Z" fill="#b3241e"/><circle cx="21" cy="26" r="8" fill="#f2c14e"/><rect x="18" y="23" width="6" height="6" fill="#d7332b"/></g>`;

/** `neck` lies over the harness, `head` moves with the head. Nothing for Eid: many families keep dogs away from prayer. */
type Outfit = { neck: string; head: string; /** Only when her mouth is free */ mouth?: string };
const outfits: Partial<Record<FestivalKey, Outfit>> = {
  dashain: { neck: garland("#c8322b", "#dba039"), head: tika() + jamara },
  tihar: { neck: garland("#e8871e", "#f2b33d"), head: tika() + `<path d="M92 64H111" stroke="#f2b33d" stroke-width="2.400" stroke-linecap="round"/>` },
  /** Her own day, as in Figma: the same garland and tika, with her bowl beside her */
  kukur: { neck: garland("#e8871e", "#f2b33d"), head: tika() + `<path d="M92 64H111" stroke="#f2b33d" stroke-width="2.400" stroke-linecap="round"/>` },
  teej: { neck: garland("#2f9e5b", "#c8322b"), head: tika() + flower(140, 48, 13, "#d6335a", "#f4e58c") },
  indra: { neck: garland("#c8322b", "#ffffff"), head: tika() },
  chhath: { neck: garland("#e8871e", "#f2b33d"), head: L("M101.500 46V63", "#f0701e", 5.5) },
  holi: { neck: splash(78, 196, 12, "#e0457b") + splash(132, 178, 10, "#3aa6d0") + splash(118, 228, 8, "#7ac143") + splash(68, 232, 7, "#f2b33d"), head: splash(108, 50, 7, "#f2b33d") + splash(74, 90, 6, "#3aa6d0") + splash(55, 106, 7, "#7ac143") + splash(147, 100, 8, "#e0457b") },
  baisakh: { neck: garland("#d6335a", "#f4e58c"), head: topi },
  maghe: { neck: scarf("#8a3b2e", "#e6cfa3"), head: beanie },
  lhosar: { neck: khada, head: "" },
  buddha: { neck: khada, head: lotus },
  lunar: { neck: scarf("#d7332b", "#f2c14e"), head: "", mouth: redEnvelope },
  christmas: { neck: scarf("#c8322b", "#ffffff"), head: santa },
  newyear: { neck: "", head: cone("#1f9bb0", "#dba039") },
  halloween: { neck: scarf("#e8801f", "#35264f"), head: witch },
  valentine: { neck: scarf("#e8456b", "#ffc9d5"), head: hearts },
  easter: { neck: bandana("#8fc7e8", "#ffffff"), head: bunny },
  thanks: { neck: scarf("#a8522b", "#dba039"), head: crown },
  women: { neck: scarf("#7b4aa0", "#f4d03f"), head: mimosa },
  earth: { neck: bandana("#4f9a4a", "#cfe8a8"), head: sprout },
  anniversary: { neck: "", head: cone("#c8453b", "#dba039") },
};
const none: Outfit = { neck: "", head: "" };

// ----- Poses -----

type Head = { face?: string; eyes?: string; on?: string; thing?: string; tilt?: number };
const head = ({ face = a.face, eyes = a.eyes, on = "", thing = "", tilt = 0 }: Head = {}) => rot(tilt, 101.5, 112, face + on + eyes + a.dots + a.left + a.right + thing);
const body = (o: Outfit, tag = a.tag) => a.tail + a.body + a.back + a.front + a.harness + a.collar + a.bow + o.neck + tag;
/** High enough for every hat. The screens hide the empty part above her (components/site/amber.tsx). */
const SITS = "20 -30 176 290";
const poses: Record<string, (o: Outfit) => [box: string, drawing: string]> = {
  headset: () => ["37 21 129 129", bust + head({ thing: headset })],
  bar: () => ["29 20 145 118", bust + head({ thing: headset })],
  calls: () => ["24 20 156 132", cut(bust + head({ thing: headset })) + paws()],
  nap: () => ["8 20 262 158", `<path d="M214 168C246 172 266 158 262 138C260 130 254 126 250 128C252 140 240 150 212 148Z" fill="#b5622b"/><path d="M214 165C244 169 262 156 258.500 138C257 131 253 129 250 131C251 142 240 152 212 150Z" fill="#26242b"/><path d="M84 172C76 120 110 78 164 80C214 82 240 120 234 172Z" fill="#b5622b"/><path d="M84 172C76 123 110 82 163 83C211 85 236 121 231 172Z" fill="#26242b"/><path d="M186 172C172 150 182 122 206 120C226 122 236 146 231 172Z" fill="#161419"/><ellipse cx="196" cy="168" rx="23" ry="8" fill="#3b3843"/><ellipse cx="101" cy="148" rx="46" ry="25" fill="#26242b"/>` + at(0, 29, a.collar + a.bow + head({ face: serious, eyes: closed })) + `<ellipse cx="84" cy="167" rx="21" ry="9.500" fill="#3b3843"/><ellipse cx="122" cy="167" rx="21" ry="9.500" fill="#3b3843"/><path d="M79 167V174M89 167V174M117 167V174M127 167V174" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/>` + at(26, 2, z)],
  sorry: () => ["22 24 160 122", cut(bust + head({ tilt: 11, on: brows, thing: inMouth(63, envelope + `<circle cx="31.500" cy="25" r="9" fill="#c8453b"/><path d="M31.500 20.500V25.500" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><circle cx="31.500" cy="29.300" r="1.500" fill="#fff"/>`, -4) }), 146)],
  sits: (o) => [SITS, body(o) + head({ thing: o.head + (o.mouth ?? "") })],
  folder: (o) => [SITS, body(o, "") + head({ face: serious, tilt: -5, thing: o.head }) + at(68, 188, folder)],
  look: () => ["24 26 156 126", cut(bust + head()) + paws()],
  hide: () => ["24 26 156 113", cut(bust + head({ eyes: "" }) + arm(60, 150, 84, 76) + arm(143, 150, 119, 76))],
  peek: () => ["24 26 156 113", cut(bust + head() + arm(60, 150, 84, 76) + arm(147, 156, 139, 104))],
  paid: (o) => [SITS, body(o) + head({ thing: o.head + inMouth(48, sheet(48, 54) + lines(8, 11, 32, 3) + tick(35, 39, 9)) })],
  done: (o) => [SITS, body(o) + head({ thing: o.head }) + at(168, 54, tick(0, 0, 19))],
  birthday: () => ["0 -10 250 270", body(none) + head({ thing: cone("#c8453b", "#dba039") }) + at(206, 254, cake)],
  hello: (o) => [SITS.replace("176", "200"), body(o) + `<path d="M134 166L172 128" stroke="#b5622b" stroke-width="27" stroke-linecap="round"/><path d="M134 166L172 128" stroke="#26242b" stroke-width="23" stroke-linecap="round"/><circle cx="174" cy="126" r="14.500" fill="#3b3843"/><path d="M170 120v-5M178 120v-5" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/><path d="M194 112C199 117 201 123 200 130M190 104C194 105 198 107 201 110" stroke="#dba039" stroke-width="3" stroke-linecap="round"/>` + head({ tilt: -4, thing: o.head })],
  thanks: (o) => [SITS, body(o) + head({ thing: o.head + inMouth(48, sheet(48, 54) + lines(8, 11, 32, 2) + heart(24, 36, 1.35)) })],
  letter: (o) => [SITS, body(o) + head({ thing: o.head + inMouth(63, envelope + `<circle cx="31.500" cy="24" r="6.500" fill="#dba039"/>`, -6) })],
  invoice: () => ["20 30 176 230", body(none) + head({ thing: inMouth(48, sheet(48, 58) + `<rect x="7" y="8" width="16" height="6" rx="1.500" fill="#dba039"/>` + lines(7, 22, 34, 3) + `<rect x="26" y="44" width="16" height="7" rx="1.500" fill="#04202f"/>`) })],
  mail: () => ["20 30 176 230", body(none) + head({ thing: inMouth(63, envelope + `<circle cx="31.500" cy="24" r="6.500" fill="#dba039"/>`, -6) })],
};

export const hasPose = (name: string) => Object.hasOwn(poses, name);
/** One pose as an SVG file, dressed for a festival */
export function amberSvg(name: string, festival?: FestivalKey | null) {
  const [box, drawing] = poses[name]((festival && outfits[festival]) || none), [, , w, h] = box.split(" ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}" fill="none">${drawing.replaceAll("ID", "cut")}</svg>`;
}

/** Her pieces one by one, for the places where they move. Null when she stays at home that day. Without a festival she wears only her harness. */
export type Pieces = Record<"tail" | "body" | "neck" | "tag" | "face" | "eyes" | "left" | "right" | "dots" | "head", string>;
export function amberPieces(festival?: FestivalKey): Pieces | null {
  const o = festival ? outfits[festival] : none;
  return o ? { tail: a.tail, body: a.body + a.back + a.front + a.harness + a.collar + a.bow, neck: o.neck, tag: a.tag, face: a.face, eyes: a.eyes, dots: a.dots, left: a.left, right: a.right, head: o.head + (o.mouth ?? "") } : null;
}
