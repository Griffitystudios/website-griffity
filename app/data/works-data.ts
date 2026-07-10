export type WorkFilterId =
    | "all"
    | "web-app"
    | "art-design"
    | "production"
    | "modeling";

export type WorkProject = {
    id: string;
    title: string;
    categoryLabel: string;
    filter: Exclude<WorkFilterId, "all">;
    image: string;
    number: string;
};

export const WORK_FILTERS: { id: WorkFilterId; label: string }[] = [
    { id: "all", label: "ALL PROJECTS" },
    { id: "web-app", label: "WEB & APP" },
    { id: "art-design", label: "ART & DESIGN" },
    { id: "production", label: "PRODUCTION" },
    { id: "modeling", label: "3D MODELING" },
];

export const WORK_PROJECTS: WorkProject[] = [
    {
        id: "griffity-magazine-1",
        title: "GRIFFITY MAGAZINE",
        categoryLabel: "DESIGN",
        filter: "art-design",
        image: "/images/blogs/Griffity-Studios-Built-Powerful-Brand-Identities.png",
        number: "01",
    },
    {
        id: "griffity-magazine-2",
        title: "GRIFFITY MAGAZINE",
        categoryLabel: "DESIGN",
        filter: "art-design",
        image: "/images/blogs/branding-agency-nepal-why-branding-matters.png",
        number: "03",
    },
    {
        id: "griffity-magazine-3",
        title: "GRIFFITY MAGAZINE",
        categoryLabel: "DESIGN",
        filter: "art-design",
        image: "/images/blogs/ui-ux-design-agency-nepal-guide.png",
        number: "03",
    },
    {
        id: "digital-platform",
        title: "GRIFFITY MAGAZINE",
        categoryLabel: "WEB & APP",
        filter: "web-app",
        image: "/images/blogs/web-design-nepal-2026-guide.png",
        number: "01",
    },
    {
        id: "outdoor-campaign",
        title: "GRIFFITY MAGAZINE",
        categoryLabel: "PRODUCTION",
        filter: "production",
        image: "/images/blogs/Outdoor-Advertising-in-Nepal-Griffity-Studios.png",
        number: "02",
    },
    {
        id: "billboard-series",
        title: "GRIFFITY MAGAZINE",
        categoryLabel: "PRODUCTION",
        filter: "production",
        image: "/images/blogs/Griffity-Studios-Top-Billboard-Designs-Nepal.webp",
        number: "04",
    },
    {
        id: "product-visualization",
        title: "GRIFFITY MAGAZINE",
        categoryLabel: "3D MODELING",
        filter: "modeling",
        image: "/images/careers/gardens.png",
        number: "03",
    },
];
