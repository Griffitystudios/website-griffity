import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Office | Griffity Studios", template: "%s | Griffity Office" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="text-[15px] leading-normal">{children}</div>;
}
