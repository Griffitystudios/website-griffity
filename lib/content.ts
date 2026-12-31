import "server-only";
import { draftMode } from "next/headers";
import { cache } from "react";
import { ready } from "@/content/site";
import { currentUser, usesWebsite } from "@/lib/admin/auth";
import type { ArticleItem } from "@/types";
import type { Data } from "./cms/clean";
import { one } from "./cms/db";
import { img, type Img } from "./cms/media";
import { current, orderWays, SYSTEM } from "./cms/schema";
import { getItem, getPageRow, listItems } from "./cms/store";
import { coversOf, shortName, specOf } from "./covers/spec";

// Everything the public pages show comes through here. Visitors only ever get published content.
// People who press "Preview" in the admin panel see drafts too.

export const isPreview = cache(async () => {
  try {
    return (await draftMode()).isEnabled && (await currentUser().then((u) => u !== null && !u.mustSetCode && usesWebsite(u)));
  } catch {
    return false; // outside a page, for example in the sitemap
  }
});

const s = (v: unknown) => (typeof v === "string" ? v : "");
const list = <T = string>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);

const entries = cache(async (collection: string) => {
  const preview = await isPreview();
  return listItems(collection).map((i) => ({ ...i, posted: new Date(i.createdAt).toISOString().slice(0, 10) })).flatMap((i) => (preview ? [{ id: i.id, posted: i.posted, slug: i.slug, data: i.draft }] : i.live ? [{ id: i.id, posted: i.posted, slug: i.liveSlug!, data: i.live }] : []));
});
const page = cache(async (key: string): Promise<Data> => {
  const row = getPageRow(key);
  return (row && ((await isPreview()) ? row.draft : row.live)) ?? {};
});

/** Where a page lives now, when its address was changed in the admin panel. */
export function movedTo(collection: string, slug: string): string | null {
  const old = one<{ item_id: number }>("SELECT item_id FROM old_addresses WHERE collection = ? AND slug = ?", collection, slug);
  return (old && getItem(collection, old.item_id)?.liveSlug) || null;
}

// ----- Company details, on every page -----

export type Company = { legalName: string; email: string; careersEmail: string; phones: string[]; address: string; map: string; hours: string; techBehemoths: string; menu: { label: string; href: string }[]; socials: Record<"facebook" | "instagram" | "tiktok" | "youtube" | "x" | "linkedin" | "whatsapp", string> };
export const getCompany = cache(async (): Promise<Company> => {
  const d = await page("company");
  // "Products" is in the menu by itself while there is something to show
  const menu = list<{ label: string; href: string }>(d.menu).map((m) => (/^\/(#contact-us|contact)\/?$/.test(m.href) ? { ...m, href: "/contact-us" } : m)), after = menu.findIndex((m) => m.href === "/portfolio") + 1 || menu.length;
  if (!menu.some((m) => m.href === "/products") && (await getProducts()).length) menu.splice(after, 0, { label: "Products", href: "/products" });
  return {
    legalName: s(d.legalName), email: s(d.email), careersEmail: s(d.careersEmail), phones: list(d.phones), address: s(d.address), map: s(d.map), hours: s(d.hours), techBehemoths: s(d.techBehemoths), menu,
    socials: { facebook: s(d.facebook), instagram: s(d.instagram), tiktok: s(d.tiktok), youtube: s(d.youtube), x: s(d.x), linkedin: s(d.linkedin), whatsapp: s(d.whatsapp) },
  };
});

// ----- Pages -----

export type Title = { white: string; gold: string };
const title = (d: Data, name: string): Title => ({ white: s(d[`${name}Title`]), gold: s(d[`${name}Gold`]) });
export type Scene = { video: string; image: string; videoPhone: string; imagePhone: string };
/** The videos that come with the website keep their names. A new number here makes every browser fetch them again. */
const VIDEOS = 2;
const fresh = (url: string) => (url.startsWith("/video/") ? `${url}?v=${VIDEOS}` : url);
const scene = (d: Data, name: string): Scene => {
  const video = s(d[`${name}Video`]), image = s(d[`${name}Image`]);
  return { video: fresh(video), image: fresh(image), videoPhone: fresh(s(d[`${name}VideoPhone`]) || video), imagePhone: fresh(s(d[`${name}ImagePhone`]) || image) };
};
const seo = (d: Data) => ({ title: s(d.seoTitle), description: s(d.seoDescription) });

export const getHome = cache(async () => {
  const d = await page("home");
  return {
    night: scene(d, "night"), day: scene(d, "day"),
    about: { ...title(d, "about"), text: s(d.aboutText), numbers: list<{ value: string; label: string }>(d.numbers) },
    services: title(d, "services"), portfolio: title(d, "portfolio"), testimonials: title(d, "testimonials"), consultation: title(d, "consultation"),
    insights: { ...title(d, "insights"), text: s(d.insightsText) },
    faqs: { ...title(d, "faqs"), text: s(d.faqsText) },
    // Homepages saved before the products have no words for them yet
    products: { ...(d.productsTitle || d.productsGold ? title(d, "products") : { white: "Ready for", gold: "You," }), text: "productsText" in d ? s(d.productsText) : "Made in our studio, under our own name." },
    film: [list(d.film1), list(d.film2)].map((strip) => strip.map(img).filter((x): x is Img => Boolean(x))),
    seo: seo(d),
  };
});
export const getPortfolioPage = cache(async () => {
  const d = await page("portfolioPage");
  return { title: title(d, "page"), intro: s(d.intro), stepsTitle: s(d.stepsTitle), steps: list<{ title: string; text: string }>(d.steps), seo: seo(d) };
});
export const getProductsPage = cache(async () => {
  const d = await page("productsPage");
  return { title: title(d, "page"), intro: s(d.intro), seo: seo(d) };
});
export const getInsightsPage = cache(async () => {
  const d = await page("insightsPage");
  return { title: title(d, "page"), intro: s(d.intro), seo: seo(d) };
});
export const getCareersPage = cache(async () => {
  const d = await page("careersPage");
  const text = Object.fromEntries(["heroTitle", "heroScript", "heroText", "storyStart", "storyGold", "storyEnd", "storyText", "photosText", "noJobs", "mailText", "photo1Focus", "photo2Focus"].map((k) => [k, s(d[k])]));
  return { ...(text as Record<"heroTitle" | "heroScript" | "heroText" | "storyStart" | "storyGold" | "storyEnd" | "storyText" | "photosText" | "noJobs" | "mailText" | "photo1Focus" | "photo2Focus", string>), heroImage: img(d.heroImage), heroImagePhone: img(d.heroImagePhone) ?? img(d.heroImage), photo1: img(d.photo1), photo2: img(d.photo2), seo: seo(d) };
});
export const getPolicy = async (key: "terms" | "privacy" | "cookies") => {
  const d = await page(key);
  return { updated: s(d.updated), sections: list<{ title: string; body: string }>(d.sections) };
};

// ----- Lists -----

export type Project = {
  slug: string; name: string; /** Without the part after a dash */ short: string; lines: [string, string]; type: string; groups: string[]; home: boolean; summary: string; /** The same picture in the shape that each place needs */ pics: Pics; /** Drawn by itself, so it needs no cropping help */ drawn: boolean; focus: string; artwork: boolean; mainBelow: boolean; pictures: Img[];
  client: string; year: string; tech: string; website: string; services: string[]; brief: string; solution: string; result: string; results: { value: string; label: string }[]; quote: string; quoteName: string; team: { role: string; name: string }[]; article: string; made: Made[];
};
export type Made = { name: string; pictures: Img[]; text: string };
export type Pics = Record<"tall" | "card" | "small" | "home" | "closed" | "top" | "page" | "share", Img>;
export const getProjects = cache(async (): Promise<Project[]> => {
  const articles = new Set((await entries("articles")).map((a) => a.slug));
  return (await entries("projects")).flatMap(({ id, slug, data: d }) => {
    const spec = specOf("projects", id, d);
    const image = img(d.image);
    if (!spec && !image) return []; // a draft without its own picture cannot be shown yet
    const pics = (spec ? coversOf(spec, id) : { tall: image, card: image, small: image, home: image, closed: image, top: image, page: image, share: image }) as Pics;
    const made = list<Data>(d.made).map((m) => ({ name: s(m.title) || (s(m.kind) === "Something else" ? "" : s(m.kind)), pictures: [img(m.picture), img(m.second)].filter((x): x is Img => Boolean(x)), text: s(m.text) })).filter((m) => m.name && (m.pictures.length || ready(m.text)));
    const name = s(d.name);
    const gold = s(d.gold) && name.endsWith(s(d.gold)) && s(d.gold) !== name ? s(d.gold) : name.includes(" ") ? name.split(" ").pop()! : "";
    return [{
      slug, name, short: shortName(name), made, pics, drawn: Boolean(spec), lines: gold ? [name.slice(0, -gold.length).trim(), gold] : ["", name], type: s(d.type).toUpperCase(), groups: list(d.groups).length ? list(d.groups) : [s(d.group)].filter(Boolean), home: d.home === true, summary: s(d.summary), focus: spec ? "50% 50%" : s(d.focus) || "50% 50%", artwork: !spec && d.artwork === true, mainBelow: d.mainBelow !== false,
      pictures: list(d.pictures).map(img).filter((x): x is Img => Boolean(x)), client: s(d.client), year: s(d.year), tech: s(d.tech), website: s(d.website), services: list(d.services), brief: s(d.brief), solution: s(d.solution), result: s(d.result),
      results: list(d.results), quote: s(d.quote), quoteName: s(d.quoteName), team: list(d.team), article: articles.has(s(d.article)) ? s(d.article) : "",
    }];
  });
});

/** One picture for dark, and maybe another one for light */
export type Both = { dark: Img; light?: Img };
export type Product = {
  slug: string; name: string; lines: [string, string]; kind: string; /** A system or app. Everything else is something to hold. */ system: boolean; home: boolean; summary: string; focus: string; picture: Both; phone?: Both; pictures: Img[];
  price: string; priceNote: string; form: boolean; button: string; out: boolean; delivery: string; about: string; details: { name: string; value: string }[]; points: { title: string; text: string; picture?: Both }[]; inside: string[]; seo: { title: string; description: string };
};
const both = (dark: unknown, light: unknown): Both | undefined => { const a = img(dark) ?? img(light); return a && { dark: a, light: img(light) }; };
export const getProducts = cache(async (): Promise<Product[]> =>
  (await entries("products")).flatMap(({ slug, data: d }) => {
    const picture = both(d.image, d.imageLight), name = s(d.name), system = current(d, "layout") === SYSTEM;
    if (!picture) return []; // a draft without a picture cannot be shown yet
    const gold = s(d.gold) && name.endsWith(s(d.gold)) && s(d.gold) !== name ? s(d.gold) : name.includes(" ") ? name.split(" ").pop()! : "";
    const price = ready(s(d.price)) ? s(d.price) : "";
    return [{
      slug, name, lines: gold ? [name.slice(0, -gold.length).trim(), gold] : ["", name], kind: s(d.kind).toUpperCase(), system, home: d.home !== false, summary: s(d.summary), focus: s(d.focus) || "50% 50%", picture, phone: system ? both(d.phone, d.phoneLight) : undefined, pictures: list(d.pictures).map(img).filter((x): x is Img => Boolean(x)),
      price, priceNote: price ? s(d.priceNote) : "", form: current(d, "order") === orderWays[1], button: s(d.button) || (system ? "ASK FOR A DEMO" : price ? "ORDER" : "ASK US"), out: d.out === true, delivery: system ? "" : s(d.delivery), about: s(d.about),
      details: system ? [] : list<{ name: string; value: string }>(d.details).filter((x) => x.name && ready(x.value)), points: system ? list<Data>(d.points).map((x) => ({ title: s(x.title), text: s(x.text), picture: both(x.picture, x.light) })).filter((x) => x.title) : [], inside: system ? list(d.inside) : [], seo: seo(d),
    }];
  }));

export type Job = { id: string; title: string; type: string; location: string; description: string; aboutRole: string; responsibilities: string[]; requirements: string[]; /** The day it was made, 2026-12-31 */ posted: string };
export const getJobs = cache(async (): Promise<Job[]> =>
  (await entries("jobs")).map(({ slug, posted, data: d }) => ({ posted, id: slug, title: s(d.title), type: s(d.type), location: s(d.location), description: s(d.description), aboutRole: s(d.aboutRole), responsibilities: list(d.responsibilities), requirements: list(d.requirements) })));

export type Testimonial = { quote: string; name: string; role: string; company: string; photo?: Img };
export const getTestimonials = cache(async (): Promise<Testimonial[]> =>
  (await entries("testimonials")).map(({ data: d }) => ({ quote: s(d.quote), name: s(d.name), role: s(d.role), company: s(d.company), photo: img(d.photo) })).filter((t) => ready(t.quote)));

export type Client = { name: string; logo: string };
export const getClients = cache(async () => {
  const clients = (await entries("clients")).map(({ data: d }) => ({ name: s(d.name).toUpperCase(), logo: s(d.logo), middle: d.place === "In the middle" })).filter((c) => c.logo);
  return { side: clients.filter((c) => !c.middle), middle: clients.filter((c) => c.middle) };
});

export const getAwards = cache(async () => (await entries("awards")).slice(0, 3).map(({ data: d }) => ({ lines: s(d.name).toUpperCase().split(" ").filter(Boolean), year: s(d.year) })));

export type Service = { name: string; short: string; text: string; items: string[]; photo?: Img };
/** Older entries were typed in capitals. "UI/UX DESIGN" becomes "UI/UX design"; anything typed normally stays as it is. */
const calm = (t: string) => (t !== t.toUpperCase() ? t : t.charAt(0) + t.slice(1).toLowerCase()).replace(/\b(ui\/ux|ar\/vr|seo|crm|cms|api|ai|3d)\b/gi, (w) => w.toUpperCase());
export const getServices = cache(async (): Promise<Service[]> => (await entries("services")).map(({ data: d }) => ({ name: s(d.name).toUpperCase(), short: s(d.short).toUpperCase(), text: s(d.text), items: list(d.items).map(calm), photo: img(d.photo) })));

export type Faqs = { topic: string; items: { q: string; a: string }[] }[];
export const getFaqs = cache(async (): Promise<Faqs> => {
  const groups: Faqs = [];
  for (const { data: d } of await entries("faqs")) {
    const topic = s(d.topic) || "General";
    let group = groups.find((g) => g.topic === topic);
    if (!group) groups.push((group = { topic, items: [] }));
    group.items.push({ q: s(d.question), a: s(d.answer) });
  }
  return groups;
});

// ----- Articles -----

export type Article = ArticleItem & { content: string };
const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#(?:x([\da-f]+)|(\d+));/gi, (_, h, n) => String.fromCodePoint(h ? parseInt(h, 16) : Number(n))).replace(/\s+/g, " ").trim();
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });

export const getArticles = cache(async (): Promise<Article[]> => {
  const preview = await isPreview();
  const now = today();
  return (await entries("articles"))
    .filter(({ data: d }) => preview || s(d.date) <= now) // a later date publishes itself on that day
    .map(({ id, slug, data: d }) => {
      const content = s(d.body);
      const first = [...content.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1])).find(Boolean) ?? "";
      const spec = specOf("articles", id, d);
      const own = img(d.image);
      const covers = spec ? coversOf(spec, id) : own ? { share: own, card: own, list: own } : undefined;
      return { id: String(id), slug, title: s(d.title), excerpt: first, description: s(d.seoDescription) || undefined, publishedAt: s(d.date) || now, author: s(d.author), readTime: Math.max(1, Math.round(plain(content).split(" ").length / 200)), tags: list(d.tags), imageUrl: covers?.share.src, covers: covers as ArticleItem["covers"], drawn: Boolean(spec), category: s(d.category), topic: s(d.topic) || "News", content };
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || Number(b.id) - Number(a.id));
});
export const getArticle = async (slug: string) => (await getArticles()).find((a) => a.slug === slug) ?? null;

export const showDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const isoDate = (day: string) => new Date(`${day}T00:00:00Z`).toISOString();
