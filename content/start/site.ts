// What the website said on the day the admin panel was added. It is copied into the database once,
// when the database is still empty. After that, change everything in the admin panel, not here.

export const contact = {
  email: "info@griffitystudios.com",
  careersEmail: "hr@griffitystudios.com",
  phones: ["+977 9861292675", "+977 9810967545"],
  address: "Mahalaxmisthan, Lalitpur",
  map: "https://maps.app.goo.gl/y2VDy6SmsppxK8ve8",
  hours: "Office: Mon–Fri, 10 am – 5 pm",
};

export const menu = [
  { label: "Home", href: "/" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "Careers", href: "/careers" },
  { label: "Insights", href: "/blogs" },
  { label: "Contact us", href: "/#contact-us" },
];

export const socials = {
  facebook: "https://facebook.com/griffitystudios",
  instagram: "https://instagram.com/griffitystudios",
  tiktok: "https://www.tiktok.com/@griffitystudios",
  youtube: "https://youtube.com/@griffitystudios",
  x: "https://twitter.com/griffitystudios",
  linkedin: "https://www.linkedin.com/company/griffitystudios",
  whatsapp: "https://wa.me/9779861292675",
};

export const techBehemoths = "https://techbehemoths.com/company/griffity-studios";

// Each line of the name goes on its own row inside the laurel
export const awards = [
  { name: ["CUSTOM", "SOFTWARE", "DEVELOPMENT"], year: 2026 },
  { name: ["GRAPHIC", "DESIGN"], year: 2026 },
  { name: ["BRANDING"], year: 2026 },
];

// Check these with the team: the old website showed different numbers.
export const numbers = [
  { value: "3", label: "YEARS +" },
  { value: "50", label: "BRANDS +" },
  { value: "120", label: "PROJECTS +" },
  { value: "7", label: "AWARDS +" },
  { value: "10", label: "COUNTRIES +" },
  { value: "30k", label: "HOURS +" },
];

export const services = [
  {
    name: "WEB & APP",
    photo: "/images/works/wardrobe.jpg",
    text: "Sites and apps built end-to-end, seamless across devices.",
    items: ["WEBSITE DEVELOPMENT", "WEB APP DEVELOPMENT", "MOBILE APP DEVELOPMENT", "SOFTWARE DEVELOPMENT", "CLOUD & DEV OPS", "SUPPORT & MAINTENANCE"],
  },
  {
    name: "ART & DESIGN",
    photo: "/images/works/magazine.jpg",
    text: "Marks, systems and artwork that make a brand easy to recognise.",
    items: ["LOGO DESIGN", "UI/UX DESIGN", "BRANDING CONSULTATIONS", "REBRANDING STRATEGY", "BRAND GUIDELINES", "ILLUSTRATION & ARTWORK"],
  },
  {
    name: "MARKETING",
    photo: "/images/works/socials.jpg",
    text: "Campaigns and content that keep people coming back.",
    items: ["MARKETING CAMPAIGNS", "SOCIAL MEDIA MANAGEMENT", "INFLUENCER MARKETING", "CONTENT CREATION", "SEO & PERFORMANCE", "DIGITAL ADVERTISING"],
  },
  {
    name: "PRODUCTION",
    photo: "/images/works/ghutghut.jpg",
    text: "Photo and film, from the first script to the final cut.",
    items: ["PHOTOGRAPHY", "VIDEO PRODUCTION", "SCRIPTWRITING", "POST PRODUCTION", "MOTION GRAPHICS"],
  },
  {
    name: "3D MODELING",
    photo: "/images/works/mystique.jpg",
    short: "3D",
    text: "Products and spaces you can see before they exist.",
    items: ["PROTOTYPING", "AR/VR", "ARCHITECTURE", "3D RENDERING"],
  },
  {
    name: "AI SOLUTIONS",
    short: "AI",
    text: "AI that takes care of repeated work, so people can focus on what matters.",
    items: ["AI chatbots", "AI agents", "Workflow automation", "AI integration"],
  },
];

export type Client = { name: string; logo: string };

// Same order as the previous website. On the page: two at the sides, then one in the middle, and so on.
export const sideClients: Client[] = [
  { name: "NCELL", logo: "ncell.svg" },
  { name: "HYATT REGENCY KATHMANDU", logo: "hyatt.png" },
  { name: "VEDA STUDIOS", logo: "veda.svg" },
  { name: "AITC INTERNATIONAL", logo: "aitc.svg" },
  { name: "EUREKA", logo: "eureka.svg" },
  { name: "HULT PRIZE", logo: "hult.svg" },
  { name: "CAFE BOH", logo: "cafe.svg" },
  { name: "MAHAK MAHA", logo: "maha.svg" },
  { name: "GURUKUL ACADEMY", logo: "gurukul.svg" },
  { name: "OPERA ENGINEERING CONSULTANCY", logo: "opera.svg" },
  { name: "MAJESTIC GROUP", logo: "majestic.svg" },
  { name: "SATTYA MEDIA ARTS COLLECTIVE", logo: "sattya.svg" },
  { name: "NEPAKIDS", logo: "nepakids.svg" },
  { name: "BS TAX ACCOUNTANTS", logo: "bstax.svg" },
];

export const middleClients: Client[] = [
  { name: "PRABHU BANK", logo: "prvu.svg" },
  { name: "OFFICE OF THE PRIME MINISTER", logo: "nepal.svg" },
  { name: "NEPAL TELECOM", logo: "ntc.svg" },
  { name: "ADVANCED COLLEGE OF ENGINEERING", logo: "acem.svg" },
  { name: "REMOTE JOB NEPAL", logo: "rjn.svg" },
  { name: "BAGAICHA", logo: "bagaicha.svg" },
];

export type Testimonial = { quote: string; name: string; role: string; company?: string; photo?: string };

// The section stays hidden on the live site until these are real.
export const testimonials: Testimonial[] = [
  {
    quote: "[Your client’s words go here. One honest sentence about what changed after working with Griffity.]",
    name: "[Client name]",
    role: "[Designation]", company: "[Company]",
  },
  { quote: "[A second client’s words go here.]", name: "[Second client]", role: "[Designation]", company: "[Company]" },
  { quote: "[A third client’s words go here.]", name: "[Third client]", role: "[Designation]", company: "[Company]" },
];

export const faqs = [
  {
    topic: "General",
    items: [
      {
        q: "What is Griffity Studios?",
        a: "We're a tech studio from Nepal, creating digital products that mean something, not just to us, but to the people who dreamt it.",
      },
      {
        q: "Which industries do you work with?",
        a: "Hospitality, fintech, telecom, education, nonprofit, and consumer goods. Our portfolio includes Hyatt Regency, Ncell Axiata, Prabhu Bank, and grassroots women's cooperatives.",
      },
      { q: "Where are you?", a: "Mahalaxmisthan, Lalitpur. Our office is open Monday to Friday, 10 am to 5 pm." },
    ],
  },
  {
    topic: "Process",
    items: [
      { q: "How do we start?", a: "Book a free consultation with the form below. Tell us what you want to make, and we reply by email or phone." },
      { q: "Can I send a brief?", a: "Yes. Attach a PDF or Word file, up to 5 MB, to the form below." },
    ],
  },
  {
    topic: "Pricing",
    items: [
      { q: "How much does a project cost?", a: "It depends on the work. Send us a short brief and we send you a quotation." },
      { q: "Is the first consultation free?", a: "Yes, the first consultation is free." },
    ],
  },
  {
    topic: "Projects",
    items: [
      { q: "What services do you offer?", a: "Web and app development, art and design, marketing, photo and film production, and 3D modeling." },
      { q: "Can I see your work?", a: "Yes. Open Portfolio in the menu to see our projects." },
    ],
  },
];

/** "How we work" on the portfolio page */
export const steps = [
  { title: "Talk", text: "Tell us what you want to make. The first consultation is free." },
  { title: "Quotation", text: "Send a short brief, and we send you a clear quotation." },
  { title: "Make", text: "We design and build. You see the work and give feedback on the way." },
  { title: "Launch", text: "We hand it over, help you go live, and stay for support." },
];
