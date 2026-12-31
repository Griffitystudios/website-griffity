// Amber for the "thank you" popup (a letter in her mouth) and the cookie question (a cookie, looking over the edge).
// node design/square-pages/amber-popups.js  writes public/images/amber/*.svg
const fs = require("fs"), path = require("path");
const a = require("./amber.js");
const turn = (name, x, y, what, late = 0) => `<g class="${name}" style="transform-origin:${x}px ${y}px${late ? `;animation-delay:-${late}s` : ""}">${what}</g>`;
const css = `<style>.tail{animation:t .42s ease-in-out infinite alternate}.ear{animation:e 5s ease-in-out infinite}.head{animation:h 4.6s ease-in-out infinite}.blink{animation:b 4.2s linear infinite}@keyframes t{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}@keyframes e{0%,86%,100%{transform:rotate(0)}92%{transform:rotate(4deg)}}@keyframes h{0%,45%,100%{transform:rotate(-1.5deg)}60%,85%{transform:rotate(3.5deg)}}@keyframes b{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`;
const mouth = `<path d="M88 101Q101.500 108.500 115 101" stroke="#0c0b0e" stroke-width="3" stroke-linecap="round" fill="none"/>`;
const letter = `<g transform="rotate(-6 101 118)"><rect x="70" y="101" width="63" height="41" rx="4" fill="#cbd6da"/><rect x="69" y="99" width="63" height="41" rx="4" fill="#fff"/><path d="M70 101L100.500 124L131 101" stroke="#b9c7cd" stroke-width="2.200" stroke-linejoin="round" fill="none"/><circle cx="100.500" cy="123" r="6.500" fill="#dba039"/></g>`;
const cookie = `<path d="M119.500 104.500A21 21 0 1 1 84.500 104.500A6 6 0 0 0 93 102.500A7 7 0 0 0 104 102.500A7 7 0 0 0 112 103A6 6 0 0 0 119.500 104.500Z" fill="#a86a2c"/><path d="M118 105A19.500 19.500 0 1 1 85.500 105.500A7 7 0 0 0 93.500 104.500A8 8 0 0 0 104 104.500A7.500 7.500 0 0 0 112 105A7 7 0 0 0 118 105Z" fill="#d59a55"/><g fill="#5a3216"><circle cx="93" cy="116" r="2.800"/><circle cx="105" cy="113" r="2.400"/><circle cx="112" cy="121" r="2.800"/><circle cx="100" cy="126" r="2.600"/><circle cx="90" cy="126" r="1.900"/><circle cx="109" cy="130" r="1.800"/></g>`;
const head = (thing, bite = "") => turn("head", 101.5, 112, a.face + turn("blink", 101.5, 74, a.eyes) + a.dots + turn("ear", 72, 52, a.left) + turn("ear", 131, 52, a.right, 1.3) + thing + bite);
const svg = (box, body) => { const [, , w, h] = box.split(" "); return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="${box}" fill="none">${css}${body}</svg>\n`; };
const files = {
  letter: svg("20 30 176 234", a.shadow + turn("tail", 141, 238, a.tail) + a.body + a.back + a.front + a.harness + a.collar + a.bow + a.tag + head(letter)),
  // Everything under 139 is behind the card. The paws lie on its edge.
  cookie: svg("24 26 156 126", `<clipPath id="c"><path d="M0 0H203V139H0Z"/></clipPath><g clip-path="url(#c)">${a.body + a.harness + a.collar + a.bow + head(cookie, mouth)}</g><ellipse cx="65.500" cy="140" rx="18" ry="11.400" fill="#3b3843"/><ellipse cx="137.500" cy="140" rx="18" ry="11.400" fill="#3b3843"/><path d="M60 142v6M70.500 142v6M132 142v6M142.500 142v6" stroke="#16141a" stroke-width="2" stroke-linecap="round"/>`),
};
const out = path.join(__dirname, "../../public/images/amber");
fs.mkdirSync(out, { recursive: true });
for (const [name, body] of Object.entries(files)) { fs.writeFileSync(path.join(out, `${name}.svg`), body); console.log(name, Math.round(body.length / 1024), "KB"); }
