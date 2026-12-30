// Draws the pictures of the 404 page and the maintenance page: node design/square-pages/make.js
// Each one is a small file that moves by itself. Whoever turned movement off on their device sees it standing still.
const fs = require("node:fs"), path = require("node:path"), fontkit = require("fontkit");
const scene = require("../durbar-video/scene.js");
const root = path.join(__dirname, "../.."), out = path.join(root, "public/images/square");
const G = "#dba039", INK = "#1c1716", n1 = (v) => Math.round(v * 10) / 10;
const R = (x, y, w, h, c, q = 0) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"${q ? ` rx="${q}"` : ""} fill="${c}"/>`;
const C = (x, y, r, c, o) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${c}"${o ? ` opacity="${o}"` : ""}/>`;
const E = (x, y, a, b, c, o) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${o ? ` opacity="${o}"` : ""}/>`;
const D = (d, c) => `<path d="${d}" fill="${c}"/>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Something that turns around a point. `name` is the movement, `late` starts it later. */
const turn = (name, x, y, what, late = 0) => `<g class="${name}" style="transform-origin:${n1(x)}px ${n1(y)}px${late ? `;animation-delay:-${late}s` : ""}">${what}</g>`;

const bold = fontkit.openSync(path.join(root, "app/fonts/pdf/poppins-latin-700.ttf"));
function letters(text, x, y, size, colour) {
  const run = bold.layout(text), k = size / bold.unitsPerEm;
  let at = x - (run.advanceWidth * k) / 2, d = "";
  run.glyphs.forEach((g, i) => { d += `<path transform="translate(${n1(at)} ${y}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${g.path.toSVG()}"/>`; at += run.positions[i].xAdvance * k; });
  return `<g fill="${colour}">${d}</g>`;
}

// The dog. It stands on 100,170
function dog(night, helmet) {
  const a = night ? "#b07a48" : "#c08a55", b = night ? "#8c5c33" : "#9a6a3c", cream = night ? "#ecd9bf" : "#f7e8d2";
  const body = E(104, 171, 58, 7, "#000", 0.18) + turn("tail", 134, 156, L("M136 158Q172 156 168 126Q166 114 156 118", a, 11)) + D("M70 170Q62 116 84 88H118Q142 112 140 170Z", a) + E(128, 154, 21, 17, b) + E(100, 118, 14, 24, cream) + R(80, 120, 14, 50, a, 7) + R(106, 120, 14, 50, a, 7) + E(86, 168, 10, 5.5, cream) + E(114, 168, 10, 5.5, cream);
  let head = turn("ear", 74, 60, D("M78 54Q56 50 52 78Q52 96 64 94Q74 86 80 66Z", b)) + turn("ear", 126, 60, D("M122 54Q144 50 148 78Q148 96 136 94Q126 86 120 66Z", b), 1.3) + C(100, 70, 29, a) + D("M100 41Q92 52 95 70H105Q108 52 100 41Z", cream) + E(100, 82, 17, 12.5, cream) + E(100, 75, 6, 4.2, INK);
  if (helmet) head += D("M72 58Q72 30 100 30Q128 30 128 58Z", G) + R(66, 55, 68, 7, "#b98326", 3.5) + R(96, 28, 8, 30, "#b98326", 3) + L("M84 70q4 4 8 0M108 70q4 4 8 0", INK, 2.6) + L("M94 87q6 5 12 0", INK, 2.2);
  else head += turn("blink", 100, 67, C(88, 67, 4.6, INK) + C(112, 67, 4.6, INK) + C(89.8, 65.4, 1.5, "#fff") + C(113.8, 65.4, 1.5, "#fff")) + L("M80 59L91 55M120 59L109 55", b, 3) + `<g transform="rotate(-7 100 104)">${D("M66 88H134V120L127 126L121 119L113 128L105 120L98 129L90 121L83 127L75 119L66 124Z", "#fff")}${D("M134 88L134 100L122 88Z", "#dfe5e8")}${letters("404", 99, 111, 18, "#00324d")}</g>` + E(100, 87, 13, 5, cream);
  return body + turn("head", 100, 96, head);
}
const scraps = turn("scrap", 15, 160, D("M8 160l14 -5l5 10l-12 5z", "#fff")) + turn("scrap", 195, 165, D("M186 164l12 -3l6 8l-15 3z", "#fff"), 1.1) + turn("scrap", 43, 171, D("M36 172l9 -4l5 7l-11 3z", "#fff"), 2.3);

// A worker with the feet on x,y, looking to the right (1) or left (-1)
function man(x, y, shirt, d, night, tool, helmet = G, late = 0) {
  const X = (v) => n1(x + v * d), Y = (v) => n1(y + v), skin = night ? "#a8683f" : "#b87850", dark = night ? "#0c1822" : "#1f2c33";
  let s = L(`M${X(-3)} ${Y(-26)}L${X(-5)} ${Y(-2)}M${X(3)} ${Y(-26)}L${X(6)} ${Y(-2)}`, dark, 7) + R(x - 10, y - 55, 20, 32, shirt, 8) + R(x - 10, y - 46, 20, 4, G);
  const side = d > 0 ? "r" : "l";
  if (tool === "hammer") s += turn(`hit-${side}`, X(3), Y(-48), L(`M${X(3)} ${Y(-48)}L${X(16)} ${Y(-52)}L${X(24)} ${Y(-64)}`, shirt, 5.5) + L(`M${X(24)} ${Y(-64)}L${X(34)} ${Y(-76)}`, "#8b5434", 3.4) + L(`M${X(29)} ${Y(-81)}L${X(39)} ${Y(-72)}`, "#5d6d77", 7), late);
  if (tool === "brush") s += turn(`paint-${side}`, X(3), Y(-48), L(`M${X(3)} ${Y(-48)}L${X(15)} ${Y(-54)}L${X(22)} ${Y(-68)}`, shirt, 5.5) + L(`M${X(22)} ${Y(-68)}L${X(27)} ${Y(-80)}`, "#8b5434", 3.4) + R(X(27) - 7, y - 92, 14, 11, G, 3));
  if (tool === "plan") s += R(X(20) - 14, y - 50, 28, 20, "#f6f2ea", 1) + L(`M${X(20) - 9} ${Y(-44)}h18M${X(20) - 9} ${Y(-38)}h12`, "#2f6480", 2) + L(`M${X(3)} ${Y(-46)}L${X(12)} ${Y(-36)}`, shirt, 5.5);
  if (tool === "tiles") s += L(`M${X(3)} ${Y(-46)}L${X(16)} ${Y(-36)}`, shirt, 5.5) + [0, 1, 2].map((i) => R(X(20) - 12, y - 42 - i * 6, 24, 5, i % 2 ? "#9a4a34" : "#823c2a", 1.5)).join("");
  if (tool === "wave") s += turn("wave", X(3), Y(-48), L(`M${X(3)} ${Y(-48)}L${X(16)} ${Y(-56)}L${X(18)} ${Y(-72)}`, shirt, 5.5) + C(X(18), y - 75, 3.4, skin));
  return `<g>${s}${C(x, y - 65, 8.6, skin)}${D(`M${n1(x - 10)} ${Y(-67)}Q${n1(x - 10)} ${Y(-79)} ${n1(x)} ${Y(-79)}Q${n1(x + 10)} ${Y(-79)} ${n1(x + 10)} ${Y(-67)}Z`, helmet)}${R(x - (d > 0 ? 11 : 15), y - 69, 26, 3.4, helmet, 1.7)}</g>`;
}

// Bamboo around the big temple. 0,0 is the middle of the temple, on the ground
function bamboo(night) {
  const b = night ? "#a9853f" : "#d3a94e", b2 = night ? "#8a6a30" : "#b98d38", rope = night ? "#e4d3ae" : "#7a5a26", plank = night ? "#6b4a30" : "#a9764a";
  const pole = (x, y1, y2) => L(`M${x} ${y1}L${x} ${y2}`, b, 7) + [0.2, 0.42, 0.64, 0.86].map((q) => L(`M${x - 3} ${n1(y1 + (y2 - y1) * q)}h6`, b2, 2)).join("");
  let s = D("M-118 -262L-60 -262L-74 -205L-150 -205Z", night ? "#8a5a3c" : "#e0b184") + [0, 1, 2].map((i) => L(`M${-126 - i * 9} ${-248 + i * 15}H${-63 - i * 4}`, b2, 2)).join("");
  for (const x of [-236, -150, 150, 236]) s += pole(x, 0, Math.abs(x) > 200 ? -300 : -425);
  for (const y of [-105, -215]) s += L(`M-252 ${y}H252`, b, 6);
  s += L("M-166 -340H166", b, 6) + L("M-162 -412H162", b, 5) + L("M-236 -6L-150 -105M236 -6L150 -105M-236 -105L-150 -215M236 -105L150 -215", b, 5) + R(-246, -220, 492, 9, plank, 2) + R(-160, -345, 320, 9, plank, 2);
  for (const [x, y] of [[-236, -105], [-150, -105], [150, -105], [236, -105], [-236, -215], [236, -215], [-150, -340], [150, -340], [-150, -412], [150, -412]]) s += L(`M${x - 5} ${y - 4}l10 8M${x + 5} ${y - 4}l-10 8`, rope, 2);
  s += L("M176 4L196 -218M200 4L216 -218", b2, 4.5) + Array.from({ length: 11 }, (_, i) => { const q = (i + 1) / 12; return L(`M${n1(176 + 20 * q)} ${n1(4 - 222 * q)}L${n1(200 + 16 * q)} ${n1(4 - 222 * q)}`, b2, 3.4); }).join("");
  // The bucket goes up and down behind the wheel; the rope is long enough for both
  s += `<clipPath id="r"><rect x="-240" y="-294" width="120" height="300"/></clipPath>` + L("M-236 -296H-196", rope, 2) + `<g clip-path="url(#r)"><g class="bucket">${L("M-188 -460V-168", rope, 2)}${D("M-201 -168h26l-4 24h-18z", "#5d8798")}</g></g>` + C(-196, -296, 8, "#5d6d77");
  if (night) for (const [x, y] of [[-150, -188], [150, -188], [-150, -314], [150, -314]]) s += C(x, y, 34, "#ffb457", 0.2) + C(x, y, 18, "#ffc676", 0.3) + C(x, y, 6, "#ffe2a6");
  return s + man(-104, -220, "#2f6480", 1, night, "hammer") + man(70, -220, "#b84f38", -1, night, "tiles") + man(-60, -345, "#4e8468", 1, night, "brush") + man(98, -345, "#8e2f4f", -1, night, "hammer", G, 0.45);
}
const below = (night) => E(140, 132, 120, 9, "#000", 0.14) + man(66, 128, "#f6f2ea", 1, night, "plan", "#fff") + man(116, 130, "#b84f38", -1, night, "wave") + [0, 1, 2, 3].map((i) => R(160 + (i % 2) * 4, 122 - i * 9, 58, 8, i % 2 ? "#9a4a34" : "#823c2a", 2)).join("") + D("M236 130L248 92H256L268 130Z", "#e2683c") + D("M241.5 113L245 102H259L262.5 113Z", "#fff") + R(230, 127, 44, 6, "#c2522b", 2);

const css = `
.tail{animation:tail .5s ease-in-out infinite alternate}.ear{animation:ear 3.1s ease-in-out infinite}.head{animation:head 4.6s ease-in-out infinite}.blink{animation:blink 4.2s linear infinite}.scrap{animation:scrap 3.4s ease-in-out infinite}
.hit-r{animation:hit 1s cubic-bezier(.6,0,.9,.4) infinite}.hit-l{animation:hitl 1.15s cubic-bezier(.6,0,.9,.4) infinite}.paint-r{animation:paint 1.5s ease-in-out infinite alternate}.wave{animation:wave .6s ease-in-out infinite alternate}.bucket{animation:bucket 9s ease-in-out infinite alternate}.birds{animation:birds 26s ease-in-out infinite alternate}
@keyframes tail{from{transform:rotate(-7deg)}to{transform:rotate(13deg)}}@keyframes ear{0%,88%,100%{transform:rotate(0)}93%{transform:rotate(7deg)}}@keyframes head{0%,55%,100%{transform:rotate(-1.5deg)}70%,88%{transform:rotate(6deg)}}@keyframes blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}@keyframes scrap{0%,70%,100%{transform:none}82%{transform:translate(5px,-5px) rotate(16deg)}}
@keyframes hit{0%,100%{transform:rotate(38deg)}10%{transform:rotate(30deg)}65%{transform:rotate(-14deg)}}@keyframes hitl{0%,100%{transform:rotate(-38deg)}10%{transform:rotate(-30deg)}65%{transform:rotate(14deg)}}@keyframes paint{from{transform:rotate(-10deg)}to{transform:rotate(16deg)}}@keyframes wave{from{transform:rotate(-9deg)}to{transform:rotate(13deg)}}@keyframes bucket{0%,12%{transform:translateY(0)}88%,100%{transform:translateY(140px)}}@keyframes birds{from{transform:translate(-60px,8px)}to{transform:translate(50px,-10px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`.replace(/\n/g, "");
const at = (x, y, k, ax, ay, what) => `<g transform="translate(${n1(x - ax * k)} ${n1(y - ay * k)}) scale(${k})">${what}</g>`;

fs.mkdirSync(out, { recursive: true });
for (const page of ["lost", "repair"]) for (const n of [0, 1]) for (const size of ["", "-tablet", "-phone"]) {
  const p = size === "-phone" ? 1 : 0;
  const W = p ? 640 : 1600, H = p ? 1384 : 900;
  const svg = scene({ W, H, n, p, t: 6, clear: size === "-tablet", empty: ({ g, k }) => page === "lost"
    ? at(p ? 282 : 800, p ? 1277 : 835, p ? 1.675 : 1.467, 100, 170, scraps + dog(n, false))
    : at(p ? 532 : 1410, g + 22, p ? 0.66 : k, 0, 0, bamboo(n)) + at(p ? 230 : 967, g + (p ? 74 : 69), p ? 1.18 : 1.17, 140, 130, below(n)) + at(p ? 486 : 496, p ? 1300 : 827, p ? 1.02 : 0.944, 100, 170, dog(n, true)) })
    .replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`).replace(/ width="\d+" height="\d+"/, "");
  const file = `${page}-${n ? "night" : "day"}${size}.svg`;
  fs.writeFileSync(path.join(out, file), svg);
  console.log(file, Math.round(svg.length / 1024), "KB");
}
