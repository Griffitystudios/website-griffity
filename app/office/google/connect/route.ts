import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/auth";
import { googleReady, startConnect } from "@/lib/office/google";

/** Sends the person to Google to choose their account */
export async function GET() {
  await requireUser();
  if (!googleReady()) redirect("/office/calendar");
  const { url, cookie } = startConnect();
  (await cookies()).set("griffity_google", cookie, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/office/google", maxAge: 900 });
  redirect(url);
}
