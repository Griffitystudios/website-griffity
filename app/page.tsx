import type { Metadata } from "next";
import { cookies } from "next/headers";
import { FestivalPage, FestivalStrings } from "@/components/festivals/sky";
import About from "@/components/home/about";
import Clients from "@/components/home/clients";
import Faqs from "@/components/home/faqs";
import FilmStrips from "@/components/home/film-strips";
import Hero from "@/components/home/hero";
import Insights from "@/components/home/insights";
import Portfolio from "@/components/home/portfolio";
import Products from "@/components/home/products";
import Services from "@/components/home/services";
import Testimonials from "@/components/home/testimonials";
import Countdown from "@/components/launch/countdown";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import Header from "@/components/site/header";
import Loader from "@/components/site/loader";
import { getAwards, getClients, getCompany, getFaqs, getHome, getProducts, getProjects, getServices, getTestimonials } from "@/lib/content";
import { festivalNow, festivalOf } from "@/lib/festivals/show";
import { phaseAt, timeNow } from "@/lib/launch";
import { jsonLdHtml } from "@/lib/json-ld";

const base: Metadata = {
  title: "Griffity Studios | Creative Branding & Web Development Nepal",
  description: "Creative agency in Nepal specializing in branding, web design, video production, and digital marketing. Award-winning solutions to transform your brand.",
  keywords: [
    "branding agency Nepal",
    "creative agency Nepal",
    "web design Nepal",
    "video production Nepal",
    "digital marketing Nepal",
    "logo design Nepal",
    "UI UX design Nepal",
    "Kathmandu creative agency",
    "branding consultation",
    "ecommerce Nepal",
  ],
  authors: [{ name: "Griffity Studios Team" }],
  creator: "Griffity Studios",
  publisher: "Griffity Studios",
  alternates: {
    canonical: "https://www.griffitystudios.com/",
  },
  openGraph: {
    title: "Griffity Studios | Creative Agency in Nepal",
    description: "From branding and design to development and marketing, Griffity Studios delivers full-scale creative solutions that connect your brand with your audience.",
    url: "https://www.griffitystudios.com/",
    siteName: "Griffity Studios",
    images: [
      {
        url: "https://www.griffitystudios.com/logos/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "Griffity Studios - Creative Agency Nepal",
        type: "image/jpeg",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Griffity Studios | Creative Agency in Nepal",
    description: "Your go-to branding and digital agency in Nepal — from visual identity to web, media, marketing, and immersive events.",
    images: ["https://www.griffitystudios.com/logos/og-cover.jpg"],
    creator: "@GriffityStudios",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "2GQTx5-n9JcIS0caqD2mItbou8HvUryLzFeRe8Fj9kM",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = (await getHome()).seo;
  return { ...base, title, description };
}

type Props = { searchParams: Promise<{ time?: string | string[] }> };

const Page = async ({ searchParams }: Props) => {
  // The first day of the website. On 1 January 2027 the homepage opens with a welcome, once for every visitor.
  // When this server gets the domain before that day, COUNTDOWN_OLD_SITE (the address of the old website) shows the countdown first.
  const { time } = await searchParams;
  const test = process.env.NEXT_PUBLIC_SITE_ENV === "test";
  const moment = timeNow(!test, time);
  const phase = phaseAt(moment);
  const oldSite = process.env.COUNTDOWN_OLD_SITE || (test && time ? "https://www.griffitystudios.com" : undefined);
  const brand = "Griffity Studios. Branding, design and web development in Nepal.";
  if (phase === "before" && oldSite) return <Countdown now={moment} oldSite={oldSite} next="visit" brand={brand} />;
  const welcome = phase === "day" && !(await cookies()).has("welcomed");
  const [home, awards, services, projects, clients, testimonials, faqs, company, products] = await Promise.all([getHome(), getAwards(), getServices(), getProjects(), getClients(), getTestimonials(), getFaqs(), getCompany(), getProducts()]);
  const now = festivalNow();
  const festival = now && festivalOf(now.key, now.name);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://www.griffitystudios.com/#organization",
    name: "Griffity Studios",
    url: "https://www.griffitystudios.com",
    logo: {
      "@type": "ImageObject",
      url: "https://www.griffitystudios.com/logos/logo.png",
      width: 250,
      height: 60,
    },
    description: "Full-service creative agency in Nepal specializing in branding, web design, video production, and digital marketing.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Mahalaxmisthan",
      addressLocality: "Lalitpur",
      addressCountry: "NP",
    },
    sameAs: [
      "https://www.facebook.com/griffitystudios",
      "https://www.instagram.com/griffitystudios",
      "https://www.linkedin.com/company/griffitystudios",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Service",
      areaServed: "NP",
      availableLanguage: ["English", "Nepali"],
    },
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://www.griffitystudios.com/#website",
    url: "https://www.griffitystudios.com",
    name: "Griffity Studios",
    description: "Creative Agency in Nepal - Branding, Design & Development",
    publisher: {
      "@id": "https://www.griffitystudios.com/#organization",
    },
    inLanguage: "en-US",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(websiteJsonLd)} />
      {welcome ? <Countdown now={moment} next="behind" brand={brand} /> : <Loader />}
      <Header hanging={festival && <FestivalStrings festival={festival} />} />
      <main className="overflow-x-clip">
        <Hero night={home.night} day={home.day} awards={awards} link={company.techBehemoths} festival={festival} />
        <FestivalPage festival={festival}>
          <About {...home.about} />
          <Services title={home.services} services={services} />
          <FilmStrips strips={home.film} />
          <Portfolio title={home.portfolio} works={projects.filter((p) => p.home)} />
          <Products {...home.products} list={products.filter((p) => p.home).slice(0, 3)} />
          <Clients {...clients} />
          <Testimonials title={home.testimonials} list={testimonials} />
          <Insights />
          <Faqs {...home.faqs} faqs={faqs} />
          <Consultation label="08-GET IN TOUCH" {...home.consultation} />
        </FestivalPage>
      </main>
      <Footer />
    </>
  );
};

export default Page;
