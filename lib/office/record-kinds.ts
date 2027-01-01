// Shared by the server and the forms. Keep this file free of server-only imports.
// Announcements and procedures share one table. Each kind has its own fields.
export type FieldDef = { key: string; label: string; kind: "text" | "long" | "date" | "choice"; options?: string[]; required?: boolean };
export type KindDef = { label: string; plural: string; about: string; titleLabel: string; fields: FieldDef[]; path: string };
export const kinds: Record<string, KindDef> = {
  announcement: { label: "Announcement", plural: "Announcements", path: "announcements", about: "Short notes for the team. Pinned ones stay at the top of the start page.", titleLabel: "Title", fields: [
    { key: "body", label: "Message", kind: "long", required: true },
    { key: "pinned", label: "Keep at the top", kind: "choice", options: ["No", "Yes"] },
    { key: "audience", label: "Who sees it", kind: "choice", options: ["My department", "Everyone"] }] },
  sop: { label: "Procedure", plural: "Procedures", path: "sops", about: "How we do things, step by step. Keep the version up to date.", titleLabel: "Title", fields: [
    { key: "version", label: "Version", kind: "text" },
    { key: "area", label: "Area", kind: "text" },
    { key: "body", label: "Steps", kind: "long", required: true }] },
};

