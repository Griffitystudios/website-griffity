import "server-only";
import { products, productsPage } from "@/content/start/products";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import html from "remark-html";
import { jobs } from "@/content/start/jobs";
import { cookies, privacy, terms, updated, type Section } from "@/content/start/legal";
import { projects } from "@/content/start/projects";
import { awards, contact, faqs, menu, middleClients, numbers, services, sideClients, socials, steps, techBehemoths, testimonials } from "@/content/start/site";
import { clean, slugify, type Data } from "./clean";
import { all, db, one, run, together } from "./db";
import { addWebsiteFiles } from "./media";
import { AUTO, collections, getCollection, getPage, officeStart, OWN, startRoles } from "./schema";

const isoDay = (value: string) => {
  const n = String(value).split(/[-/]/).map(Number);
  if (n.length !== 3 || n.some(Number.isNaN)) return "2025-01-01";
  const [y, m, d] = n[0] > 31 ? n : [n[2], n[0], n[1]];
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

/** The articles came with 24 categories. The website groups them into five topics. */
const topicOf = (category: string) =>
  /company|industry|ranking/i.test(category) ? "News" : /brand/i.test(category) ? "Branding" : /seo|marketing|inspiration/i.test(category) ? "Marketing" : /design/i.test(category) ? "Design" : "Tech";

const same = (text: string) => slugify(text.replace(/<[^>]+>/g, "").replace(/&#x26;|&amp;/g, "&").replace(/&#x([\da-f]+);/gi, " "));

async function articles() {
  const folder = path.join(process.cwd(), "articles");
  const list: { slug: string; old: string; data: Data }[] = [];
  for (const file of readdirSync(folder).reverse()) {
    const { data: d, content } = matter(readFileSync(path.join(folder, file), "utf8"));
    const old = file.replace(/\.md$/, "");
    const title = String(d.title || old);
    // The page shows the title itself, so drop it when the article starts by repeating it
    const body = String(await remark().use(remarkGfm).use(html).process(content.trim())).replace(/^\s*<h1>([\s\S]*?)<\/h1>/, (all, text) => (same(title).includes(same(text)) || same(text).includes(same(title)) ? "" : all));
    list.push({
      slug: d.slug || old, old,
      data: { title, body, cover: AUTO, image: d.imageUrl ? decodeURIComponent(d.imageUrl) : "", topic: aboutAi({ title, topic: topicOf(d.category ?? "") }) ? "AI" : topicOf(d.category ?? ""), category: d.category ?? "", date: isoDay(d.date), author: d.author || "Griffity Studios", tags: d.tags ?? [], seoDescription: d.description ?? "" },
    });
  }
  return list.sort((a, b) => String(a.data.date).localeCompare(String(b.data.date)));
}

const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/[\w.]+@[\w.]+\w/g, (m) => `<a href="mailto:${m}">${m}</a>`)
  .replace(/tools\.google\.com\/[\w/]+/g, (m) => `<a href="https://${m}">${m}</a>`);
const policy = (sections: Section[]) => ({
  updated,
  sections: sections.map((s) => ({
    title: s.title,
    body: s.blocks.map((b) => (b.heading ? `<h3>${safe(b.heading)}</h3>` : b.list ? (/^contact/i.test(s.title) ? b.list.map((x) => `<p>${safe(x)}</p>`).join("") : `<ul>${b.list.map((x) => `<li><p>${safe(x)}</p></li>`).join("")}</ul>`) : `<p>${safe(b.text!)}</p>`)).join(""),
  })),
});

const video = (name: string) => ({ [`${name}Video`]: `/video/durbar-${name}.mp4`, [`${name}Image`]: `/video/durbar-${name}.jpg`, [`${name}VideoPhone`]: `/video/durbar-${name}-phone.mp4`, [`${name}ImagePhone`]: `/video/durbar-${name}-phone.jpg` });
const works = (names: string) => names.split(" ").map((n) => `/images/works/${n}.jpg`);

const pageData: Record<string, Data> = {
  home: {
    ...video("night"), ...video("day"),
    aboutTitle: "Every Dream", aboutGold: "needs a Team,", aboutText: "We’re a tech studio from Nepal, creating digital products that mean something, not just to us, but to the people who dreamt it.", numbers,
    servicesTitle: "Bringing vision to", servicesGold: "Life,",
    film1: works("magazine bizcards calendar aitc socials wardrobe eureka"), film2: works("felt-cactus mystique cards grizza ghutghut eureka wardrobe"),
    portfolioTitle: "Built by", portfolioGold: "Griffity,", productsTitle: "Ready for", productsGold: "You,", productsText: "Made in our studio, under our own name.", testimonialsTitle: "Words from our", testimonialsGold: "Clients.",
    insightsTitle: "The", insightsGold: "Insights,", insightsText: "Writing about design, code, and everything in between.",
    faqsTitle: "Questions,", faqsGold: "answered.", faqsText: "Ask Amber like you would ask a friend. Pick a question and she answers.",
    consultationTitle: "Book a free", consultationGold: "Consultation.",
    seoTitle: "Griffity Studios | Creative Branding & Web Development Nepal",
    seoDescription: "Creative agency in Nepal specializing in branding, web design, video production, and digital marketing. Award-winning solutions to transform your brand.",
  },
  portfolioPage: {
    pageTitle: "Selected", pageGold: "Works", intro: "A selection of products, brands, and ideas we’ve brought to life.", stepsTitle: "From first talk to launch", steps,
    seoTitle: "Portfolio | Branding, Web & Design Work | Griffity Studios",
    seoDescription: "Selected branding, web, app, product and 3D work by Griffity Studios, a creative and tech studio in Lalitpur, Nepal.",
  },
  insightsPage: {
    pageTitle: "The", pageGold: "Insights", intro: "Writing about design, code, and everything in between.",
    seoTitle: "Blog | Tech Insights & Tutorials | Griffity Studios",
    seoDescription: "Latest insights, tutorials, and best practices in web development, branding, design, and technology from Griffity Studios.",
  },
  careersPage: {
    heroImage: "/images/careers/team-table-wide.jpg", heroImagePhone: "/images/careers/team-table-tall.jpg",
    heroTitle: "one team.", heroScript: "endless stories.", heroText: "together, we create. together, we shine.",
    storyStart: "We’re more than colleagues, we’re", storyGold: "a family that dreams, creates, and grows", storyEnd: "side by side.",
    storyText: "Every idea we share, every laugh we exchange, and every challenge we overcome is part of our story, a story we’re proud to write, together.",
    photo1: "/images/careers/team-laughing.jpg", photo2: "/images/careers/office-meeting.jpg", photo2Focus: "78% 50%", photosText: "Together with Heart & Soul",
    noJobs: "We have no open jobs right now. You can still write to us.", mailText: "Send mail for any inquiries.",
    seoTitle: "Join Griffity Studios | Careers in Nepal",
    seoDescription: "Join Griffity Studios Nepal. Explore career opportunities in branding, design, development, and digital marketing.",
  },
  terms: policy(terms), privacy: policy(privacy), cookies: policy(cookies),
  company: { legalName: "Griffity Studios Pvt. Ltd.", ...contact, ...socials, techBehemoths, menu },
};

/** One article from before the topic "AI" existed */
const aboutAi = (d: Data) => d.topic === "Tech" && /^How AI is Changing/i.test(String(d.title));

/** Changes to databases made by an earlier version of the panel. */
export function updateOldDatabase() {
  const { user_version: version } = one<{ user_version: number }>("PRAGMA user_version")!;
  if (version < 1 || version >= 14) return;
  together(() => {
    // The first hero videos had a slow camera zoom. Until the real ones are uploaded, the still pictures show instead
    const page = one<{ draft: string; live: string }>("SELECT draft, live FROM pages WHERE key = 'home'");
    if (page && version < 4) {
      const still = (json: string) => JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(json)).map(([k, v]) => [k, typeof v === "string" && /^\/video\/hero-(night|day)(-phone)?\.mp4$/.test(v) ? "" : v])));
      run("UPDATE pages SET draft = ?, live = ? WHERE key = 'home'", still(page.draft), still(page.live));
    }

    // Services got a photo each, and AI was added to the list
    if (version < 5) for (const { id, slug, draft, live } of all<{ id: number; slug: string; draft: string; live: string | null }>("SELECT id, slug, draft, live FROM items WHERE collection = 'services'")) {
      const photo = services.find((x) => slugify(x.name) === slug)?.photo;
      const add = (json: string) => { const d = JSON.parse(json); return JSON.stringify({ ...d, photo: d.photo || photo || "" }); };
      run("UPDATE items SET draft = ?, live = ? WHERE id = ?", add(draft), live && add(live), id);
    }
    const ai = services.find((x) => x.name === "AI SOLUTIONS")!;
    const slug = slugify(ai.name);
    const json = JSON.stringify(clean({ ...ai }, getCollection("services")!.fields, true));
    const now = Date.now();
    if (version < 5) run("INSERT OR IGNORE INTO items (collection, slug, position, draft, live, live_slug, created_at, updated_at, updated_by, published_at) SELECT 'services', ?, COALESCE(MAX(position), -1) + 1, ?, ?, ?, ?, ?, 'Update', ? FROM items WHERE collection = 'services'", slug, json, json, slug, now, now, now);
    // Everyone could already sign in; now they can also use the new office parts
    if (version < 3) for (const role of all<{ id: number; name: string; about: string; permissions: string }>("SELECT id, name, about, permissions FROM roles WHERE admin = 0")) {
      const has = JSON.parse(role.permissions);
      const isHr = role.name === "HR";
      const added = version < 2 ? officeStart : { team: 1 };
      run("UPDATE roles SET permissions = ?, about = ? WHERE id = ?", JSON.stringify({ ...added, ...(isHr && { team: 3 }), ...has }), isHr && role.about === "Jobs and the careers page." ? startRoles.find((r) => r.name === "HR")!.about : role.about, role.id);
    }
    // Pictures that draw themselves. All articles start with them and keep their old picture stored; projects keep the picture they have
    for (const { id, collection, draft, live } of all<{ id: number; collection: string; draft: string; live: string | null }>("SELECT id, collection, draft, live FROM items WHERE collection IN ('articles', 'projects')")) {
      const change = (json: string) => { const d = JSON.parse(json); return JSON.stringify(collection === "articles" ? { ...d, cover: d.cover || AUTO, topic: aboutAi(d) ? "AI" : d.topic } : { ...d, cover: d.cover || (d.image ? OWN : AUTO), groups: d.groups ?? [d.group].filter(Boolean) }); };
      run("UPDATE items SET draft = ?, live = ? WHERE id = ?", change(draft), live && change(live), id);
    }
    // One super admin role, a role for the owners, and projects for everyone who works here
    if (version < 6) {
      run("UPDATE roles SET name = 'Super admin', about = ? WHERE admin = 1 AND name = 'Admin'", startRoles[0].about);
      const owner = startRoles.find((r) => r.name === "Owner")!;
      run("INSERT OR IGNORE INTO roles (name, about, permissions) VALUES (?, ?, ?)", owner.name, owner.about, JSON.stringify(owner.permissions));
      for (const role of all<{ id: number; name: string; permissions: string }>("SELECT id, name, permissions FROM roles WHERE name IN ('Staff', 'HR', 'Editor')")) {
        const has = JSON.parse(role.permissions);
        // A new panel once gave editors of the website salaries, invoices and letters by mistake
        if (role.name === "Editor" && has.payroll === 3 && has.money === 3) Object.assign(has, { payroll: 0, money: 0, letters: 0, work: 1, records: 1 });
        run("UPDATE roles SET permissions = ? WHERE id = ?", JSON.stringify({ ...has, work: has.work || 1, records: has.records || 1 }), role.id);
      }
    }
    // Email came with its own permission. Owners get it; for every other role an admin turns it on.
    const owner = one<{ id: number; permissions: string }>("SELECT id, permissions FROM roles WHERE name = 'Owner' AND admin = 0");
    if (owner && version < 8) run("UPDATE roles SET permissions = ? WHERE id = ?", JSON.stringify({ email: 3, ...JSON.parse(owner.permissions) }), owner.id);
    // The same for board meetings: only the owners
    if (owner && version < 9) { const has = one<{ permissions: string }>("SELECT permissions FROM roles WHERE id = ?", owner.id)!.permissions; run("UPDATE roles SET permissions = ? WHERE id = ?", JSON.stringify({ board: 3, ...JSON.parse(has) }), owner.id); }
    // Offers, contracts, salary papers and warnings: owners and HR
    if (version < 10) for (const role of all<{ id: number; permissions: string }>("SELECT id, permissions FROM roles WHERE name IN ('Owner', 'HR') AND admin = 0")) run("UPDATE roles SET permissions = ? WHERE id = ?", JSON.stringify({ staffpapers: 3, ...JSON.parse(role.permissions) }), role.id);
    // Products, with their permission. The first three are drafts, so nothing on the website changes.
    if (version < 11) {
      for (const role of all<{ id: number; name: string; permissions: string }>("SELECT id, name, permissions FROM roles WHERE admin = 0")) { const has = JSON.parse(role.permissions); run("UPDATE roles SET permissions = ? WHERE id = ?", JSON.stringify({ products: has.projects ?? 0, ...has }), role.id); }
      addProducts("Update");
    }
    // The busy Durbar Square takes the place of the first videos. Everything else on the homepage stays, and the old videos stay in the library
    if (version < 12 && page) {
      const now = one<{ draft: string; live: string }>("SELECT draft, live FROM pages WHERE key = 'home'")!;
      const busy = (json: string) => JSON.stringify({ ...JSON.parse(json), ...video("night"), ...video("day") });
      run("UPDATE pages SET draft = ?, live = ? WHERE key = 'home'", busy(now.draft), busy(now.live));
    }
    // Messages and applications from the website, and its visitors
    if (version < 13) for (const role of all<{ id: number; name: string; permissions: string }>("SELECT id, name, permissions FROM roles WHERE admin = 0")) {
      const more = /^owner$/i.test(role.name) ? { messages: 3, applications: 3, analytics: 3 } : /^hr$|human/i.test(role.name) ? { applications: 3 } : /sales|business/i.test(role.name) ? { messages: 2 } : /^editor$/i.test(role.name) ? { analytics: 1 } : null;
      if (more) run("UPDATE roles SET permissions = ? WHERE id = ?", JSON.stringify({ ...more, ...JSON.parse(role.permissions) }), role.id);
    }
    // A project that was saved before it had a logo kept the look "Name" for ever, so its logo never showed
    if (version < 14) for (const { id, draft, live } of all<{ id: number; draft: string; live: string | null }>("SELECT id, draft, live FROM items WHERE collection = 'projects'")) {
      const fix = (json: string | null) => { if (!json) return json; const d = JSON.parse(json); return d.logo && d.look === "Name" ? JSON.stringify({ ...d, look: "" }) : json; };
      if (fix(draft) !== draft || fix(live) !== live) run("UPDATE items SET draft = ?, live = ? WHERE id = ?", fix(draft), fix(live), id);
    }
    db().exec("PRAGMA user_version = 14");
  });
}
function addProducts(by: string) {
  const now = Date.now();
  products.forEach(({ slug, ...data }, i) => run("INSERT OR IGNORE INTO items (collection, slug, position, draft, created_at, updated_at, updated_by) VALUES ('products', ?, ?, ?, ?, ?, ?)", slug, i, JSON.stringify(clean(data as Data, getCollection("products")!.fields, false)), now, now, by));
  const json = JSON.stringify(clean(productsPage, getPage("productsPage")!.fields, true));
  run("INSERT OR IGNORE INTO pages (key, draft, live, updated_at, updated_by) VALUES ('productsPage', ?, ?, ?, ?)", json, json, now, by);
}

/** Copies the website's content into an empty database. Runs once. */
export async function firstImport() {
  if ((one<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0) >= 1) return;
  const found = await articles();
  await addWebsiteFiles();
  const now = Date.now();
  const by = "First import";

  together(() => {
    for (const r of startRoles) run("INSERT INTO roles (name, about, admin, permissions) VALUES (?, ?, ?, ?)", r.name, r.about, r.admin ? 1 : 0, JSON.stringify(r.permissions));

    const add = (key: string, slug: string, data: Data, position: number) => {
      const json = JSON.stringify(clean(data, getCollection(key)!.fields, true));
      const { lastInsertRowid } = run("INSERT INTO items (collection, slug, position, draft, live, live_slug, created_at, updated_at, updated_by, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", key, slug, position, json, json, slug, now, now, by, now);
      return Number(lastInsertRowid);
    };
    found.forEach((a, i) => {
      const id = add("articles", a.slug, a.data, i);
      if (a.old !== a.slug) run("INSERT OR IGNORE INTO old_addresses (collection, slug, item_id) VALUES ('articles', ?, ?)", a.old, id);
    });
    const home = ["eureka-traders", "griffity-magazine", "aitc-international", "wardrobe-app", "mystique-kathmandu", "griffity-calendar-2024"];
    projects.forEach((p, i) => add("projects", p.slug, { ...p, cover: OWN, groups: [p.group], gold: p.lines[1], home: home.includes(p.slug), quote: p.quote?.text, quoteName: p.quote?.name, team: p.team?.map(([role, name]) => ({ role, name })), website: "" }, i));
    jobs.forEach((j, i) => add("jobs", j.id, { ...j }, i));
    testimonials.forEach((t, i) => add("testimonials", `testimonial-${i + 1}`, { ...t }, i));
    // Same order as on the page: two at the sides, then one in the middle
    sideClients.forEach((c, i) => add("clients", slugify(c.name), { name: c.name, logo: `/images/clientLogo/${c.logo}`, place: "At the sides" }, i));
    middleClients.forEach((c, i) => add("clients", slugify(c.name), { name: c.name, logo: `/images/clientLogo/${c.logo}`, place: "In the middle" }, sideClients.length + i));
    awards.forEach((a, i) => add("awards", slugify(a.name.join(" ")), { name: a.name.join(" "), year: String(a.year) }, i));
    services.forEach((s, i) => add("services", slugify(s.name), { ...s }, i));
    faqs.flatMap((f) => f.items.map((item) => ({ question: item.q, answer: item.a, topic: f.topic }))).forEach((q, i) => add("faqs", slugify(q.question), q, i));

    for (const [key, data] of Object.entries(pageData)) {
      const json = JSON.stringify(clean(data, getPage(key)!.fields, true));
      run("INSERT INTO pages (key, draft, live, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)", key, json, json, now, by);
    }
    addProducts(by);
    db().exec("PRAGMA user_version = 14");
  });
  console.log(`Admin panel: copied ${collections.map((c) => `${one<{ n: number }>("SELECT COUNT(*) AS n FROM items WHERE collection = ?", c.key)!.n} ${c.label.toLowerCase()}`).join(", ")}.`);
}
