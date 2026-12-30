import { SYSTEM, THING } from "@/lib/cms/schema";

// The first three products, as drafts. Nobody sees them until someone publishes them in the office.
// Everything in [brackets] is still to be written, and is never shown on the real website.

const office = (name: string) => `/images/products/office-${name}.webp`;
export const products = [
  {
    slug: "griffity-office", name: "Griffity Office", gold: "Office", kind: "SYSTEM", layout: SYSTEM, home: true, order: "WhatsApp",
    summary: "The system we made to run our own studio. People, projects, papers and money in one place.",
    image: office("start-dark"), imageLight: office("start-light"), phone: office("phone-dark"), phoneLight: office("phone-light"),
    points: [
      { title: "Everyone knows what is next.", text: "Tasks, dates, files and comments for every project.\nClients follow their project in their own portal.", picture: office("projects-dark"), light: office("projects-light") },
      { title: "Papers that show they are real.", text: "Quotations, invoices, receipts, letters and contracts.\nEach one gets its own number and a QR code. A scan shows if it is real.", picture: office("invoice") },
      { title: "The office in your pocket.", text: "Check in at the door with your own phone.\nAsk for leave, see your tasks and your payslip from anywhere.", picture: office("phone-dark"), light: office("phone-light") },
    ],
    inside: ["Attendance", "Leave", "Payroll", "Work rules", "Projects", "Tasks", "Calendar", "Client portal", "Quotations", "Invoices", "Receipts", "Bills and vendors", "Letters and contracts", "Minutes", "Email", "Reports"],
  },
  {
    slug: "griffity-magazine", name: "Griffity Magazine", gold: "Magazine", kind: "PRINT", layout: THING, home: true, order: "WhatsApp", image: "/images/works/magazine.jpg", focus: "62% 45%",
    summary: "[One line about the magazine.]", about: "[Two or three sentences about the magazine: what is inside, who makes it, and who it is for.]", delivery: "[How payment and delivery work, in one line.]",
    details: ["Issue", "Pages", "Size", "Language"].map((name) => ({ name, value: `[${name}]` })),
  },
  {
    slug: "griffity-calendar", name: "Griffity Calendar", gold: "Calendar", kind: "PRINT", layout: THING, home: true, order: "WhatsApp", image: "/images/works/calendar.jpg",
    summary: "[One line about the calendar.]", about: "[Two or three sentences about the calendar.]", delivery: "[How payment and delivery work, in one line.]",
    details: ["Year", "Size", "Dates"].map((name) => ({ name, value: `[${name}]` })),
  },
];
export const productsPage = {
  pageTitle: "Our", pageGold: "Products", intro: "Tools and prints we make under our own name.",
  seoTitle: "Products | Griffity Studios", seoDescription: "Systems, prints and other things made and sold by Griffity Studios, a creative and tech studio in Lalitpur, Nepal.",
};
