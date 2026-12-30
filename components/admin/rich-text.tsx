"use client";

import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";
import { LuBold, LuHeading2, LuHeading3, LuImage, LuItalic, LuLink, LuList, LuListOrdered, LuMinus, LuRedo2, LuTable, LuTextQuote, LuUnderline, LuUndo2 } from "react-icons/lu";
import { Picker } from "./media-picker";
import { Dialog, gold, input, plain } from "./ui";

export default function RichText({ value, onChange, canUpload, label, small, onPicture }: { value: string; onChange: (html: string) => void; canUpload: boolean; label: string; small?: boolean; /** For emails: pictures come from the computer, and are kept with the email. Gives back the address, or nothing. */ onPicture?: (file: File) => Promise<string | null> }) {
  // Pasted or dropped pictures
  const take = (files: FileList | undefined | null) => {
    const list = onPicture ? [...(files ?? [])].filter((f) => f.type.startsWith("image/")) : [];
    (async () => { for (const f of list) { const src = await onPicture!(f); if (src) editor?.chain().focus().setImage({ src, alt: f.name.replace(/\.\w+$/, "") }).run(); } })();
    return list.length > 0;
  };
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, autolink: true, defaultProtocol: "https" } }),
      Image,
      TableKit.configure({ table: { resizable: false } }),
    ],
    content: value,
    editorProps: { attributes: { class: `editor ${small ? "min-h-[120px]" : "min-h-[420px]"}`, "aria-label": label, role: "textbox", "aria-multiline": "true" }, handlePaste: (_, e) => take(e.clipboardData?.files), handleDrop: (_, e, __, moved) => !moved && take(e.dataTransfer?.files) },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });
  if (!editor) return <div className={`rounded-[10px] border border-ink/20 ${small ? "h-[170px]" : "h-[470px]"}`} />;
  return (
    <div className="rounded-[10px] border border-ink/20 bg-page focus-within:border-gold">
      <Toolbar editor={editor} canUpload={canUpload} small={small} pick={onPicture ? take : undefined} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor, canUpload, small, pick }: { editor: Editor; canUpload: boolean; small?: boolean; pick?: (files: FileList | null) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), link: e.isActive("link"), list: e.isActive("bulletList"), numbers: e.isActive("orderedList"), quote: e.isActive("blockquote"), table: e.isActive("table"), undo: e.can().undo(), redo: e.can().redo() }),
  });
  const go = () => editor.chain().focus();
  const tool = (label: string, Icon: typeof LuBold, act: () => void, active = false, off = false) => (
    <button key={label} type="button" title={label} aria-label={label} aria-pressed={active} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={act} className={`rounded-[7px] p-2 text-[17px] disabled:opacity-30 ${active ? "bg-gold text-navy" : "hover:bg-ink/10"}`}><Icon /></button>
  );
  const word = (label: string, act: () => void) => <button type="button" onClick={act} className="rounded-[7px] px-2 py-1.5 text-[12.5px] font-medium hover:bg-ink/10">{label}</button>;
  return (
    <div className={`${small ? "" : "sticky top-[54px] z-10 lg:top-0"} rounded-t-[10px] border-b border-ink/10 bg-page px-2 py-1.5`}>
      <div role="toolbar" aria-label="Text tools" className="flex flex-wrap items-center gap-0.5">
        {!small && tool("Heading", LuHeading2, () => go().toggleHeading({ level: 2 }).run(), on.h2)}
        {tool("Small heading", LuHeading3, () => go().toggleHeading({ level: 3 }).run(), on.h3)}
        {tool("Bold", LuBold, () => go().toggleBold().run(), on.bold)}
        {tool("Italic", LuItalic, () => go().toggleItalic().run(), on.italic)}
        {pick && tool("Underline", LuUnderline, () => go().toggleUnderline().run(), on.underline)}
        {tool("Link", LuLink, () => setLink(editor.getAttributes("link").href ?? ""), on.link)}
        {tool("List", LuList, () => go().toggleBulletList().run(), on.list)}
        {tool("Numbered list", LuListOrdered, () => go().toggleOrderedList().run(), on.numbers)}
        {!small && (
          <>
            {tool("Quote", LuTextQuote, () => go().toggleBlockquote().run(), on.quote)}
            {tool("Picture", LuImage, () => (pick ? file.current?.click() : setPicking(true)))}
            {!pick && tool("Table", LuTable, () => go().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), on.table, on.table)}
            {tool("Line", LuMinus, () => go().setHorizontalRule().run())}
          </>
        )}
        {tool("Undo", LuUndo2, () => go().undo().run(), false, !on.undo)}
        {tool("Redo", LuRedo2, () => go().redo().run(), false, !on.redo)}
      </div>
      {on.table && (
        <div className="flex flex-wrap items-center gap-0.5 border-t border-ink/10 pt-1 text-soft">
          {word("Add row", () => go().addRowAfter().run())}{word("Add column", () => go().addColumnAfter().run())}{word("Delete row", () => go().deleteRow().run())}{word("Delete column", () => go().deleteColumn().run())}{word("Delete table", () => go().deleteTable().run())}
        </div>
      )}
      {pick && <input ref={file} type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple hidden aria-label="Picture from your computer" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />}
      {picking && <Picker kind="image" canUpload={canUpload} onClose={() => setPicking(false)} onPick={(m) => { setPicking(false); const alt = prompt("Describe the picture in a few words, for Google and for people who cannot see it.", m.name.replace(/\.\w+$/, "")) ?? ""; go().setImage({ src: m.url, alt }).run(); }} />}
      {link !== null && (
        <Dialog title="Link" onClose={() => setLink(null)}>
          <form onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); const to = link.trim(); const chain = go().extendMarkRange("link"); if (!to) chain.unsetLink().run(); else { const href = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(to) ? to : to.includes("@") ? `mailto:${to}` : `https://${to}`; if (editor.state.selection.empty && !on.link) go().insertContent({ type: "text", text: to, marks: [{ type: "link", attrs: { href } }] }).run(); else chain.setLink({ href }).run(); } setLink(null); }}>
            <input autoFocus value={link} onChange={(e) => setLink(e.target.value)} placeholder="https:// or /portfolio" aria-label="Address of the link" className={input} />
            <div className="mt-4 flex justify-end gap-2.5">{on.link && <button type="button" className={plain} onClick={() => { go().extendMarkRange("link").unsetLink().run(); setLink(null); }}>Remove link</button>}<button className={gold}>Save</button></div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
