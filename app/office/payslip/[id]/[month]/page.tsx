import { redirect } from "next/navigation";

/** The paper is the PDF itself, so the screen, the print and the file are always the same */
export default async function Page({ params }: { params: Promise<{ id: string; month: string }> }) {
  const { id, month } = await params;
  redirect(`/office/pdf/payslip?id=${Number(id)}&m=${encodeURIComponent(month)}`);
}
