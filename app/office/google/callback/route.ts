import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { limit, requireUser } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { finishConnect } from "@/lib/office/google";

/** Google sends the person back here with a code that works once */
export async function GET(request: NextRequest) {
  const user = await requireUser();
  const jar = await cookies();
  const [state, verifier] = (jar.get("griffity_google")?.value ?? "").split(".");
  jar.delete({ name: "griffity_google", path: "/office/google" });
  const q = request.nextUrl.searchParams;
  let result = "connected";
  if (q.get("error")) result = "stopped";
  // The answer has to belong to a question this same browser asked
  else if (!state || !verifier || q.get("state") !== state || !q.get("code")) result = "again";
  else {
    try {
      limit(`google:${user.id}`, 10, 15);
      await finishConnect(user.id, q.get("code")!, verifier);
    } catch (error) {
      if (!(error instanceof Problem)) console.error("Google Calendar:", error);
      result = error instanceof Problem && error.message.startsWith("Tick") ? "boxes" : "again";
    }
  }
  redirect(`/office/calendar?google=${result}`);
}
