// What can be edited in the admin panel. The forms, the checks on the server and the
// permissions all come from this file, so adding a field here adds it everywhere.

export type FieldType =
  | "text" | "textarea" | "richtext" | "date" | "select" | "switch" | "url" | "email"
  | "image" | "images" | "video" | "list" | "group" | "article"
  /** One or more buttons to choose from, a colour, and the picture that draws itself */
  | "pills" | "choices" | "colour" | "cover";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  help?: string;
  required?: boolean;
  placeholder?: string;
  options?: readonly string[];
  /** Suggestions for a text field that also accepts other words */
  suggestions?: readonly string[];
  max?: number;
  /** For "group": the fields of each row, and what to call one row */
  fields?: Field[];
  item?: string;
  /** Most rows allowed in a list or group */
  limit?: number;
  /** For "image": name of the field that stores which part to keep in view */
  focus?: string;
  /** Starts a new block with this title in the form */
  section?: string;
  half?: boolean;
  /** For "switch": on until someone turns it off, also for things made before the switch existed */
  on?: boolean;
  /** Only shown, and only needed, when other fields have one of these values */
  when?: Record<string, readonly string[]>;
};

export type Collection = {
  key: string;
  label: string;
  one: string;
  about: string;
  /** Field used as the name in lists */
  title: string;
  subtitle?: string;
  image?: string;
  /** Has its own page on the website at this address + slug */
  path?: string;
  /** Page to open for a preview when it has no page of its own */
  shownOn?: string;
  order: "date" | "manual";
  fields: Field[];
};

export type Page = { key: string; label: string; about: string; path: string; group: "Pages" | "Policies" | "Company"; section: SectionKey; fields: Field[] };

const seo: Field[] = [
  { name: "seoTitle", label: "Title in Google", type: "text", section: "Google", max: 120, help: "Best under 60 letters." },
  { name: "seoDescription", label: "Text in Google", type: "textarea", max: 320, help: "Best under 155 letters." },
];

export const topics = ["Tech", "Design", "Branding", "Marketing", "AI", "Production", "3D", "Architecture", "News"] as const;
export const projectGroups = ["Web & app", "Art & design", "Marketing", "Production", "3D modeling", "Architecture", "AI solutions"] as const;

// Pictures for articles and projects are drawn by themselves, unless someone has a better one
export const AUTO = "Automatic", OWN = "My own picture";
export const coverLooks = ["Logo", "Website", "App", "Name", "Marketing", "Production", "3D", "Architecture", "AI", "Full project"] as const;
export const madeKinds = ["Logo", "Website", "App", "System", "Social media", "Print", "Video", "3D", "Architecture", "AI", "Something else"] as const;

/** The value of a field. Things made before the automatic pictures existed have no choice stored: they keep the picture they have. */
export function current(data: Record<string, unknown>, name: string): string {
  const value = data[name];
  if (typeof value === "string" && value) return value;
  if (name === "cover") return data.image ? OWN : AUTO;
  if (name === "layout") return SYSTEM;
  if (name === "order") return orderWays[0];
  if (name === "look") return data.logo ? "Logo" : "Name";
  return "";
}
export const isShown = (f: Field, data: Record<string, unknown>) => !f.when || Object.entries(f.when).every(([name, values]) => values.includes(current(data, name)));

/** The two kinds of product pages */
export const SYSTEM = "System or app", THING = "Printed or made to hold";
export const orderWays = ["WhatsApp", "The form on the page"] as const;

export const collections: Collection[] = [
  {
    key: "articles", label: "Articles", one: "article", about: "Shown on Insights. The newest two are also on the homepage.",
    title: "title", subtitle: "topic", image: "image", path: "/blogs/", order: "date",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 200 },
      { name: "body", label: "Article", type: "richtext", required: true },
      { name: "topic", label: "Topic", type: "select", options: topics, required: true, half: true, section: "Details" },
      { name: "date", label: "Date", type: "date", required: true, half: true, help: "Pick a later date to publish it on that day." },
      { name: "author", label: "Written by", type: "text", required: true, half: true, max: 100 },
      { name: "category", label: "Category", type: "text", half: true, max: 80, help: "Optional. Added to the title in Google." },
      { name: "tags", label: "Tags", type: "list", item: "tag", limit: 20 },
      { name: "cover", label: "Where the picture comes from", type: "pills", options: [AUTO, OWN], section: "Cover picture" },
      { name: "preview", label: "How it looks", type: "cover", when: { cover: [AUTO] }, help: "Made from the title and the topic. It changes by itself when you change them." },
      { name: "colour", label: "Colour", type: "colour", when: { cover: [AUTO] }, help: "Follows the topic by itself. Or choose one of these, or press + for any other colour. The letters stay readable." },
      { name: "words", label: "Words on the website card", type: "text", half: true, max: 38, when: { cover: [AUTO] }, help: "Filled in by itself from the title. Write something only if you want other words." },
      { name: "photo", label: "Photo", type: "image", half: true, when: { cover: [AUTO] }, help: "Optional. It takes the place of the drawing." },
      { name: "image", label: "Your picture", type: "image", required: true, when: { cover: [OWN] } },
      { name: "seoDescription", label: "Text in Google", type: "textarea", section: "Google", max: 600, help: "Best under 155 letters. If empty, the first paragraph is used." },
    ],
  },
  {
    key: "projects", label: "Portfolio", one: "project", about: "The first one is the big one at the top of the portfolio page. The homepage shows only the ones with Homepage turned on, in this same order.",
    title: "name", subtitle: "type", image: "image", path: "/portfolio/", order: "manual",
    fields: [
      { name: "name", label: "Project name", type: "text", required: true, max: 80 },
      { name: "gold", label: "Last words in gold", type: "text", half: true, max: 60, help: "For example “Collective” in Sattya Collective. If empty, the last word is gold." },
      { name: "type", label: "Type", type: "text", required: true, half: true, max: 40, suggestions: ["BRANDING", "WEB & APP", "UI/UX DESIGN", "LOGO DESIGN", "3D RENDERING", "ART & DESIGN", "VIDEO"] },
      { name: "groups", label: "Filters on the portfolio page", type: "choices", options: projectGroups, required: true, help: "You can choose more than one." },
      { name: "home", label: "Show on the homepage", type: "switch", half: true },
      { name: "summary", label: "One line about it", type: "textarea", max: 220, help: "Who it is for and what it does." },
      { name: "cover", label: "Where the picture comes from", type: "pills", options: [AUTO, OWN], section: "Cover" },
      { name: "look", label: "Look", type: "pills", options: coverLooks, when: { cover: [AUTO] } },
      { name: "shots", label: "Pictures inside the cover", type: "images", limit: 3, help: "This look needs at least one picture, for example a screenshot or a render.", when: { cover: [AUTO], look: ["Website", "App", "Marketing", "Production", "3D", "Architecture", "AI"] } },
      { name: "question", label: "Question", type: "text", half: true, max: 80, when: { cover: [AUTO], look: ["AI"] }, help: "Without a screenshot, the chat shows this question and answer." },
      { name: "answer", label: "Answer", type: "textarea", half: true, max: 180, when: { cover: [AUTO], look: ["AI"] } },
      { name: "preview", label: "How it looks", type: "cover", when: { cover: [AUTO] } },
      { name: "logo", label: "Logo of the client", type: "image", half: true, when: { cover: [AUTO] }, help: "SVG or PNG with a see-through background." },
      { name: "colour", label: "Colour", type: "colour", half: true, when: { cover: [AUTO] }, help: "Taken from the logo by itself. Or choose your own." },
      { name: "image", label: "Main picture", type: "image", required: true, focus: "focus", when: { cover: [OWN] } },
      { name: "artwork", label: "Show the whole picture on white", type: "switch", when: { cover: [OWN] }, help: "For line art and logos. Photos look better without it." },
      { name: "mainBelow", label: "Show the main picture in the page too", type: "switch", on: true, section: "Pictures in the page", help: "Large, above “More pictures”. It always stays at the top behind the title, and in the lists." },
      { name: "pictures", label: "More pictures", type: "images", limit: 20, help: "Shown two in a row." },
      { name: "made", label: "What we made", type: "group", item: "part", limit: 8, section: "What we made", help: "Each one gets its own part on the project page. The cover look “Full project” arranges the same pictures by itself, from two to six.", fields: [
        { name: "kind", label: "What", type: "select", options: madeKinds, half: true },
        { name: "title", label: "Its name on the page", type: "text", half: true, max: 30, help: "Optional. For example “Booking app”." },
        { name: "picture", label: "Picture", type: "image", half: true },
        { name: "second", label: "Second picture", type: "image", half: true, help: "Optional. For an app, a wireframe or a floor plan." },
        { name: "text", label: "One or two sentences about it", type: "textarea", max: 400 },
      ] },
      { name: "client", label: "Client", type: "text", half: true, max: 120, section: "Facts" },
      { name: "year", label: "Year", type: "text", half: true, max: 20 },
      { name: "tech", label: "Built with", type: "text", half: true, max: 120 },
      { name: "website", label: "Website", type: "url", half: true, placeholder: "https://" },
      { name: "services", label: "Services", type: "list", item: "service", limit: 12 },
      { name: "brief", label: "The brief", type: "textarea", max: 700, section: "The story", help: "Shown large. Two or three sentences." },
      { name: "solution", label: "What we built", type: "textarea", max: 3000 },
      { name: "result", label: "The result", type: "textarea", max: 3000 },
      { name: "results", label: "Results in numbers", type: "group", item: "number", limit: 3, help: "Each number gets its own drawing. 75% fills a circle, +40% grows, 360° goes round, 3x gets bigger, 24 becomes dots, 0 stays empty.", fields: [
        { name: "value", label: "Number", type: "text", half: true, max: 12, placeholder: "40%" },
        { name: "label", label: "What it means", type: "text", half: true, max: 60, placeholder: "more visitors" },
      ] },
      { name: "quote", label: "What the client said", type: "textarea", max: 400, section: "Client and team" },
      { name: "quoteName", label: "Who said it", type: "text", max: 120, placeholder: "Name, role" },
      { name: "team", label: "Who made it", type: "group", item: "person", limit: 9, fields: [
        { name: "role", label: "Role", type: "text", half: true, max: 40, placeholder: "DESIGN" },
        { name: "name", label: "Name", type: "text", half: true, max: 80 },
      ] },
      { name: "article", label: "Article about it", type: "article", help: "Adds a “Read the full story” button." },
    ],
  },
  {
    key: "products", label: "Products", one: "product", about: "Things Griffity makes and sells. “Products” comes into the menu, and the part on the homepage shows, when the first one is published.",
    title: "name", subtitle: "kind", image: "image", path: "/products/", order: "manual",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 60 },
      { name: "gold", label: "Last words in gold", type: "text", half: true, max: 40, help: "If empty, the last word is gold." },
      { name: "kind", label: "Small word above the name", type: "text", required: true, half: true, max: 24, suggestions: ["SYSTEM", "APP", "WEBSITE", "PRINT", "TEMPLATE"] },
      { name: "layout", label: "What is it?", type: "pills", options: [SYSTEM, THING], help: "They have different pages. The first is for screens, the second for things with a picture, details and a number to order." },
      { name: "summary", label: "One line about it", type: "textarea", required: true, max: 200 },
      { name: "home", label: "Show on the homepage", type: "switch", half: true, on: true, help: "The first three are shown." },
      { name: "image", label: "Main picture", type: "image", required: true, half: true, section: "Pictures", focus: "focus" },
      { name: "imageLight", label: "For light mode", type: "image", half: true, help: "Optional. Good for screens that have a light version." },
      { name: "phone", label: "The same on a phone", type: "image", half: true, when: { layout: [SYSTEM] }, help: "Optional. Visitors on a phone see this one." },
      { name: "phoneLight", label: "On a phone, for light mode", type: "image", half: true, when: { layout: [SYSTEM] } },
      { name: "pictures", label: "More pictures", type: "images", limit: 12, help: "Shown two in a row." },
      { name: "price", label: "Price", type: "text", half: true, max: 30, section: "Price and order", placeholder: "Rs 500", help: "If empty, no price is shown and people ask for it." },
      { name: "priceNote", label: "Small words under the price", type: "text", half: true, max: 40, placeholder: "a month" },
      { name: "order", label: "Where does the button go?", type: "pills", options: orderWays, help: "WhatsApp opens with a message that is written already. It goes to the WhatsApp link in Company details." },
      { name: "button", label: "Words on the button", type: "text", half: true, max: 24, placeholder: "ORDER", help: "If empty: ASK FOR A DEMO, ORDER, or ASK US when there is no price." },
      { name: "out", label: "Not available right now", type: "switch", half: true, help: "The page stays, without the button." },
      { name: "delivery", label: "How payment and delivery work", type: "textarea", max: 200, when: { layout: [THING] } },
      { name: "about", label: "Two or three sentences about it", type: "textarea", max: 600, section: "About it", help: "Shown large." },
      { name: "details", label: "Details", type: "group", item: "line", limit: 8, when: { layout: [THING] }, fields: [
        { name: "name", label: "Name", type: "text", half: true, max: 30, placeholder: "Pages" },
        { name: "value", label: "Value", type: "text", half: true, max: 60, placeholder: "64" },
      ] },
      { name: "points", label: "What it does", type: "group", item: "part", limit: 8, when: { layout: [SYSTEM] }, fields: [
        { name: "title", label: "Title", type: "text", max: 60 },
        { name: "text", label: "Text", type: "textarea", max: 400, help: "A new line starts a new paragraph." },
        { name: "picture", label: "Picture", type: "image", half: true },
        { name: "light", label: "For light mode", type: "image", half: true },
      ] },
      { name: "inside", label: "What is inside", type: "list", item: "thing", limit: 40, when: { layout: [SYSTEM] }, help: "Short names, like Invoices or Calendar." },
      ...seo,
    ],
  },
  {
    key: "jobs", label: "Jobs", one: "job", about: "Open jobs on the careers page.",
    title: "title", subtitle: "location", path: "/careers/apply/", order: "manual",
    fields: [
      { name: "title", label: "Job title", type: "text", required: true, max: 80 },
      { name: "type", label: "Type", type: "text", required: true, half: true, max: 40, suggestions: ["Full-time", "Part-time", "Freelance", "Internship"] },
      { name: "location", label: "Place", type: "text", required: true, half: true, max: 80, placeholder: "Lalitpur, NP" },
      { name: "description", label: "One line about it", type: "textarea", required: true, max: 220 },
      { name: "aboutRole", label: "About the role", type: "textarea", max: 4000 },
      { name: "responsibilities", label: "Key responsibilities", type: "list", item: "line", limit: 30 },
      { name: "requirements", label: "Requirements", type: "list", item: "line", limit: 30 },
    ],
  },
  {
    key: "testimonials", label: "Testimonials", one: "testimonial", about: "“Words from our Clients” on the homepage. The part stays hidden until at least one is published.",
    title: "name", subtitle: "role", image: "photo", shownOn: "/#testimonials", order: "manual",
    fields: [
      { name: "quote", label: "What they said", type: "textarea", required: true, max: 400 },
      { name: "name", label: "Name", type: "text", required: true, half: true, max: 80 },
      { name: "role", label: "Designation", type: "text", half: true, max: 120 },
      { name: "company", label: "Company", type: "text", half: true, max: 120 },
      { name: "photo", label: "Photo", type: "image", help: "Square works best." },
    ],
  },
  {
    key: "clients", label: "Clients", one: "client", about: "Logos that scroll past on the homepage.",
    title: "name", subtitle: "place", image: "logo", shownOn: "/#clients", order: "manual",
    fields: [
      { name: "name", label: "Company name", type: "text", required: true, max: 80 },
      { name: "logo", label: "Logo", type: "image", required: true, help: "SVG or PNG with a see-through background. It is shown in one colour." },
      { name: "place", label: "Where on the page", type: "select", options: ["At the sides", "In the middle"], required: true },
    ],
  },
  {
    key: "awards", label: "Awards", one: "award", about: "Inside the gold leaves at the top of the homepage. The first three are shown.",
    title: "name", subtitle: "year", shownOn: "/", order: "manual",
    fields: [
      { name: "name", label: "Award", type: "text", required: true, max: 60, placeholder: "CUSTOM SOFTWARE DEVELOPMENT", help: "Reads as: BEST … COMPANY 2026. Each word goes on its own line." },
      { name: "year", label: "Year", type: "text", required: true, max: 4, placeholder: "2026" },
    ],
  },
  {
    key: "services", label: "Services", one: "service", about: "The list on the homepage and in the footer.",
    title: "name", subtitle: "text", image: "photo", shownOn: "/#services", order: "manual",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, half: true, max: 40 },
      { name: "short", label: "Short name for the footer", type: "text", half: true, max: 20, help: "Optional." },
      { name: "text", label: "One line about it", type: "textarea", required: true, max: 160 },
      { name: "items", label: "What it includes", type: "list", item: "service", limit: 12 },
      { name: "photo", label: "Photo", type: "image", help: "Shown when this service is open. Wide pictures work best." },
    ],
  },
  {
    key: "faqs", label: "Questions", one: "question", about: "The chat on the homepage. The first topic opens by itself.",
    title: "question", subtitle: "topic", shownOn: "/#faqs", order: "manual",
    fields: [
      { name: "question", label: "Question", type: "text", required: true, max: 160 },
      { name: "answer", label: "Answer", type: "textarea", required: true, max: 900 },
      { name: "topic", label: "Topic", type: "text", required: true, max: 30, suggestions: ["General", "Process", "Pricing", "Projects"] },
    ],
  },
];

const words = (name: string, label: string, section: string, extra: Field[] = []): Field[] => [
  { name: `${name}Title`, label: `${label}: white words`, type: "text", half: true, max: 80, section },
  { name: `${name}Gold`, label: `${label}: gold words`, type: "text", half: true, max: 80 },
  ...extra,
];

export const pages: Page[] = [
  {
    key: "home", label: "Homepage", about: "Titles, texts, numbers, videos and moving pictures.", path: "/", group: "Pages", section: "pages",
    fields: [
      { name: "nightVideo", label: "Night video (dark mode)", type: "video", half: true, section: "Top of the page", help: "MP4, up to 5 MB, no sound needed." },
      { name: "nightImage", label: "Night picture", type: "image", half: true, help: "Shown while the video loads." },
      { name: "nightVideoPhone", label: "Night video for phones", type: "video", half: true },
      { name: "nightImagePhone", label: "Night picture for phones", type: "image", half: true },
      { name: "dayVideo", label: "Day video (light mode)", type: "video", half: true },
      { name: "dayImage", label: "Day picture", type: "image", half: true },
      { name: "dayVideoPhone", label: "Day video for phones", type: "video", half: true },
      { name: "dayImagePhone", label: "Day picture for phones", type: "image", half: true },
      ...words("about", "Title", "About us", [
        { name: "aboutText", label: "Text", type: "textarea", max: 500 },
        { name: "numbers", label: "Numbers on the mountains", type: "group", item: "number", limit: 6, help: "The drawing has six peaks, so use six numbers.", fields: [
          { name: "value", label: "Number", type: "text", half: true, max: 6, placeholder: "120" },
          { name: "label", label: "Label", type: "text", half: true, max: 20, placeholder: "PROJECTS +" },
        ] },
      ]),
      ...words("services", "Title", "Services"),
      { name: "film1", label: "First strip", type: "images", limit: 14, section: "Film strips" },
      { name: "film2", label: "Second strip", type: "images", limit: 14 },
      ...words("portfolio", "Title", "Portfolio"),
      ...words("products", "Title", "Products", [{ name: "productsText", label: "Text", type: "textarea", max: 120 }]),
      ...words("testimonials", "Title", "Testimonials"),
      ...words("insights", "Title", "Insights", [{ name: "insightsText", label: "Text", type: "textarea", max: 200 }]),
      ...words("faqs", "Title", "Questions", [{ name: "faqsText", label: "Text", type: "textarea", max: 200 }]),
      ...words("consultation", "Title", "Contact form"),
      ...seo,
    ],
  },
  {
    key: "portfolioPage", label: "Portfolio page", about: "Title, text and “How we work”.", path: "/portfolio", group: "Pages", section: "pages",
    fields: [
      ...words("page", "Title", "Top of the page", [{ name: "intro", label: "Text", type: "textarea", max: 200 }]),
      { name: "stepsTitle", label: "Title", type: "text", max: 80, section: "How we work" },
      { name: "steps", label: "Steps", type: "group", item: "step", limit: 8, fields: [
        { name: "title", label: "Name", type: "text", max: 40 },
        { name: "text", label: "Text", type: "textarea", max: 200 },
      ] },
      ...seo,
    ],
  },
  {
    key: "productsPage", label: "Products page", about: "Title and text above the products.", path: "/products", group: "Pages", section: "pages",
    fields: [...words("page", "Title", "Top of the page", [{ name: "intro", label: "Text", type: "textarea", max: 200 }]), ...seo],
  },
  {
    key: "insightsPage", label: "Insights page", about: "Title and text above the articles.", path: "/blogs", group: "Pages", section: "pages",
    fields: [...words("page", "Title", "Top of the page", [{ name: "intro", label: "Text", type: "textarea", max: 200 }]), ...seo],
  },
  {
    key: "careersPage", label: "Careers page", about: "Photos and texts around the open jobs.", path: "/careers", group: "Pages", section: "careers",
    fields: [
      { name: "heroImage", label: "Main photo", type: "image", half: true, section: "Top of the page" },
      { name: "heroImagePhone", label: "Main photo for phones", type: "image", half: true, help: "Tall works best." },
      { name: "heroTitle", label: "First line", type: "text", half: true, max: 40 },
      { name: "heroScript", label: "Handwritten line", type: "text", half: true, max: 40 },
      { name: "heroText", label: "Small text", type: "text", max: 120 },
      { name: "storyStart", label: "Title: start", type: "text", max: 120, section: "Our story" },
      { name: "storyGold", label: "Title: gold words", type: "text", max: 120 },
      { name: "storyEnd", label: "Title: end", type: "text", max: 120 },
      { name: "storyText", label: "Text", type: "textarea", max: 700 },
      { name: "photo1", label: "First photo", type: "image", focus: "photo1Focus", half: true, section: "Photos" },
      { name: "photo2", label: "Second photo", type: "image", focus: "photo2Focus", half: true },
      { name: "photosText", label: "Words between the photos", type: "text", max: 60 },
      { name: "noJobs", label: "Text when there are no open jobs", type: "textarea", max: 200, section: "Jobs" },
      { name: "mailText", label: "Text above the email", type: "text", max: 120 },
      ...seo,
    ],
  },
  ...(["terms", "privacy", "cookies"] as const).map((key): Page => ({
    key,
    label: { terms: "Terms of Service", privacy: "Privacy Policy", cookies: "Cookie Policy" }[key],
    about: "Ask a lawyer to check changes before you publish.",
    path: { terms: "/terms-of-service", privacy: "/privacy-policy", cookies: "/cookie-policy" }[key],
    group: "Policies", section: "policies",
    fields: [
      { name: "updated", label: "Last updated", type: "text", max: 40, placeholder: "December 28, 2026" },
      { name: "sections", label: "Sections", type: "group", item: "section", limit: 40, fields: [
        { name: "title", label: "Title", type: "text", max: 120 },
        { name: "body", label: "Text", type: "richtext" },
      ] },
    ],
  })),
  {
    key: "company", label: "Company details", about: "Contact details, social media and the menu, used on every page.", path: "/#contact-us", group: "Company", section: "company",
    fields: [
      { name: "legalName", label: "Company name in the footer", type: "text", required: true, max: 100, section: "Contact", help: "The year in front of it changes by itself every January 1." },
      { name: "email", label: "Email", type: "email", required: true, half: true, help: "Shown on the website. Messages from the form still go to the address set on the server." },
      { name: "careersEmail", label: "Careers email", type: "email", required: true, half: true },
      { name: "phones", label: "Phone numbers", type: "list", item: "number", limit: 4 },
      { name: "address", label: "Address", type: "text", required: true, half: true, max: 120 },
      { name: "map", label: "Google Maps link", type: "url", half: true },
      { name: "hours", label: "Opening hours", type: "text", max: 120 },
      ...(["facebook", "instagram", "tiktok", "youtube", "x", "linkedin", "whatsapp"] as const).map((name, i): Field => ({
        name, label: { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", linkedin: "LinkedIn", whatsapp: "WhatsApp" }[name], type: "url", half: true,
        ...(i ? {} : { section: "Social media", help: "Leave a link empty to hide its icon." }),
      })),
      { name: "techBehemoths", label: "TechBehemoths", type: "url", half: true, help: "Also opens when someone clicks the awards." },
      { name: "menu", label: "Menu", type: "group", item: "link", limit: 8, section: "Menu", fields: [
        { name: "label", label: "Name", type: "text", half: true, max: 30 },
        { name: "href", label: "Address", type: "url", half: true, placeholder: "/portfolio" },
      ] },
    ],
  },
];

export const getCollection = (key: string) => collections.find((c) => c.key === key);
export const getPage = (key: string) => pages.find((p) => p.key === key);

/** Fields that are stored but not shown on their own (the part of a picture to keep in view) */
export const extraFields = (fields: Field[]) => fields.flatMap((f) => (f.focus ? [f.focus] : []));

// ----- Permissions -----

type Section = { key: string; label: string; group: "Office" | "Website"; levels?: readonly [string, string, string, string] };
export const sections = [
  { key: "overview", label: "Company numbers", group: "Office", levels: ["No access", "See company numbers and payroll totals", "See company numbers and payroll totals", "See company numbers and payroll totals"] },
  { key: "team", label: "Attendance and leave", group: "Office", levels: ["No access", "Their own", "See everyone's", "Also approve leave and correct times"] },
  { key: "payroll", label: "Payroll", group: "Office", levels: ["Only their own payslips", "See everyone's salary", "Also prepare payroll", "Also approve and mark as paid"] },
  { key: "references", label: "Reference numbers", group: "Office", levels: ["No access", "For their own department", "For every department", "Also cancel, and add old numbers"] },
  { key: "letters", label: "Letters and contracts", group: "Office", levels: ["No access", "Make letters for their own department", "See every department's letters", "Also cancel any letter"] },
  { key: "staffpapers", label: "Contracts, pay and warnings", group: "Office", levels: ["Only what they sign themselves", "Read offers, contracts, salary papers and warnings", "Also write and finish them", "Also write and finish them"] },
  { key: "board", label: "Board meetings", group: "Office", levels: ["No access", "Read and sign", "Also write and finish", "Also write and finish"] },
  { key: "work", label: "Clients and projects", group: "Office", levels: ["Only projects and tasks they are in", "Clients and projects of their own department", "Clients and projects of every department", "Also remove clients and projects"] },
  { key: "money", label: "Invoices, bills and vendors", group: "Office", levels: ["No access", "Make and see their own department's", "Make for any client, see all, record payments", "Also cancel invoices and remove vendors"] },
  { key: "records", label: "Assets, announcements and procedures", group: "Office", levels: ["No access", "See and add for their own department", "See and change every department", "Also remove"] },
  { key: "email", label: "Email", group: "Office", levels: ["No access", "Send emails, see their own", "Also see what others sent from shared addresses", "Also see what others sent from shared addresses"] },
  { key: "messages", label: "Website messages", group: "Office", levels: ["No access", "Read them", "Also change them and make clients", "Also delete"] },
  { key: "applications", label: "Job applications", group: "Office", levels: ["No access", "Read them and open CVs", "Also change them", "Also delete"] },
  { key: "analytics", label: "Website visitors", group: "Office", levels: ["No access", "See the numbers", "See the numbers", "See the numbers"] },
  { key: "downloads", label: "Downloads", group: "Office", levels: ["No access", "Can download", "Can also add and change files", "Can also delete files"] },
  { key: "articles", label: "Articles", group: "Website" },
  { key: "projects", label: "Portfolio", group: "Website" },
  { key: "products", label: "Products", group: "Website" },
  { key: "jobs", label: "Jobs", group: "Website" },
  { key: "testimonials", label: "Testimonials", group: "Website" },
  { key: "clients", label: "Clients", group: "Website" },
  { key: "awards", label: "Awards", group: "Website" },
  { key: "services", label: "Services", group: "Website" },
  { key: "faqs", label: "Questions", group: "Website" },
  { key: "pages", label: "Homepage, festivals, Portfolio and Insights pages", group: "Website" },
  { key: "careers", label: "Careers page", group: "Website" },
  { key: "policies", label: "Policies", group: "Website" },
  { key: "company", label: "Company details and menu", group: "Website" },
  { key: "media", label: "Pictures and videos", group: "Website", levels: ["Can choose files", "Can also upload", "Can also upload", "Can also delete"] },
] as const satisfies readonly Section[];
export type SectionKey = (typeof sections)[number]["key"];
export const levelLabel = (key: SectionKey, level: Level) => {
  const section: Section = sections.find((x) => x.key === key)!;
  return section.levels?.[level] ?? levels[level].label;
};

export const levels = [
  { value: 0, label: "No access", about: "Does not see it" },
  { value: 1, label: "Can write drafts", about: "Someone else has to publish" },
  { value: 2, label: "Can publish", about: "Changes go live" },
  { value: 3, label: "Can publish and delete", about: "Everything" },
] as const;
export type Level = 0 | 1 | 2 | 3;
export type Permissions = Partial<Record<SectionKey, Level>>;

/** What everyone who works here needs */
export const officeStart: Permissions = { team: 1, references: 1, downloads: 1, work: 1, records: 1 };
const every = (level: Level) => Object.fromEntries(sections.map((s) => [s.key, level])) as Permissions;
export const startRoles: { name: string; about: string; admin?: boolean; permissions: Permissions }[] = [
  { name: "Super admin", about: "Everything, including people, roles and settings.", admin: true, permissions: every(3) },
  { name: "Owner", about: "Partners of the company. Sees everything and makes invoices for any client, but cannot change people, roles or settings.", permissions: { ...every(3), payroll: 0 } },
  { name: "Editor", about: "Publishes everything on the website, but cannot manage people.", permissions: { ...Object.fromEntries(sections.filter((s) => s.group === "Website").map((s) => [s.key, 3])), policies: 1, company: 2, analytics: 1, ...officeStart } },
  { name: "HR", about: "Attendance and leave of everyone, jobs and the careers page.", permissions: { jobs: 3, careers: 2, media: 1, ...officeStart, team: 3, staffpapers: 3, applications: 3 } },
  { name: "Staff", about: "Writes drafts. An editor or admin publishes them.", permissions: { articles: 1, projects: 1, products: 1, testimonials: 1, media: 1, ...officeStart } },
];
