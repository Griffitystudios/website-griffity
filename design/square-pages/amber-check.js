// Amber for the page that opens when someone scans the code on a paper. Feet on 101.5,254.
// node design/square-pages/amber-check.js  writes public/images/amber/check-*.svg
const fs = require("fs"), path = require("path");
const a = require("./amber.js");
const turn = (name, x, y, what, late = 0) => `<g class="${name}" style="transform-origin:${x}px ${y}px${late ? `;animation-delay:-${late}s` : ""}">${what}</g>`;
const css = `<style>.nap{animation:n 3.6s ease-in-out infinite}.z{animation:z 3.6s ease-in-out infinite}@keyframes n{50%{transform:translateY(2.5px)}}@keyframes z{0%,100%{opacity:.35}50%{opacity:1}}.tail{animation:t .42s ease-in-out infinite alternate}.ear{animation:e 5s ease-in-out infinite}.head{animation:h 4.6s ease-in-out infinite}.blink{animation:b 4.2s linear infinite}@keyframes t{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}@keyframes e{0%,86%,100%{transform:rotate(0)}92%{transform:rotate(4deg)}}@keyframes h{0%,45%,100%{transform:rotate(-1.5deg)}60%,85%{transform:rotate(3.5deg)}}@keyframes b{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`;
const g = (id, body, t = "") => `<g id="${id}"${t ? ` transform="${t}"` : ""}>${body}</g>`;
const lines = (x, y, w, n, c = "#c3ced3") => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * 6.2}H${x + (i === n - 1 ? w * 0.6 : w)}" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`).join("");
const sheet = (w, h, fill = "#fff", back = "#cbd6da") => `<rect x="1.5" y="2" width="${w}" height="${h}" rx="3" fill="${back}"/><rect width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${back}"/>`;
const seal = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dba039"/><path d="M${x - r * 0.45} ${y}l${r * 0.33} ${r * 0.36}l${r * 0.6} ${-r * 0.68}" stroke="#fff" stroke-width="${r * 0.24}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const q = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 -5C-7 -14 8 -14 8 -5C8 1 0 1 0 8" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="0" cy="17" r="3.2" fill="${c}"/></g>`;
const base = a.body + a.back + a.front + a.harness + a.collar + a.bow + a.tag;
const body = turn("tail", 141, 238, a.tail) + base, calm = a.tail + base; // the tail only moves when she is happy
// Without the open mouth and the tongue
const serious = a.face.replace(/<path d="M89\.8 100\.9[^>]*>|<path d="M94\.3 106\.1[^>]*>|<path d="M101\.6 107\.5[^>]*>/g, "");
const closed = `<path d="M78 76Q85.800 82 93.600 76M109.600 76Q117.400 82 125.200 76" stroke="#b98556" stroke-width="3.2" stroke-linecap="round" fill="none"/>`;
const head = (tilt, { face = a.face, eyes = turn("blink", 101.5, 74, a.eyes), thing = "", over = "", move = "head" } = {}) => g("Head", turn(move, 101.5, 112, face + eyes + a.dots + turn("ear", 72, 52, a.left) + turn("ear", 131, 52, a.right, 1.3) + thing + over), tilt ? `rotate(${tilt} 101.5 112)` : "");
const inMouth = (w, h, what, turn = -5) => g("Paper in the mouth", sheet(w, h) + what, `rotate(${turn} 101.5 104) translate(${101.5 - w / 2} 101)`);
const onFloor = (what, x = 8, y = 180, turn = -7) => g("Paper on the floor", what, `translate(${x} ${y}) rotate(${turn})`);
const glass = g("Magnifying glass", `<path d="M133 92L150 122" stroke="#0c0b0e" stroke-width="10" stroke-linecap="round"/><path d="M133 92L150 122" stroke="#dba039" stroke-width="6.500" stroke-linecap="round"/><circle cx="119" cy="73" r="24" fill="#dff0f5"/><circle cx="119" cy="74" r="15.500" fill="#6b3a1c"/><circle cx="119" cy="74" r="12" fill="#0c0b0e"/><circle cx="114" cy="68.500" r="4.200" fill="#fff"/><circle cx="124" cy="79.500" r="1.900" fill="#fff"/><path d="M103 64A19 19 0 0 1 112 56" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="119" cy="73" r="24" stroke="#dba039" stroke-width="5" fill="none"/>`);
const poses = {
  real: body + head(0, { thing: inMouth(48, 54, lines(8, 11, 32, 3) + seal(35, 39, 9)) }),
  cancelled: calm + head(7, { face: serious }) + onFloor(sheet(54, 70, "#f1f3f4", "#b9c4c8") + lines(9, 14, 36, 7, "#cfd7da") + `<path d="M12 17L42 53M42 17L12 53" stroke="#c8453b" stroke-width="5.500" stroke-linecap="round"/>`),
  newer: body + head(0, { thing: inMouth(48, 54, lines(8, 22, 32, 3) + `<rect x="8" y="8" width="18" height="7" rx="2" fill="#dba039"/>` + seal(36, 42, 7.5)) }) + onFloor(sheet(50, 64, "#d3d9dc", "#aab5ba") + `<rect x="8" y="9" width="18" height="8" rx="2" fill="#a9b4b9"/>` + lines(8, 24, 34, 5, "#b4bfc4"), 4, 186, -9),
  unknown: body + head(-6, { over: glass }) + onFloor(sheet(54, 70) + q(26.5, 31, 1.35, "#dba039"), 6, 180, -7),
  wait: calm + head(5, { move: "nap", face: serious, eyes: closed }) + g("Sleeping", `<path class="z" d="M150 46H162L150 60H162" stroke="#dba039" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path class="z" style="animation-delay:-2.4s" d="M168 24H184L168 42H184" stroke="#dba039" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`),
};
const box = [0, 16, 204, 242];
const out = process.argv[2] || path.join(__dirname, "../../public/images/amber");
fs.mkdirSync(out, { recursive: true });
for (const [n, b] of Object.entries(poses)) fs.writeFileSync(path.join(out, `check-${n}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${box[2]}" height="${box[3]}" viewBox="${box.join(" ")}" fill="none">${css}${b}</svg>\n`);
