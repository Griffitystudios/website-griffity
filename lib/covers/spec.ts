import "server-only";
import { createHash } from "node:crypto";
import type { Data } from "@/lib/cms/clean";
import type { Img } from "@/lib/cms/media";
import { AUTO, current } from "@/lib/cms/schema";
import { articleShapes, drawArticle, type ArticleShape, type ArticleSpec } from "./article";
import { drawProject, projectShapes, type ProjectShape, type ProjectSpec } from "./project";

/** Goes up when a drawing changes, so everyone gets the new pictures */
const EDITION = 2;

const s = (v: unknown) => (typeof v === "string" ? v : "");
const list = <T = string>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);

const hexOf = (v: unknown) => (/^#[0-9a-f]{6}$/i.test(s(v)) ? s(v).toLowerCase() : "");

/** "The 90 Minutes — Branding, Website & Marketing" becomes "The 90 Minutes". The type already says the rest. */
export const shortName = (name: string) => name.split(/\s+[—–|]\s+|\s+-\s+|:\s+/)[0] || name;

const cleanTitle = (title: string) => title.replace(/\s*[|–—]\s*Griffity Studios.*$/, "");
/** Words for the small picture: the part before ":" or "?" when that is short, otherwise none, and only the drawing shows */
export const shortWords = (title: string) => {
  const t = cleanTitle(title);
  const words = (t.includes(":") ? t.split(":")[0] : t.includes("?") ? `${t.split("?")[0]}?` : t).replace(/\s*\(.*?\)\s*$/, "").trim();
  return words.length <= 38 ? words : "";
};

export type Spec = { kind: "article"; data: ArticleSpec } | { kind: "project"; data: ProjectSpec };

/** What to draw for this article or project, or nothing when it has its own picture */
export function specOf(collection: string, id: number, d: Data): Spec | null {
  if (current(d, "cover") !== AUTO) return null;
  if (collection === "articles") return { kind: "article", data: { title: cleanTitle(s(d.title)) || "Your title", topic: s(d.topic) || "News", words: s(d.words) || shortWords(s(d.title)), photo: s(d.photo), turn: id % 3, colour: hexOf(d.colour) } };
  if (collection !== "projects") return null;
  const look = current(d, "look");
  const pieces = list<Data>(d.made).map((m) => ({ kind: s(m.kind), pictures: [s(m.picture), s(m.second)].filter(Boolean) })).filter((m) => m.kind && (m.pictures.length || m.kind === "Logo"));
  if (look === "Full project" && s(d.logo) && !pieces.some((p) => p.kind === "Logo")) pieces.unshift({ kind: "Logo", pictures: [] });
  return { kind: "project", data: {
    name: shortName(s(d.name)) || "Project name", type: s(d.type), look, logo: s(d.logo), colour: hexOf(d.colour), pictures: look === "Full project" ? [] : list(d.shots).slice(0, 3),
    question: look === "AI" ? s(d.question) : "", answer: look === "AI" ? s(d.answer) : "", pieces: look === "Full project" ? pieces : [], fallback: s(d.image),
  } };
}

export const codeOf = (spec: Spec) => createHash("sha256").update(JSON.stringify([EDITION, spec])).digest("base64url").replace(/[-_]/g, "0").slice(0, 14);
export const shapesOf = (kind: Spec["kind"]) => (kind === "article" ? articleShapes : projectShapes) as Record<string, { w: number; h: number; px: number; jpg?: boolean }>;
export const draw = (spec: Spec, shape: string) => (spec.kind === "article" ? drawArticle(spec.data, shape as ArticleShape) : drawProject(spec.data, shape as ProjectShape));

/** The addresses of all pictures. The code in them changes with the content, so browsers can keep them for good. */
export function coversOf(spec: Spec, id: number): Record<string, Img> {
  const code = codeOf(spec);
  return Object.fromEntries(Object.entries(shapesOf(spec.kind)).map(([name, o]) => [name, { src: `/covers/${spec.kind}-${id}-${name}-${code}.${o.jpg ? "jpg" : "webp"}`, width: o.px, height: Math.round((o.px * o.h) / o.w) }]));
}
