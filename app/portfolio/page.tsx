import Footer from "@/components/footer";
import PortfolioConsultationSection from "@/components/portfolio-page/consultation-section";
import PortfolioHeroSection from "@/components/portfolio-page/hero-section";
import WorksGrid from "@/components/portfolio-page/works-grid";
import type { PortfolioProject } from "@/components/portfolio";
import { PROJECTS_LIST_QUERY } from "@/sanity/lib/queries";
import { sanityFetch } from "@/sanity/lib/live";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Selected Works | Griffity Studios Portfolio",
    description:
        "Explore selected products, brands, and ideas brought to life by Griffity Studios — a creative agency in Nepal.",
    alternates: {
        canonical: "https://www.griffitystudios.com/portfolio",
    },
    openGraph: {
        title: "Selected Works | Griffity Studios",
        description:
            "A selection of products, brands, and ideas we've brought to life.",
        url: "https://www.griffitystudios.com/portfolio",
        siteName: "Griffity Studios",
        type: "website",
    },
};

export default async function PortfolioPage() {
    const { data: projects } = await sanityFetch({ query: PROJECTS_LIST_QUERY });
    return (
        <div className="min-h-screen bg-body text-white">
            <PortfolioHeroSection />
            <WorksGrid projects={projects as PortfolioProject[]} />
            <PortfolioConsultationSection />
            <Footer />
        </div>
    );
}
