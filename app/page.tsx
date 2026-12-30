import React from "react";
import { cookies } from "next/headers";
import Countdown from "@/components/launch/countdown";
import { phaseAt, timeNow } from "@/lib/launch";
import { jsonLdHtml } from "@/lib/json-ld";
import { Metadata } from "next";
import Hero from "../components/hero";
import Loader from "../components/loader";
import Services from "@/components/services";
import Client from "@/components/clients";
import Footer from "@/components/footer";
import TrustedClient from "@/components/trustedClient";
import Reels from "@/components/reels";
import Reels2 from "@/components/reels2";
import About from "@/components/about";
import JoinUs from "@/components/join-us";
import GriffityBg from "@/components/bg-logo";
import Nav from "@/components/nav/Nav";
import { navConfig } from "@/config/nav";

export const metadata: Metadata = {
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

type Props = { searchParams: Promise<{ time?: string | string[] }> };

const Page = async ({ searchParams }: Props) => {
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
      addressLocality: "Kathmandu",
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

  // Until the new website opens, the homepage is the countdown. "Visit old site" sets the cookie.
  // NEW_SITE_READY=1: this address opens the new website from midnight, so the button to it can show.
  const now = timeNow(process.env.COUNTDOWN_PREVIEW !== "1", (await searchParams).time);
  const phase = phaseAt(now);
  if (phase === "day" || (phase === "before" && !(await cookies()).has("old-site"))) {
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(websiteJsonLd)} />
        <Countdown now={now} oldSite="/old-site" next={process.env.NEW_SITE_READY === "1" ? "visit" : "soon"} brand="Griffity Studios. Creative branding, web design and web development agency in Nepal." />
      </>
    );
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(jsonLd)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(websiteJsonLd)}
      />
      <main className="relative ">

        <h4 className="sr-only">Griffity Studios | Creative Branding & Web Development in Nepal</h4>
        <p className="sr-only">
          Creative branding, web design, and web development agency in Nepal delivering award-winning solutions.
        </p>
        <Loader />
        <Hero />
        <div className="relative overflow-hidden">
          {/* <GradientRec /> */}
          <About />
          {/* <Clientnumber /> */}
          <Services />
        </div>
        <div className="h-screen flex flex-col justify-center items-center overflow-hidden mb-10 sm:mb-96">
          <Reels2 />
          <Reels />
        </div>
        <TrustedClient />

        <Client />
        <div className="relative overflow-hidden max-w-screen-3xl mx-auto">
          <GriffityBg />
          <JoinUs />
          <Footer />
        </div>
      </main>
    </>
  );
};

export default Page;
