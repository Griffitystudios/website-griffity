import { redirect } from "next/navigation";
import StaffList from "@/components/office/staff";
import Phones from "@/components/office/phones";
import { listPhones } from "@/lib/office/door";
import { requireUser } from "@/lib/admin/auth";
import { listStaff, powers, staffKinds } from "@/lib/office/team";

export const metadata = { title: "Staff" };

export default async function StaffPage() {
  const user = await requireUser("team");
  if (!powers(user).others) redirect("/office");
  return <><StaffList list={listStaff(user)} kinds={staffKinds} admin={user.admin} /><Phones list={listPhones(user)} /></>;
}
