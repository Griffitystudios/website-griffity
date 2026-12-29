import { redirect } from "next/navigation";

/** The paper is the PDF itself, so the screen, the print and the file are always the same */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/portal/pdf/invoice?id=${Number(id)}`);
}
