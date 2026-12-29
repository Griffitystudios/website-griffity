import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Client portal | Griffity Studios", template: "%s | Griffity client portal" }, robots: { index: false, follow: false } };

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-page text-[15px] leading-normal text-ink"><main className="mx-auto max-w-[1000px] px-5 py-10 md:px-8">{children}</main></div>;
}
