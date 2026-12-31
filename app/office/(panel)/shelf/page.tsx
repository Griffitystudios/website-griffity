import Shelf from "@/components/office/shelf";
import { requireUser } from "@/lib/admin/auth";
import { listShelf } from "@/lib/office/shelf";

export const metadata = { title: "Prompts and links" };

export default async function ShelfPage() {
  const user = await requireUser();
  return <Shelf list={listShelf(user)} admin={user.admin} />;
}
