// Amber for ten places on the website, in the office and for clients. Used by the Figma designs (see amber-places-page.js).
const a = require("./amber.js");
const serious = a.face.replace(/<path d="M89\.8 100\.9[^>]*>|<path d="M94\.3 106\.1[^>]*>|<path d="M101\.6 107\.5[^>]*>/g, "");
const rot = (t, x, y, b) => `<g transform="rotate(${t} ${x} ${y})">${b}</g>`;
const closed = `<path d="M78 76Q85.800 82 93.600 76M109.600 76Q117.400 82 125.200 76" stroke="#b98556" stroke-width="3.2" stroke-linecap="round"/>`;
const brows = `<path d="M79 63L91 57M124 63L112 57" stroke="#8a5a3a" stroke-width="3" stroke-linecap="round"/>`;
const headset = `<path d="M58 78C56 20 147 20 145 78" stroke="#167a8b" stroke-width="7.5" stroke-linecap="round"/><path d="M58 78C56 20 147 20 145 78" stroke="#1f9bb0" stroke-width="5" stroke-linecap="round"/><rect x="50" y="68" width="15" height="26" rx="7" fill="#1f9bb0"/><rect x="138" y="68" width="15" height="26" rx="7" fill="#1f9bb0"/><rect x="53.500" y="73" width="4" height="16" rx="2" fill="#f4e58c"/><rect x="145.500" y="73" width="4" height="16" rx="2" fill="#f4e58c"/><path d="M58 93C58 109 68 114 80 112" stroke="#1f9bb0" stroke-width="3.600" stroke-linecap="round"/><rect x="77" y="107" width="12" height="8.500" rx="4.200" fill="#f4e58c"/>`;
const hat = `<g transform="rotate(-8 101 42)"><path d="M82 44L101 2L120 44C108 50 94 50 82 44Z" fill="#c8453b"/><path d="M87.500 32L112 24.500L115 33L84.500 41Z" fill="#dba039"/><path d="M93.500 19L105 12L108.500 19L90 27Z" fill="#dba039"/><circle cx="101" cy="3" r="6" fill="#f4e58c"/></g>`;
const head = ({ face = a.face, eyes = a.eyes, on = "", thing = "", tilt = 0 } = {}) => rot(tilt, 101.5, 112, face + on + eyes + a.dots + a.left + a.right + thing);
const body = a.tail + a.body + a.back + a.front + a.harness + a.collar + a.bow + a.tag;
const sheet = (w, h) => `<rect x="1.5" y="2" width="${w}" height="${h}" rx="3" fill="#cbd6da"/><rect width="${w}" height="${h}" rx="3" fill="#fff" stroke="#cbd6da"/>`;
const lines = (x, y, w, n) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * 6.2}H${x + (i === n - 1 ? w * 0.6 : w)}" stroke="#c3ced3" stroke-width="2.2" stroke-linecap="round"/>`).join("");
const inMouth = (w, b, t = -5) => `<g transform="rotate(${t} 101.5 104) translate(${101.5 - w / 2} 101)">${b}</g>`;
const heart = (x, y, s, c = "#dba039") => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 7C-12 -1 -7 -11 0 -5C7 -11 12 -1 0 7Z" fill="${c}"/>`;
const tick = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dba039"/><path d="M${x - r * 0.45} ${y}l${r * 0.33} ${r * 0.36}l${r * 0.6} ${-r * 0.68}" stroke="#fff" stroke-width="${r * 0.24}" stroke-linecap="round" stroke-linejoin="round"/>`;
const envelope = `<rect x="1" y="2" width="63" height="41" rx="4" fill="#cbd6da"/><rect width="63" height="41" rx="4" fill="#fff"/><path d="M1 2L31.500 25L62 2" stroke="#b9c7cd" stroke-width="2.200" stroke-linejoin="round"/>`;
const paws = (y = 140) => `<ellipse cx="65.500" cy="${y}" rx="18" ry="11.400" fill="#3b3843"/><ellipse cx="137.500" cy="${y}" rx="18" ry="11.400" fill="#3b3843"/><path d="M60 ${y + 1}V${y + 9}M71 ${y + 1}V${y + 9}M132 ${y + 1}V${y + 9}M143 ${y + 1}V${y + 9}" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/>`;
const arm = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#b5622b" stroke-width="30" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#26242b" stroke-width="26" stroke-linecap="round"/><ellipse cx="${x2}" cy="${y2}" rx="17" ry="15" fill="#3b3843"/><path d="M${x2 - 5} ${y2 - 9}v-5M${x2 + 5} ${y2 - 9}v-5" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/>`;
// A garland of round flowers along a hanging curve
const garland = (c1, c2, from = [63, 128], low = 244, to = [140, 128], n = 17) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), x = (1 - t) ** 2 * from[0] + 2 * t * (1 - t) * 101.5 + t * t * to[0], y = (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * (low + 22) + t * t * to[1]; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.600" fill="${i % 2 ? c2 : c1}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.600" fill="#00000022"/>`; }).join("");
const tika = (c = "#c8322b") => `<path d="M96 50C96 44 107 44 107 50C108 57 105 62 101.500 62C98 62 95 57 96 50Z" fill="${c}"/><circle cx="99.500" cy="52" r="1.300" fill="#fff"/><circle cx="103.500" cy="55" r="1.300" fill="#fff"/><circle cx="101" cy="58.500" r="1.100" fill="#fff"/>`;
const jamara = `<g stroke="#b9c93f" stroke-width="2.600" stroke-linecap="round"><path d="M140 52C146 38 148 28 147 16"/><path d="M142 53C150 41 156 33 160 24"/><path d="M138 52C140 38 138 28 134 20"/><path d="M144 55C154 47 162 43 170 40"/></g>`;
const diyo = `<ellipse cx="0" cy="0" rx="15" ry="3.500" fill="#00000022"/><path d="M-15 -11H15C14 -3 7 0 0 0C-7 0 -14 -3 -15 -11Z" fill="#b5622b"/><ellipse cx="0" cy="-11" rx="15" ry="3.600" fill="#7a3c17"/><path d="M0 -12C-6 -18 -3 -24 0 -31C3 -24 6 -18 0 -12Z" fill="#f2b33d"/><path d="M0 -13C-3 -17 -1.500 -20 0 -24C1.500 -20 3 -17 0 -13Z" fill="#fff3c4"/>`;
const splash = (x, y, r, c) => `<g fill="${c}"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r}" cy="${y - r * 0.5}" r="${r * 0.55}"/><circle cx="${x - r * 0.9}" cy="${y + r * 0.6}" r="${r * 0.5}"/><circle cx="${x + r * 0.5}" cy="${y + r * 1.15}" r="${r * 0.32}"/><circle cx="${x - r * 1.5}" cy="${y - r * 0.5}" r="${r * 0.2}"/><circle cx="${x + r * 1.7}" cy="${y + r * 0.4}" r="${r * 0.22}"/></g>`;
const cake = `<ellipse cx="0" cy="1" rx="36" ry="5" fill="#00000022"/><rect x="-31" y="-26" width="62" height="26" rx="5" fill="#f3e6cf"/><path d="M-31 -21C-31 -26 -28 -28 -25 -28H25C28 -28 31 -26 31 -21V-17C27 -11 23 -11 20 -17C16 -10 11 -10 8 -17C4 -11 -2 -11 -5 -17C-9 -10 -14 -10 -17 -17C-21 -11 -27 -11 -31 -17Z" fill="#dba039"/><path d="M-14 -28V-42M0 -28V-44M14 -28V-42" stroke="#1f9bb0" stroke-width="4"/><path d="M-14 -44c-3-4-1-6 0-9c1 3 3 5 0 9M0 -46c-3-4-1-6 0-9c1 3 3 5 0 9M14 -44c-3-4-1-6 0-9c1 3 3 5 0 9" fill="#f2b33d"/>`;
const folder = `<path d="M0 6C0 3 2 1 5 1H24L30 8H62C65 8 67 10 67 13V46H0Z" fill="#b9832a"/><path d="M-4 18H71L65 47C64 49 63 50 61 50H6C4 50 3 49 2 47Z" fill="#dba039"/>`;
const at = (x, y, b, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;
const cut = (b, y = 139) => `<clipPath id="ID"><path d="M-20 -20H240V${y}H-20Z"/></clipPath><g clip-path="url(#ID)">${b}</g>`;
const bust = a.body + a.harness + a.collar + a.bow;
const z = `<path d="M150 46H162L150 60H162" stroke="#dba039" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><path d="M168 24H184L168 42H184" stroke="#dba039" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

// name: [viewBox, drawing]
module.exports = {
  avatar: ["37 21 129 129", bust + head({ thing: headset })],
  nap: ["8 20 262 158", `<path d="M214 168C246 172 266 158 262 138C260 130 254 126 250 128C252 140 240 150 212 148Z" fill="#b5622b"/><path d="M214 165C244 169 262 156 258.500 138C257 131 253 129 250 131C251 142 240 152 212 150Z" fill="#26242b"/><path d="M84 172C76 120 110 78 164 80C214 82 240 120 234 172Z" fill="#b5622b"/><path d="M84 172C76 123 110 82 163 83C211 85 236 121 231 172Z" fill="#26242b"/><path d="M186 172C172 150 182 122 206 120C226 122 236 146 231 172Z" fill="#161419"/><ellipse cx="196" cy="168" rx="23" ry="8" fill="#3b3843"/><ellipse cx="101" cy="148" rx="46" ry="25" fill="#26242b"/>` + at(0, 29, a.collar + a.bow + head({ face: serious, eyes: closed })) + `<ellipse cx="84" cy="167" rx="21" ry="9.500" fill="#3b3843"/><ellipse cx="122" cy="167" rx="21" ry="9.500" fill="#3b3843"/><path d="M79 167V174M89 167V174M117 167V174M127 167V174" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/>` + at(26, 2, z)],
  sorry: ["22 24 160 122", cut(bust + head({ tilt: 11, on: brows, thing: inMouth(63, envelope + `<circle cx="31.500" cy="25" r="9" fill="#c8453b"/><path d="M31.500 20.500V25.500" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><circle cx="31.500" cy="29.300" r="1.500" fill="#fff"/>`, -4) }), 146)],
  sits: ["20 30 176 230", body + head()],
  folder: ["20 30 176 230", body + head({ face: serious, tilt: -5 }) + at(64, 150, "")],
  look: ["24 26 156 126", cut(bust + head()) + paws()],
  hide: ["24 26 156 113", cut(bust + head({ eyes: "" }) + arm(60, 150, 84, 76) + arm(143, 150, 119, 76))],
  peek: ["24 26 156 113", cut(bust + head() + arm(60, 150, 84, 76) + arm(147, 156, 139, 104))],
  paid: ["20 30 176 230", body + head({ thing: inMouth(48, sheet(48, 54) + lines(8, 11, 32, 3) + tick(35, 39, 9)) })],
  done: ["20 0 176 260", body + head() + at(168, 54, tick(0, 0, 19))],
  birthday: ["0 -10 250 270", body + head({ thing: hat }) + at(206, 254, cake)],
  hello: ["20 30 200 230", body + `<path d="M134 166L172 128" stroke="#b5622b" stroke-width="27" stroke-linecap="round"/><path d="M134 166L172 128" stroke="#26242b" stroke-width="23" stroke-linecap="round"/><circle cx="174" cy="126" r="14.500" fill="#3b3843"/><path d="M170 120v-5M178 120v-5" stroke="#161419" stroke-width="2.200" stroke-linecap="round"/><path d="M194 112C199 117 201 123 200 130M190 104C194 105 198 107 201 110" stroke="#dba039" stroke-width="3" stroke-linecap="round"/>` + head({ tilt: -4 })],
  thanks: ["20 30 176 230", body + head({ thing: inMouth(48, sheet(48, 54) + lines(8, 11, 32, 2) + heart(24, 36, 1.35)) }) ],
  letter: ["20 30 176 230", body + head({ thing: inMouth(63, envelope + `<circle cx="31.500" cy="24" r="6.500" fill="#dba039"/>`, -6) })],
  dashain: ["10 6 190 254", body + garland("#c8322b", "#dba039") + jamara + head({ on: tika() })],
  tihar: ["-14 6 232 256", body + garland("#e8871e", "#f2b33d", [63, 126], 258, [140, 126], 18) + head({ on: tika("#c8322b") + `<path d="M92 64H111" stroke="#f2b33d" stroke-width="2.400" stroke-linecap="round"/>` }) + at(6, 256, diyo) + at(200, 256, diyo)],
  holi: ["10 20 190 240", body + splash(78, 196, 11, "#e0457b") + splash(132, 176, 9, "#3aa6d0") + splash(118, 226, 8, "#7ac143") + splash(64, 232, 6, "#f2b33d") + head({ on: splash(112, 50, 7, "#f2b33d") + splash(76, 92, 5, "#3aa6d0") }) + splash(46, 104, 8, "#7ac143") + splash(158, 98, 9, "#e0457b") + splash(174, 212, 6, "#8b5fc7")],
  party: ["0 -10 250 270", body + head({ thing: hat }) + at(206, 254, cake)],
};
module.exports.folder[1] = a.tail + a.body + a.back + a.front + a.harness + a.collar + a.bow + head({ face: serious, tilt: -5 }) + at(68, 188, folder);
let n = 0;
/** The drawing as one <svg>, `h` high */
module.exports.svg = (name, h, style = "") => { const [box, b] = module.exports[name], [, , W, H] = box.split(" ").map(Number), id = `c${++n}`; return `<svg xmlns="http://www.w3.org/2000/svg" width="${((W / H) * h).toFixed(1)}" height="${h}" viewBox="${box}" fill="none" style="display:block;flex:none;overflow:visible;${style}">${b.replaceAll("ID", id)}</svg>`; };
