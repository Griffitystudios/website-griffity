import type { Metadata } from "next";
import LegalPage from "@/components/site/legal-page";
import { cookies } from "@/content/legal";

export const metadata: Metadata = {
  title: "Cookie Policy | Griffity Studios",
  description: "Which cookies the Griffity Studios website uses, and how to control them.",
  alternates: { canonical: "https://www.griffitystudios.com/cookie-policy" },
};

export default function Page() {
  return <LegalPage first="Cookie" gold="Policy." sections={cookies} />;
}
