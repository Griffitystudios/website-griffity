"use client";

import { Extension, mergeAttributes, Node } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";
import { LuAlignCenter, LuAlignJustify, LuAlignLeft, LuAlignRight, LuBaseline, LuBold, LuHighlighter, LuImage, LuIndentDecrease, LuIndentIncrease, LuItalic, LuLanguages, LuLink, LuList, LuListChecks, LuListOrdered, LuMinus, LuRedo2, LuRemoveFormatting, LuSeparatorHorizontal, LuStrikethrough, LuSubscript, LuSuperscript, LuTable, LuTextQuote, LuUnderline, LuUndo2 } from "react-icons/lu";
import { Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import { looksLikePreeti, preetiToUnicode } from "@/lib/preeti";

// The editor for letters, minutes and board papers. Everything it can make is also drawn in the PDF (lib/office/doc-pdf.ts).

const PageBreak = Node.create({
  name: "pageBreak", group: "block", atom: true, selectable: true,
  parseHTML: () => [{ tag: 'div[data-type="page-break"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "page-break" })],
});
/** Pictures in three sizes, at the left, in the middle or at the right */
const Picture = Image.extend({
  addAttributes() {
    const kept = (name: string, first: string) => ({ default: first, parseHTML: (el: HTMLElement) => el.getAttribute(`data-${name}`) ?? first, renderHTML: (a: Record<string, string>) => ({ [`data-${name}`]: a[name] }) });
    return { ...this.parent?.(), size: kept("size", "full"), place: kept("place", "left") };
  },
});
const CellColour = Extension.create({
  name: "cellColour",
  addGlobalAttributes: () => [{ types: ["tableCell", "tableHeader"], attributes: { back: { default: null, parseHTML: (el) => el.style.backgroundColor || null, renderHTML: (a) => (a.back ? { style: `background-color: ${a.back}` } : {}) } } }],
});

const inks: [string, string][] = [["", "Normal"], ["#5b6b74", "Grey"], ["#8a5e10", "Brown"], ["#c62828", "Red"], ["#1b7a3d", "Green"], ["#1557b0", "Blue"], ["#6a3fa0", "Purple"]];
const marks: [string, string][] = [["", "None"], ["#fdf0c4", "Yellow"], ["#dcf3e2", "Green"], ["#dbe9fb", "Blue"], ["#fbdfdf", "Red"], ["#eceff1", "Grey"]];
const sizes = ["8pt", "9pt", "", "11pt", "12pt", "14pt", "16pt", "20pt", "24pt", "30pt", "32pt"];

/** Word puts lists in as paragraphs with a dot, and everything pasted brings its own fonts. Both are put right here. */
function pasted(html: string) {
  if (html.includes("data-pm-slice")) return html;
  const page = new DOMParser().parseFromString(html, "text/html");
  page.querySelectorAll("style, script, meta, link, title, o\\:p").forEach((e) => e.remove());
  let list: HTMLElement | null = null;
  page.querySelectorAll<HTMLElement>("p[class*='MsoList']").forEach((p) => {
    const text = p.textContent?.trim() ?? "", numbered = /^\(?[0-9०-९a-z]{1,3}[.)]/i.test(text), kind = numbered ? "ol" : "ul";
    p.querySelectorAll("span[style*='mso-list']").forEach((s) => s.remove());
    const li = page.createElement("li"), inner = page.createElement("p");
    inner.innerHTML = p.innerHTML.replace(/^(\s|&nbsp;)*[·•o§-](\s|&nbsp;)+/, "");
    li.append(inner);
    if (!list || list.tagName.toLowerCase() !== kind || p.previousElementSibling !== list) { list = page.createElement(kind); p.before(list); }
    list.append(li); p.remove();
  });
  page.querySelectorAll<HTMLElement>("[style]").forEach((e) => {
    const s = e.style, keep = [["text-align", s.textAlign], ["font-weight", /^(bold|[6-9]00)$/.test(s.fontWeight) ? "bold" : s.fontWeight && "normal"], ["font-style", s.fontStyle === "italic" ? "italic" : ""], ["text-decoration", /underline|line-through/.exec(s.textDecoration || s.textDecorationLine)?.[0] ?? ""]].filter(([, v]) => v && v !== "start");
    if (keep.length) e.setAttribute("style", keep.map((k) => k.join(":")).join(";")); else e.removeAttribute("style");
  });
  page.querySelectorAll("font").forEach((e) => { e.removeAttribute("color"); e.removeAttribute("face"); e.removeAttribute("size"); });
  // Pictures from other places cannot be kept by their address
  page.querySelectorAll("img").forEach((e) => { if (!e.getAttribute("src")?.startsWith("/office/doc-file/")) e.remove(); });
  return page.body.innerHTML;
}

type Props = { value: string; onChange: (html: string) => void; label: string; /** Sends the picture and gives back its address */ onPicture: (file: File) => Promise<string | null>; small?: boolean; locked?: boolean };
export default function RichEditor({ value, onChange, label, onPicture, small, locked }: Props) {
  const [active, setActive] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const editor = useEditor({
    immediatelyRender: false, editable: !locked,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4] }, link: { openOnClick: false, autolink: true, defaultProtocol: "https" }, code: false, codeBlock: false }),
      TextStyle, Color, FontSize, Highlight.configure({ multicolor: true }), Subscript, Superscript, TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList, TaskItem.configure({ nested: true }), Picture, TableKit.configure({ table: { resizable: true, lastColumnResizable: false } }), CellColour, PageBreak,
    ],
    content: value,
    editorProps: {
      attributes: { class: `editor paper-editor ${small ? "min-h-[64px]" : "min-h-[460px]"}`, "aria-label": label, role: "textbox", "aria-multiline": "true" },
      transformPastedHTML: pasted,
      handlePaste: (_, e) => take(e.clipboardData?.files, Boolean(e.clipboardData?.types.includes("text/html"))),
      handleDrop: (_, e, __, moved) => !moved && take(e.dataTransfer?.files),
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });
  // A copied table from Excel also brings a picture of itself; the text is the better one
  const take = (files: FileList | undefined | null, text = false) => {
    const list = text ? [] : [...(files ?? [])].filter((f) => f.type.startsWith("image/"));
    (async () => { for (const f of list) { const src = await onPicture(f); if (src) editor?.chain().focus().setImage({ src, alt: f.name.replace(/\.\w+$/, "") }).run(); } })();
    return list.length > 0;
  };
  if (!editor) return <div className={`rounded-[10px] border border-ink/20 bg-white ${small ? "h-[86px]" : "h-[540px]"}`} />;
  return (
    <div ref={shell} onFocus={() => setActive(true)} onBlur={(e) => { if (!shell.current?.contains(e.relatedTarget as globalThis.Node) && !document.querySelector("dialog[open]")) setActive(false); }} className={`overflow-clip rounded-[10px] border bg-white ${locked ? "border-ink/10" : "border-ink/20 focus-within:border-gold"}`}>
      {!locked && (!small || active) && <Tools editor={editor} small={small} pick={take} />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Tools({ editor, small, pick }: { editor: Editor; small?: boolean; pick: (files: FileList | null) => boolean }) {
  const file = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState<"ink" | "mark" | "cell" | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [preeti, setPreeti] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const on = useEditorState({ editor, selector: ({ editor: e }) => ({
    kind: [1, 2, 3, 4].find((level) => e.isActive("heading", { level })) ?? 0, size: String(e.getAttributes("textStyle").fontSize ?? ""), ink: String(e.getAttributes("textStyle").color ?? ""),
    bold: e.isActive("bold"), italic: e.isActive("italic"), under: e.isActive("underline"), strike: e.isActive("strike"), sub: e.isActive("subscript"), sup: e.isActive("superscript"), mark: e.isActive("highlight"),
    left: e.isActive({ textAlign: "left" }), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }), justify: e.isActive({ textAlign: "justify" }),
    list: e.isActive("bulletList"), numbers: e.isActive("orderedList"), tasks: e.isActive("taskList"), quote: e.isActive("blockquote"), link: e.isActive("link"), table: e.isActive("table"), picture: e.isActive("image"), pictureAs: e.getAttributes("image") as { size?: string; place?: string },
    inList: e.can().liftListItem("listItem") || e.can().liftListItem("taskItem"), deeper: e.can().sinkListItem("listItem") || e.can().sinkListItem("taskItem"), undo: e.can().undo(), redo: e.can().redo(),
  }) });
  const go = () => editor.chain().focus();
  const tool = (label: string, Icon: typeof LuBold, act: () => void, active = false, off = false) => (
    <button key={label} type="button" title={label} aria-label={label} aria-pressed={active} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={act} className={`rounded-[7px] p-[7px] text-[16px] disabled:opacity-30 ${active ? "bg-gold text-navy" : "hover:bg-ink/10"}`}><Icon /></button>
  );
  const word = (label: string, act: () => void, active = false) => <button key={label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={act} aria-pressed={active} className={`rounded-[7px] px-2 py-1.5 text-[12.5px] font-medium ${active ? "bg-gold text-navy" : "hover:bg-ink/10"}`}>{label}</button>;
  const gap = <span aria-hidden className="mx-1 h-5 w-px bg-ink/15" />;
  const choose = "rounded-[7px] border border-ink/15 bg-page px-1.5 py-[5px] text-[12.5px]";
  const swatches = (list: [string, string][], pickOne: (c: string) => void) => (
    <div role="group" aria-label="Colours" className="flex flex-wrap items-center gap-1.5 border-t border-ink/10 px-1 py-2">
      {list.map(([c, n]) => <button key={n} type="button" title={n} aria-label={n} onMouseDown={(e) => e.preventDefault()} onClick={() => { pickOne(c); setMenu(null); }} className="h-6 w-6 rounded-full border border-ink/25" style={{ background: c || "linear-gradient(135deg, #fff 46%, #c62828 46%, #c62828 54%, #fff 54%)" }} />)}
      <label className="ml-1 flex items-center gap-2 text-[12.5px] text-soft">Any colour<input type="color" aria-label="Any colour" onChange={(e) => pickOne(e.target.value)} className="h-6 w-9 cursor-pointer rounded border border-ink/25 bg-page" /></label>
    </div>
  );
  /** Changes the chosen text and keeps bold, colours and everything else. Without a choice it opens a box to paste into. */
  const toNepali = () => {
    const { from, to, empty } = editor.state.selection;
    setSaid("");
    if (empty) return setPreeti("");
    editor.chain().focus().command(({ tr, state }) => {
      const found: { from: number; to: number; text: string; marks: readonly import("@tiptap/pm/model").Mark[] }[] = [];
      state.doc.nodesBetween(from, to, (node, pos) => { if (node.isText) { const a = Math.max(from, pos), b = Math.min(to, pos + node.nodeSize); found.push({ from: a, to: b, text: node.text!.slice(a - pos, b - pos), marks: node.marks }); } });
      if (found.every((f) => /[\u0900-\u097f]/.test(f.text) || !f.text.trim())) { setSaid("This text is Unicode already."); return false; }
      for (const f of found.reverse()) if (!/[\u0900-\u097f]/.test(f.text)) { const next = preetiToUnicode(f.text); if (next) tr.replaceWith(f.from, f.to, state.schema.text(next, f.marks)); }
      setSaid("Changed. Read it once, because rare letters can come out wrong. Undo brings the old text back.");
      return true;
    }).run();
  };
  return (
    <div className={`${small ? "" : "sticky top-[54px] z-10 lg:top-0"} rounded-t-[10px] border-b border-ink/10 bg-page px-1.5 py-1 text-ink`}>
      <div role="toolbar" aria-label="Text tools" className="flex flex-wrap items-center gap-0.5">
        <select aria-label="Kind of text" value={on.kind} onChange={(e) => { const n = Number(e.target.value); if (n) go().setHeading({ level: n as 1 }).run(); else go().setParagraph().run(); }} className={choose}><option value={0}>Normal</option><option value={1}>Title</option><option value={2}>Heading</option><option value={3}>Small heading</option><option value={4}>Tiny heading</option></select>
        <select aria-label="Size" value={sizes.includes(on.size) ? on.size : ""} onChange={(e) => (e.target.value ? go().setFontSize(e.target.value).run() : go().unsetFontSize().run())} className={choose}>{sizes.map((s) => <option key={s} value={s}>{s ? s.replace("pt", "") : "9.5"}</option>)}</select>
        {gap}
        {tool("Bold", LuBold, () => go().toggleBold().run(), on.bold)}{tool("Italic", LuItalic, () => go().toggleItalic().run(), on.italic)}{tool("Underline", LuUnderline, () => go().toggleUnderline().run(), on.under)}{tool("Cross out", LuStrikethrough, () => go().toggleStrike().run(), on.strike)}
        {tool("Text colour", LuBaseline, () => setMenu(menu === "ink" ? null : "ink"), menu === "ink" || Boolean(on.ink))}{tool("Highlight", LuHighlighter, () => setMenu(menu === "mark" ? null : "mark"), menu === "mark" || on.mark)}
        {tool("Small and low", LuSubscript, () => go().toggleSubscript().run(), on.sub)}{tool("Small and high", LuSuperscript, () => go().toggleSuperscript().run(), on.sup)}
        {gap}
        {tool("Left", LuAlignLeft, () => go().setTextAlign("left").run(), on.left)}{tool("Middle", LuAlignCenter, () => go().setTextAlign("center").run(), on.center)}{tool("Right", LuAlignRight, () => go().setTextAlign("right").run(), on.right)}{tool("Both sides", LuAlignJustify, () => go().setTextAlign("justify").run(), on.justify)}
        {gap}
        {tool("List", LuList, () => go().toggleBulletList().run(), on.list)}{tool("Numbered list", LuListOrdered, () => go().toggleOrderedList().run(), on.numbers)}{tool("Checklist", LuListChecks, () => go().toggleTaskList().run(), on.tasks)}
        {tool("Less indent", LuIndentDecrease, () => { if (!go().liftListItem("listItem").run()) go().liftListItem("taskItem").run(); }, false, !on.inList)}{tool("More indent", LuIndentIncrease, () => { if (!go().sinkListItem("listItem").run()) go().sinkListItem("taskItem").run(); }, false, !on.deeper)}
        {gap}
        {tool("Quote", LuTextQuote, () => go().toggleBlockquote().run(), on.quote)}{tool("Link", LuLink, () => setLink(editor.getAttributes("link").href ?? ""), on.link)}{tool("Picture", LuImage, () => file.current?.click())}{tool("Table", LuTable, () => go().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), on.table, on.table)}{tool("Line", LuMinus, () => go().setHorizontalRule().run())}{!small && tool("New page", LuSeparatorHorizontal, () => go().insertContent({ type: "pageBreak" }).run())}
        {gap}
        {tool("Change Preeti to Unicode", LuLanguages, toNepali)}{tool("Remove styles", LuRemoveFormatting, () => go().unsetAllMarks().clearNodes().run())}{tool("Undo", LuUndo2, () => go().undo().run(), false, !on.undo)}{tool("Redo", LuRedo2, () => go().redo().run(), false, !on.redo)}
      </div>
      {menu === "ink" && swatches(inks, (c) => (c ? go().setColor(c).run() : go().unsetColor().run()))}
      {menu === "mark" && swatches(marks, (c) => (c ? go().setHighlight({ color: c }).run() : go().unsetHighlight().run()))}
      {on.table && (
        <div className="flex flex-wrap items-center gap-0.5 border-t border-ink/10 pt-1 text-soft">
          {word("Row above", () => go().addRowBefore().run())}{word("Row below", () => go().addRowAfter().run())}{word("Column left", () => go().addColumnBefore().run())}{word("Column right", () => go().addColumnAfter().run())}{word("Join or split cells", () => go().mergeOrSplit().run())}{word("Head row", () => go().toggleHeaderRow().run())}{word("Cell colour", () => setMenu(menu === "cell" ? null : "cell"), menu === "cell")}{word("Delete row", () => go().deleteRow().run())}{word("Delete column", () => go().deleteColumn().run())}{word("Delete table", () => go().deleteTable().run())}
        </div>
      )}
      {menu === "cell" && on.table && swatches(marks, (c) => go().setCellAttribute("back", c || null).run())}
      {on.picture && <div className="flex flex-wrap items-center gap-0.5 border-t border-ink/10 pt-1 text-soft">{[["small", "Small"], ["medium", "Medium"], ["full", "Whole width"]].map(([v, n]) => word(n, () => go().updateAttributes("image", { size: v }).run(), on.pictureAs.size === v))}{gap}{[["left", "Left"], ["center", "Middle"], ["right", "Right"]].map(([v, n]) => word(n, () => go().updateAttributes("image", { place: v }).run(), on.pictureAs.place === v))}{gap}{word("Remove", () => go().deleteSelection().run())}</div>}
      {said && <p role="status" className="border-t border-ink/10 px-1.5 py-1.5 text-[12.5px] text-soft">{said}</p>}
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden aria-label="Picture from your computer" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      {link !== null && (
        <Dialog title="Link" onClose={() => setLink(null)}>
          <form onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); const to = link.trim(); const chain = go().extendMarkRange("link"); if (!to) chain.unsetLink().run(); else { const href = /^(https?:\/\/|mailto:|tel:)/i.test(to) ? to : to.includes("@") ? `mailto:${to}` : `https://${to}`; if (editor.state.selection.empty && !on.link) go().insertContent({ type: "text", text: to, marks: [{ type: "link", attrs: { href } }] }).run(); else chain.setLink({ href }).run(); } setLink(null); }}>
            <input autoFocus value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" aria-label="Address of the link" className={input} />
            <div className="mt-4 flex justify-end gap-2.5">{on.link && <button type="button" className={plain} onClick={() => { go().extendMarkRange("link").unsetLink().run(); setLink(null); }}>Remove link</button>}<button className={gold}>Save</button></div>
          </form>
        </Dialog>
      )}
      {preeti !== null && (
        <Dialog title="Change Preeti to Unicode" onClose={() => setPreeti(null)}>
          <div className="space-y-4">
            <p className="text-[14px] text-soft">Paste text that was typed in the Preeti font. Or select it in the paper first, then press the button.</p>
            <textarea autoFocus rows={4} value={preeti} onChange={(e) => setPreeti(e.target.value)} aria-label="Preeti text" placeholder="g]kfn" className={input} />
            {preeti.trim() && <p lang="ne" className="whitespace-pre-line rounded-[10px] border border-ink/15 px-4 py-3 text-[17px]">{preetiToUnicode(preeti)}</p>}
            {preeti.trim() && !looksLikePreeti(preeti) && <Message text="This does not look like Preeti. Check the result." />}
            <button type="button" disabled={!preeti.trim()} className={gold} onClick={() => { const rows = preetiToUnicode(preeti).split("\n").filter((r) => r.trim()); go().insertContent(rows.length === 1 ? { type: "text", text: rows[0] } : rows.map((r) => ({ type: "paragraph", content: [{ type: "text", text: r }] }))).run(); setPreeti(null); }}>Put it in the paper</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
