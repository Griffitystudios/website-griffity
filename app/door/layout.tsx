import type { Metadata } from "next";

export const metadata: Metadata = { title: "Door | Griffity Studios", robots: { index: false, follow: false } };
export default function DoorLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-dvh flex-col items-center justify-center bg-page p-6 text-center text-ink">{children}</main>;
}
