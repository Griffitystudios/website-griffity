import type { Metadata } from "next";
import LegalPageLayout from "@/components/legal/LegalPageLayout";
import { legalPages } from "@/config/legalPages";
import { navConfig } from "@/config/nav";
import Nav from "@/components/nav/Nav";
import Footer from "@/components/footer";

export const metadata: Metadata = {
  title: "Privacy Policy | Griffity Studios",
  description:
    "Learn how Griffity Studios Pvt. Ltd. collects, uses, and protects your information.",
};

export default function PrivacyPolicyPage() {
  return <>  <Nav {...navConfig}/><LegalPageLayout page={legalPages["privacy-policy"]} />
  <Footer /></>;
}