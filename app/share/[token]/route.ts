import { countDownload, sendFile, sharedFile } from "@/lib/office/downloads";

/** For people outside the company, only while the share link of a file is on. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = /^[\w-]{24}$/.test(token) ? sharedFile(token) : null;
  if (!found) return new Response("This link does not work any more. Ask Griffity Studios for a new one.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
  countDownload(found.download);
  return sendFile(found.file);
}
