export interface Job {
  id: string;
  title: string;
  type: string; // "Full-time"
  location: string; // "Kathmandu, NP"
  applyLink: string;
  description: string; // short teaser shown collapsed
  aboutRole: string;
  responsibilities: string[];
  requirements: string[];
}

export const jobs: Job[] = [
  {
    id: "brand-designer",
    title: "Brand Designer",
    type: "Full-time",
    location: "Kathmandu, NP",
    applyLink: "mailto:hr@griffitystudios.com?subject=Application: Brand Designer",
    description:
      "Crafting visual identities that resonate and endure across all touchpoints.",
    aboutRole:
      "You will be the architect of visual stories for brands like Ncell, Hyatt Regency, and emerging startups. From logo systems to full identity rollouts, you will define how the world sees our clients.\n\nThis role reports to the Creative Director and sits within a team of 4 designers.",
    responsibilities: [
      "Lead end-to-end brand identity projects",
      "Develop visual systems, style guides, and asset libraries",
      "Present concepts and direction to clients directly",
      "Mentor junior designers and maintain quality standards",
    ],
    requirements: [
      "2+ years in brand or visual design",
      "Mastery of Figma, Illustrator, and Adobe CC",
      "A portfolio demonstrating strong identity systems",
      "Fluent in English and Nepali",
    ],
  },
];