import type { Metadata } from "next";
import LegalPageLayout from "@/components/legal/LegalPageLayout";
import { legalPages } from "@/config/legalPages";
import { navConfig } from "@/config/nav";
import Nav from "@/components/nav/Nav";
import Footer from "@/components/footer";

export const metadata: Metadata = {
  title: "Terms of Service | Griffity Studios",
  description:
    "The terms and conditions governing your use of Griffity Studios' services.",
};

export default function TermsOfServicePage() {
  return <>  <Nav {...navConfig}/><LegalPageLayout page={legalPages["terms-of-service"]} />
  <Footer /></>;
}