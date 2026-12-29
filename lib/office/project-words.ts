// Shared by the server and the screens. Keep this file free of server-only imports.
export const statuses = ["Not started", "Running", "Waiting for client", "On hold", "Done"] as const;
export const states = [["todo", "To do"], ["doing", "Doing"], ["review", "To check"], ["done", "Done"]] as const;
export type TaskState = (typeof states)[number]["0"];
export const priorities = [[3, "High"], [2, "Normal"], [1, "Low"]] as const;
export const percent = (done: number, all: number) => (all ? Math.round((done / all) * 100) : 0);
