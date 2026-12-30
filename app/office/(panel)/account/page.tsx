import Account from "@/components/admin/account";
import { box } from "@/components/admin/styles";
import { MySignature } from "@/components/office/sign";
import PhoneCode from "@/components/office/phone-code";
import { requireUser } from "@/lib/admin/auth";
import { spareLeft } from "@/lib/admin/phone-code";
import { ownSignature } from "@/lib/office/sign";
import { getSetting } from "@/lib/office/settings";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <Account name={user.name} email={user.email} role={user.role} />
      <section className={`${box} mx-auto mt-5 max-w-[560px] p-5 md:p-7`}>
        <h2 className="mb-1 text-[17px] font-semibold">Your signature</h2>
        <MySignature picture={ownSignature(user)} />
      </section>
      <section className={`${box} mx-auto mt-5 max-w-[560px] p-5 md:p-7`}>
        <h2 className="mb-1 text-[17px] font-semibold">Phone code</h2>
        <PhoneCode on={user.codeOn} spare={spareLeft(user.id)} needed={getSetting("security").codeForAll} />
      </section>
    </>
  );
}
