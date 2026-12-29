import "server-only";
import { all } from "@/lib/cms/db";

export type Person = { id: number; name: string; email: string; department: number | null; active: boolean };
/** Everyone who can sign in to the office, for lists where work is given to someone */
export const getPeople = () => all<{ id: number; name: string; email: string; department: number | null; active: number }>("SELECT id, name, email, department_id AS department, active FROM users ORDER BY name COLLATE NOCASE").map((p): Person => ({ ...p, active: p.active === 1 }));
export const nameOf = (id: number | null | undefined, people = getPeople()) => people.find((p) => p.id === id)?.name ?? "";
export type Pick = { id: number; name: string };
export const activePeople = (): Pick[] => getPeople().filter((p) => p.active).map(({ id, name }) => ({ id, name }));
