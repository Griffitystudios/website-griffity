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
    id: "video-editor",
  title: "Video Editor",
  type: "Freelance",
  location: "Kathmandu, NP (Hybrid)",
  applyLink: "mailto:hr@griffitystudios.com?subject=Application: Video Editor",
  description:
    "Shaping raw footage into stories that move, sell, and stick.",
  aboutRole:
    "You will cut and craft video content for a mix of brand campaigns, social content, and client deliverables — from fast-turnaround reels to polished commercial pieces. You will work closely with the Creative Director and motion/design team to bring concepts to life in the edit.\n\nThis is a hybrid freelance role: expect a mix of in-studio collaboration days and remote editing time, with flexibility around project deadlines.",
  responsibilities: [
    "Edit video content across formats — social reels, brand films, commercials, and event recaps",
    "Collaborate with the Creative Director to translate briefs and storyboards into finished cuts",
    "Manage color correction, sound design, and basic motion graphics for polished final output",
    "Organize and maintain project files, footage libraries, and version control",
    "Turn around quick social-first edits alongside longer-form client deliverables",
  ],
  requirements: [
    "3+ years of professional video editing experience",
    "Strong command of Premiere Pro and After Effects (DaVinci Resolve a plus)",
    "A reel showcasing range — social content, brand storytelling, and commercial work",
    "Comfortable working hybrid, with reliable equipment for remote edit days",
    "Fluent in English and Nepali",
    ],
  },
];
