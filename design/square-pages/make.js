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

// Amber. She sits on 101.5,254. With a helmet she waits for the workers, without it she has just eaten the page
const amber = require("./amber.js");
function dog(night, helmet) {
  const light = night ? `<defs><radialGradient id="glow"><stop stop-color="#ffc780" stop-opacity=".42"/><stop offset=".55" stop-color="#ffbd75" stop-opacity=".17"/><stop offset="1" stop-color="#ffb366" stop-opacity="0"/></radialGradient></defs>` + E(101.5, 147, 193, 164, "url(#glow)") : "";
  const hat = D("M60 64C60 34 76 20 101.5 20C127 20 143 34 143 64Z", G) + D("M94 17.5Q94 15 96.5 15H106.5Q109 15 109 17.5V60H94Z", "#b98326") + R(50, 57, 103, 9, "#b98326", 4.5) + L("M71 52C72 40 78 33 87 29", "#eec477", 3.5);
  const bit = D("M90 105Q102 109 114 105L117 120L111.5 117L107 124L102 118L96.5 123.5L93 117L88 119Z", "#fff") + L("M95 112H108", "#c9d3d8", 2);
  const page = `<g transform="rotate(-7 48 222)">${D("M14 187H52C52.5 194 58 196 62 194C62 201 67 205 73 203C73 208 77 211 82 210V254H14Z", "#cfd8dc")}${D("M12 184H50C50.5 191 56 193 60 191C60 198 65 202 71 200C71 205 75 208 80 207V252H12Z", "#fff")}${L("M21 235H70M21 242H58", "#c9d3d8", 3)}${L("M21 194H40", G, 3)}${letters("404", 43.5, 226, 25, "#00324d")}</g>`;
  const head = amber.face + turn("blink", 101.5, 74, amber.eyes) + amber.dots + turn("ear", 72, 52, amber.left) + turn("ear", 131, 52, amber.right, 1.3) + (helmet ? hat : bit);
  return light + amber.shadow + turn("tail", 141, 238, amber.tail) + amber.body + amber.back + amber.front + amber.harness + amber.collar + turn("head", 101.5, 112, head) + amber.tag + amber.bow + (helmet ? "" : page);
}
const scraps = turn("scrap", 174, 250, D("M168 247l12 -4l4 9l-11 4z", "#fff")) + turn("scrap", 193, 256, D("M186 254l9 -2l4 6l-11 2z", "#fff"), 1.1) + turn("scrap", 101, 257, D("M94 257l9 -3l5 6l-11 2z", "#fff"), 2.3);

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
@keyframes tail{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}@keyframes ear{0%,88%,100%{transform:rotate(0)}93%{transform:rotate(4deg)}}@keyframes head{0%,55%,100%{transform:rotate(-1.5deg)}70%,88%{transform:rotate(5deg)}}@keyframes blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}@keyframes scrap{0%,70%,100%{transform:none}82%{transform:translate(5px,-5px) rotate(16deg)}}
@keyframes hit{0%,100%{transform:rotate(38deg)}10%{transform:rotate(30deg)}65%{transform:rotate(-14deg)}}@keyframes hitl{0%,100%{transform:rotate(-38deg)}10%{transform:rotate(-30deg)}65%{transform:rotate(14deg)}}@keyframes paint{from{transform:rotate(-10deg)}to{transform:rotate(16deg)}}@keyframes wave{from{transform:rotate(-9deg)}to{transform:rotate(13deg)}}@keyframes bucket{0%,12%{transform:translateY(0)}88%,100%{transform:translateY(140px)}}@keyframes birds{from{transform:translate(-60px,8px)}to{transform:translate(50px,-10px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`.replace(/\n/g, "");
const at = (x, y, k, ax, ay, what) => `<g transform="translate(${n1(x - ax * k)} ${n1(y - ay * k)}) scale(${k})">${what}</g>`;

fs.mkdirSync(out, { recursive: true });
for (const page of ["lost", "repair"]) for (const n of [0, 1]) for (const size of ["", "-tablet", "-phone"]) {
  const p = size === "-phone" ? 1 : 0;
  const W = p ? 640 : 1600, H = p ? 1384 : 900;
  const svg = scene({ W, H, n, p, t: 6, clear: size === "-tablet", moon: page === "repair" && size === "-tablet" ? 1478 : undefined, empty: ({ g, k }) => page === "lost"
    ? at(p ? 300 : 800, p ? 1290 : 840, p ? 1.477 : 1.067, 101.5, 254, dog(n, false) + scraps)
    : at(p ? 532 : 1410, g + 22, p ? 0.66 : k, 0, 0, bamboo(n)) + at(p ? 230 : 967, g + (p ? 74 : 69), p ? 1.18 : 1.17, 140, 130, below(n)) + at(p ? 490 : size ? 760 : 499, p ? 1303 : 831, p ? 0.854 : 0.778, 101.5, 254, dog(n, true)) })
    .replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`).replace(/ width="\d+" height="\d+"/, "");
  const file = `${page}-${n ? "night" : "day"}${size}.svg`;
  fs.writeFileSync(path.join(out, file), svg);
  console.log(file, Math.round(svg.length / 1024), "KB");
}
