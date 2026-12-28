import Letters from "@/components/office/letters";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listLetters } from "@/lib/office/letters";
import { templates } from "@/lib/office/letter-templates";
import { today } from "@/lib/office/references";
import { getDepartments } from "@/lib/office/settings";

export const metadata = { title: "Letters and contracts" };

export default async function LettersPage() {
  const user = await requireUser("letters");
  const department = getDepartments().find((d) => d.id === user.department);
  return (
    <Letters
      list={listLetters(user)}
      templates={templates.map(({ key, title, about, fields }) => ({ key, title, about, fields }))}
      department={department?.name ?? null}
      me={user.id}
      level={levelOf(user, "letters")}
      today={today()}
    />
  );
}
