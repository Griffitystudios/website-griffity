
export type Project = {
  slug: string;
  name: string;
  /** Where the name breaks in the page title. The second part is gold. */
  lines: [string, string];
  type: string;
  group: "Web & app" | "Art & design" | "Production" | "3D modeling";
  image: string;
  /** Part of the picture to keep in view when it is cropped */
  focus?: string;
  /** Line art on white: shown whole instead of cropped */
  artwork?: boolean;
  summary: string;
  client?: string;
  services?: string[];
  tech?: string;
  year?: string;
  brief: string;
  solution: string;
  result: string;
  /** Up to three numbers under "The result" */
  results?: { value: string; label: string }[];
  /** What the client said */
  quote?: { text: string; name: string };
  /** Who made it, for example ["DESIGN", "Name"] */
  team?: [role: string, name: string][];
  /** Address of the finished work, for the "Visit website" link */
  website?: string;
  /** More pictures, shown two in a row */
  pictures?: string[];
  /** Address of an article about this project */
  article?: string;
};

const todo = {
  summary: "[One line about this project: who it is for and what it does.]",
  brief: "[The brief, set large. Say in two or three sentences what the client needed and why.]",
  solution: "[Describe the solution in plain words.]",
  result: "[Say what changed for the client.]",
  results: [{ value: "[00%]", label: "[more visitors]" }, { value: "[00]", label: "[hours saved a week]" }, { value: "[00]", label: "[new members]" }],
  quote: { text: "[What the client said about working with you.]", name: "[Name of the client]" },
  team: [["DESIGN", "[Name]"], ["DEVELOPMENT", "[Name]"], ["PROJECT LEAD", "[Name]"]] as [string, string][],
};

/** In the order of the portfolio page. The first one is the big one at the top. */
export const projects: Project[] = [
  { ...todo, slug: "griffity-magazine", name: "Griffity Magazine", lines: ["Griffity", "Magazine"], type: "BRANDING", group: "Art & design", image: "/images/works/magazine.jpg", focus: "62% 45%" },
  { ...todo, slug: "eureka-traders", name: "Eureka Traders", lines: ["Eureka", "Traders"], type: "BRANDING", group: "Art & design", image: "/images/works/eureka.jpg", client: "Eureka Traders" },
  {
    ...todo,
    slug: "sattya-collective",
    name: "Sattya Collective",
    lines: ["Sattya", "Collective"],
    type: "WEB & APP",
    group: "Web & app",
    image: "/images/works/sattya.jpg",
    artwork: true,
    client: "Sattya Media Arts Collective Pvt. Ltd.",
    services: ["Website", "Custom CRM", "Maintenance and support"],
    tech: "[Tech used]",
    website: "[Link to the website]",
    year: "2026",
  },
  { ...todo, slug: "wardrobe-app", name: "Wardrobe app", lines: ["Wardrobe", "app"], type: "UI/UX DESIGN", group: "Web & app", image: "/images/works/wardrobe.jpg" },
  { ...todo, slug: "mystique-kathmandu", name: "Mystique Kathmandu", lines: ["Mystique", "Kathmandu"], type: "3D RENDERING", group: "3D modeling", image: "/images/works/mystique.jpg" },
  { ...todo, slug: "aitc-international", name: "AITC International", lines: ["AITC", "International"], type: "LOGO DESIGN", group: "Art & design", image: "/images/works/aitc.jpg", client: "AITC International", article: "griffity-studios-build-powerful-brand-identities" },
  { ...todo, slug: "griffity-calendar-2024", name: "Griffity Calendar 2024", lines: ["Griffity", "Calendar 2024"], type: "ART & DESIGN", group: "Art & design", image: "/images/works/calendar.jpg", focus: "50% 50%" },
  { ...todo, slug: "griffity-business-cards", name: "Griffity business cards", lines: ["Griffity", "business cards"], type: "BRANDING", group: "Art & design", image: "/images/works/bizcards.jpg" },
];

