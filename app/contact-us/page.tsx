import type { Metadata } from "next";
import Home, { generateMetadata as home } from "../page";
import OpenAt from "@/components/site/open-at";

/** The homepage, opened at the contact part. For Google it is the same page as "/". */
export async function generateMetadata(): Promise<Metadata> {
  return { ...(await home()), title: "Contact us | Griffity Studios" };
}

export default function ContactPage() {
  return (
    <>
      <OpenAt id="contact-us" />
      <Home />
    </>
  );
}
