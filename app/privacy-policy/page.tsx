import type { Metadata } from "next";
import LegalPage from "@/components/site/legal-page";
import { privacy } from "@/content/legal";

export const metadata: Metadata = {
  title: "Privacy Policy | Griffity Studios",
  description: "How Griffity Studios collects, uses and protects your personal information.",
  alternates: { canonical: "https://www.griffitystudios.com/privacy-policy" },
};

export default function Page() {
  return <LegalPage first="Privacy" gold="Policy." sections={privacy} />;
}
