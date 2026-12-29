import Quotes from "@/components/office/quotes";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listQuotes } from "@/lib/office/quotes";
import { now } from "@/lib/office/team";
import { clientOptions } from "@/lib/office/work";

export const metadata = { title: "Quotations" };

export default async function QuotesPage() {
  const user = await requireUser("money");
  return <Quotes list={listQuotes(user)} clients={clientOptions(user)} today={now().day} level={levelOf(user, "money")} me={user.id} />;
}
