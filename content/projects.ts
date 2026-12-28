import type { StaticImageData } from "next/image";
import aitc from "@/public/images/works/aitc.jpg";
import calendar from "@/public/images/works/calendar.jpg";
import cards from "@/public/images/works/cards.jpg";
import eureka from "@/public/images/works/eureka.jpg";
import magazine from "@/public/images/works/magazine.jpg";
import mystique from "@/public/images/works/mystique.jpg";
import sattya from "@/public/images/works/sattya.jpg";
import wardrobe from "@/public/images/works/wardrobe.jpg";

export type Project = {
  slug: string;
  name: string;
  /** Where the name breaks on the wall and in the page title */
  lines: [string, string];
  type: string;
  group: "Web & app" | "Art & design" | "Production" | "3D modeling";
  image: StaticImageData;
  /** Part of the picture to keep in view when it is cropped */
  focus?: string;
  /** Page colour, and whether text on it is navy or white */
  colour: string;
  text: "navy" | "white";
  /** Line art printed straight on the page colour */
  artwork?: boolean;
  summary: string;
  client?: string;
  services?: string[];
  tech?: string;
  year?: string;
  brief: string;
  solution: string;
  result: string;
  article?: string;
};

const todo = {
  summary: "[One line about this project: who it is for and what it does.]",
  brief: "[Write what the client needed and why. Two or three sentences are enough.]",
  solution: "[Describe the solution in plain words.]",
  result: "[Say what changed for the client. Use real numbers if you have them.]",
};

export const projects: Project[] = [
  { ...todo, slug: "griffity-magazine", name: "Griffity Magazine", lines: ["Griffity", "Magazine"], type: "BRANDING", group: "Art & design", image: magazine, focus: "62% 45%", colour: "#8cc0dc", text: "navy" },
  { ...todo, slug: "mystique-kathmandu", name: "Mystique Kathmandu", lines: ["Mystique", "Kathmandu"], type: "3D RENDERING", group: "3D modeling", image: mystique, colour: "#b0b0b0", text: "navy" },
  { ...todo, slug: "wardrobe-app", name: "Wardrobe app", lines: ["Wardrobe", "app"], type: "UI/UX DESIGN", group: "Web & app", image: wardrobe, colour: "#120c08", text: "white" },
  {
    ...todo,
    slug: "sattya-collective",
    name: "Sattya Collective",
    lines: ["Sattya", "Collective"],
    type: "WEB & APP",
    group: "Web & app",
    image: sattya,
    colour: "#dba039",
    text: "navy",
    artwork: true,
    client: "Sattya Media Arts Collective Pvt. Ltd.",
    services: ["Website", "Custom CRM", "Maintenance and support"],
    tech: "[Tech used]",
    year: "2026",
  },
  { ...todo, slug: "aitc-international", name: "AITC International", lines: ["AITC", "International"], type: "LOGO DESIGN", group: "Art & design", image: aitc, colour: "#0c0c0c", text: "white", client: "AITC International", article: "griffity-studios-build-powerful-brand-identities" },
  { ...todo, slug: "eureka-traders", name: "Eureka Traders", lines: ["Eureka", "Traders"], type: "BRANDING", group: "Art & design", image: eureka, colour: "#d6d6d6", text: "navy", client: "Eureka Traders" },
  { ...todo, slug: "griffity-business-cards", name: "Griffity business cards", lines: ["Griffity", "business cards"], type: "BRANDING", group: "Art & design", image: cards, focus: "50% 40%", colour: "#dcdcdc", text: "navy" },
  { ...todo, slug: "griffity-calendar-2024", name: "Griffity Calendar 2024", lines: ["Griffity", "Calendar 2024"], type: "ART & DESIGN", group: "Art & design", image: calendar, focus: "50% 50%", colour: "#cfd3e0", text: "navy" },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
