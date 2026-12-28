const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
const key = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Gives headings an address for "On this page", and lets wide tables scroll on phones. */
export function prepare(content: string, title: string) {
  const headings: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const html = content
    // The page already shows the title, so drop it when the article repeats it
    .replace(/^\s*<h1>([\s\S]*?)<\/h1>/, (all, text) => (key(title).includes(key(plain(text))) || key(plain(text)).includes(key(title)) ? "" : all))
    .replace(/<h([12])>([\s\S]*?)<\/h\1>/g, (_, level, inner) => {
      const text = plain(inner);
      const id = key(text).replace(/ /g, "-") || `part-${headings.length + 1}`;
      const unique = used.has(id) ? `${id}-${headings.length + 1}` : id;
      used.add(unique);
      headings.push({ id: unique, text });
      return `<h2 id="${unique}">${inner}</h2>`;
    })
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, "</table></div>")
    .replace(/<img /g, '<img loading="lazy" ');
  return { html, headings };
}
