import { limit, visitor } from "@/lib/admin/auth";
import { portalPaper } from "@/lib/office/papers";
import { linkedDoc } from "@/lib/office/docs";
import { pdfAnswer, pdfFile } from "@/lib/office/pdf";
import { linkedInvoice } from "@/lib/office/send";

const gone = (text: string, status: number) => new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });

const hide = (answer: Response) => { answer.headers.set("X-Robots-Tag", "noindex"); answer.headers.set("Referrer-Policy", "no-referrer"); return answer; };

/** The invoice, letter or minutes behind the private link in a WhatsApp message */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  try { limit(`paper:${await visitor()}`, 60, 15); } catch { return gone("Too many tries. Wait a few minutes and open it again.", 429); }
  const { token } = await params;
  const paper = await linkedDoc(token);
  if (paper) return hide(pdfFile(paper.data, paper.name));
  const found = linkedInvoice(token);
  const made = found && portalPaper(found, "invoice", found.id);
  if (!made) return gone("This link does not work any more. Ask Griffity Studios for a new one.", 404);
  const answer = await pdfAnswer(made.document, made.name);
  return hide(answer);
}
