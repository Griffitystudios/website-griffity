// Ignore missing type declarations for global CSS side-effect import
// TypeScript may complain when no declaration file exists for CSS imports.
// @ts-ignore
import "../globals.css";


import { ReactNode } from "react";
import { poppins } from "@/fonts";
import { themeScript } from "@/components/site/theme";
import type { Metadata, Viewport } from "next";
import { CompanyProvider } from "@/components/site/company";
import ClosedBar from "@/components/site/closed-bar";
import Visits from "@/components/site/visits";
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
  title: "Griffity Studios",
  // For pages without their own picture
  openGraph: { siteName: "Griffity Studios", images: [{ url: "/logos/og-cover.jpg", width: 1200, height: 630, alt: "Griffity Studios" }] },
  twitter: { card: "summary_large_image", images: ["/logos/og-cover.jpg"] },
  metadataBase: new URL("https://www.griffitystudios.com"),
  icons: {
    icon: "/logos/favicon.svg",
    apple: "/logos/favicon.svg",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const preview = await isPreview(), closed = isClosed(getSetting("maintenance"));
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Fallback favicon links for older browsers */}
        <link rel="icon" href="/logos/favicon.ico" sizes="any" />
        <link rel="icon" href="/logos/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/logos/apple-touch-icon.png" />
        
        <meta name="ahrefs-site-verification" content="fcad86c6c0ed508072002e416ac7f8ed168abfa79bacf55b562e3c211aedf216" />
        <meta name="msapplication-TileColor" content="#e87c41" />
      </head>

      <body className={`${poppins.className} bg-page text-ink antialiased`}>
        <CompanyProvider company={await getCompany()}>{children}</CompanyProvider>
        {preview && <PreviewBar />}
        <Visits track={track} off={preview || closed} />
        {closed && (await currentUser())?.admin && <ClosedBar />}
      </body>
    </html>
  );
}
