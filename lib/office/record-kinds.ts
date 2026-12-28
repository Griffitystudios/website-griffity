// Shared by the server and the forms. Keep this file free of server-only imports.
// Assets, announcements, meetings and procedures share one table. Each kind has its own fields.
export type FieldDef = { key: string; label: string; kind: "text" | "long" | "date" | "choice"; options?: string[]; required?: boolean };
export type KindDef = { label: string; plural: string; about: string; titleLabel: string; fields: FieldDef[]; path: string };
export const kinds: Record<string, KindDef> = {
  asset: { label: "Asset", plural: "Assets", path: "assets", about: "Laptops, phones, furniture and other things we own, and who has them.", titleLabel: "Name", fields: [
    { key: "category", label: "Kind (laptop, desk, phone...)", kind: "text" },
    { key: "serial", label: "Serial or ID number", kind: "text" },
    { key: "assigned", label: "Who has it", kind: "text" },
    { key: "status", label: "Status", kind: "choice", options: ["In use", "In store", "Being repaired", "Lost or gone"], required: true },
    { key: "note", label: "Note", kind: "long" }] },
  announcement: { label: "Announcement", plural: "Announcements", path: "announcements", about: "Short notes for the team. Pinned ones stay at the top of the start page.", titleLabel: "Title", fields: [
    { key: "body", label: "Message", kind: "long", required: true },
    { key: "pinned", label: "Keep at the top", kind: "choice", options: ["No", "Yes"] },
    { key: "audience", label: "Who sees it", kind: "choice", options: ["My department", "Everyone"] }] },
  meeting: { label: "Meeting", plural: "Meetings", path: "meetings", about: "Meetings, who came, and what was decided.", titleLabel: "Meeting", fields: [
    { key: "date", label: "Date", kind: "date", required: true },
    { key: "time", label: "Time", kind: "text" },
    { key: "place", label: "Place or link", kind: "text" },
    { key: "who", label: "Who came", kind: "long" },
    { key: "notes", label: "What was decided", kind: "long" }] },
  sop: { label: "Procedure", plural: "Procedures", path: "sops", about: "How we do things, step by step. Keep the version up to date.", titleLabel: "Title", fields: [
    { key: "version", label: "Version", kind: "text" },
    { key: "area", label: "Area", kind: "text" },
    { key: "body", label: "Steps", kind: "long", required: true }] },
};

