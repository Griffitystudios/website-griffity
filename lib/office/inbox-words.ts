export type InboxKind = "message" | "application";
export const states = {
  message: ["New", "Answered", "Closed"],
  application: ["New", "Interview", "Answered", "Hired", "Rejected"],
} as const satisfies Record<InboxKind, readonly string[]>;
/** Files of applications are deleted after this many months. The rest stays until someone deletes it. */
export const CV_MONTHS = 12;
export type InboxLine = { id: number; at: number; name: string; email: string; subject: string; start: string; state: string; file: boolean };
export type InboxItem = InboxLine & { kind: InboxKind; phone: string; body: string; link: string; note: string; fileName: string; fileGone: boolean; mail: "sent" | "failed" | "waiting"; client: { id: number; name: string } | null; changed: string };
