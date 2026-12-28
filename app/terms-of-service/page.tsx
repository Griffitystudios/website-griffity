import type { Metadata } from "next";
import LegalPage from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service | Griffity Studios",
  description: "The terms for using the website and services of Griffity Studios Pvt. Ltd.",
  alternates: { canonical: "https://www.griffitystudios.com/terms-of-service" },
};

export default function Page() {
  return <LegalPage first="Terms of" gold="Service." policy="terms" />;
}
