import { doorPicture, isScreen } from "@/lib/office/door";

/** The code of this moment, only for the screen that was set up at the door */
export async function GET() {
  const headers = { "cache-control": "no-store" };
  if (!(await isScreen())) return Response.json({ error: "Not the door screen" }, { status: 403, headers });
  return Response.json(await doorPicture(), { headers });
}
