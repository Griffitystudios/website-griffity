import type { Company, Job, Service } from "@/lib/content";

/** Serialise JSON-LD so a value containing "</script>" cannot break out of the tag. */
export const jsonLdHtml = (data: unknown): { __html: string } => ({
  __html: JSON.stringify(data).replace(/</g, "\\u003c"),
});

const SITE = "https://www.griffitystudios.com";
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** "Mon–Fri, 10 am – 5 pm" in the form Google reads. Null when it is written in another way. */
export function openingHours(text: string) {
  const m = text.match(/(mon|tue|wed|thu|fri|sat|sun)\w*\s*[–—-]\s*(mon|tue|wed|thu|fri|sat|sun)\w*\W+(\d{1,2})(?::(\d\d))?\s*(am|pm)\s*[–—-]\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)/i);
  if (!m) return null;
  const day = (d: string) => WEEK.findIndex((w) => w.toLowerCase().startsWith(d.toLowerCase()));
  const from = day(m[1]), length = (day(m[2]) - from + 7) % 7;
  const time = (h: string, min: string | undefined, half: string) => `${String((Number(h) % 12) + (half.toLowerCase() === "pm" ? 12 : 0)).padStart(2, "0")}:${min ?? "00"}`;
  return { "@type": "OpeningHoursSpecification", dayOfWeek: Array.from({ length: length + 1 }, (_, i) => WEEK[(from + i) % 7]), opens: time(m[3], m[4], m[5]), closes: time(m[6], m[7], m[8]) };
}

const placeOf = (address: string) => {
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  return { "@type": "PostalAddress", ...(parts.length > 1 && { streetAddress: parts.slice(0, -1).join(", ") }), addressLocality: parts.at(-1) || "Lalitpur", addressCountry: "NP" };
};

/** Who Griffity is, from "Company details" in /office */
export const companyLd = (c: Company, services: Service[]) => {
  const hours = openingHours(c.hours);
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    "@id": `${SITE}/#organization`,
    name: "Griffity Studios",
    legalName: c.legalName || undefined,
    url: SITE,
    logo: { "@type": "ImageObject", url: `${SITE}/logos/logo.png`, width: 512, height: 512 },
    image: `${SITE}/logos/og-cover.jpg`,
    description: "Creative studio in Lalitpur, Nepal for branding, web design and development, video production and digital marketing.",
    address: placeOf(c.address),
    hasMap: c.map || undefined,
    telephone: c.phones[0],
    email: c.email || undefined,
    ...(hours && { openingHoursSpecification: hours }),
    areaServed: ["Nepal", "Worldwide"],
    sameAs: [...Object.entries(c.socials).filter(([name]) => name !== "whatsapp").map(([, href]) => href), c.techBehemoths].filter(Boolean),
    contactPoint: c.phones.map((telephone) => ({ "@type": "ContactPoint", contactType: "customer service", telephone, email: c.email || undefined, availableLanguage: ["English", "Nepali"] })),
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Services", itemListElement: services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name.replace(/\w\S*/g, (w) => (/^(AI|3D|UI\/UX)$/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase())), description: s.text, provider: { "@id": `${SITE}/#organization` } } })) },
  };
};

const KINDS: [RegExp, string][] = [[/intern/i, "INTERN"], [/part/i, "PART_TIME"], [/freelance|contract/i, "CONTRACTOR"], [/temporary/i, "TEMPORARY"], [/full/i, "FULL_TIME"]];
const safe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** One open job, for Google Jobs */
export const jobLd = (job: Job, c: Company) => ({
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title: job.title,
  description: [job.description, ...job.aboutRole.split(/\n+/)].filter(Boolean).map((t) => `<p>${safe(t)}</p>`).join("") + ([["Key responsibilities", job.responsibilities], ["Requirements", job.requirements]] as const).filter(([, l]) => l.length).map(([h, l]) => `<p>${h}</p><ul>${l.map((t) => `<li>${safe(t)}</li>`).join("")}</ul>`).join(""),
  datePosted: job.posted,
  employmentType: KINDS.find(([look]) => look.test(job.type))?.[1] ?? "OTHER",
  directApply: true,
  url: `${SITE}/careers/apply/${job.id}`,
  identifier: { "@type": "PropertyValue", name: "Griffity Studios", value: job.id },
  hiringOrganization: { "@type": "Organization", name: "Griffity Studios", sameAs: SITE, logo: `${SITE}/logos/logo.png` },
  jobLocation: { "@type": "Place", address: placeOf(c.address) },
});
