import { redirect } from "next/navigation";

/** Meetings are in the calendar now */
export default function MeetingsPage() {
  redirect("/office/calendar");
}
