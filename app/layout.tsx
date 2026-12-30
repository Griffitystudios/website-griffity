// Ignore missing type declarations for global CSS side-effect import
// TypeScript may complain when no declaration file exists for CSS imports.
// @ts-ignore
import "../globals.css";


import { ReactNode } from "react";
import { poppins } from "@/fonts";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import Script from "next/script";
import { themeScript } from "@/components/site/theme";
import type { Metadata, Viewport } from "next";
import { CompanyProvider } from "@/components/site/company";
import ClosedBar from "@/components/site/closed-bar";
import PreviewBar from "@/components/site/preview-bar";
import { currentUser } from "@/lib/admin/auth";
import { isClosed } from "@/lib/maintenance";
import { getSetting } from "@/lib/office/settings";
import { getCompany, isPreview } from "@/lib/content";

// Pages are made when someone opens them, so changes from the admin panel show at once
// and the year in the footer is always right.
export const dynamic = "force-dynamic";

// The test site must not mix its visits into the real numbers.
const track = process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SITE_ENV !== "test";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#051016",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.griffitystudios.com"),
  icons: {
    icon: "/logos/favicon.svg",
    apple: "/logos/favicon.svg",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Fallback favicon links for older browsers */}
        <link rel="icon" href="/logos/favicon.ico" sizes="any" />
        <link rel="icon" href="/logos/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/logos/apple-touch-icon.png" />
        
        {/* Google Analytics */}
        {track && <GoogleAnalytics gaId="G-ERFLFTBEEK" />}
        
        {/* Ahrefs Analytics - changed to lazyOnload */}
        {track && (
          <Script
            src="https://analytics.ahrefs.com/analytics.js"
            data-key="YZP9Yd1gdOh/bg8OscMkig"
            strategy="lazyOnload"
          />
        )}
        
        <meta name="ahrefs-site-verification" content="fcad86c6c0ed508072002e416ac7f8ed168abfa79bacf55b562e3c211aedf216" />
        <meta name="msapplication-TileColor" content="#e87c41" />
      </head>

      <body className={`${poppins.className} bg-page text-ink antialiased`}>
        {track && <SpeedInsights />}
        {track && <Analytics />}
        <CompanyProvider company={await getCompany()}>{children}</CompanyProvider>
        {(await isPreview()) && <PreviewBar />}
        {isClosed(getSetting("maintenance")) && (await currentUser())?.admin && <ClosedBar />}
      </body>
    </html>
  );
}
