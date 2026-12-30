import Account from "@/components/admin/account";
import { box } from "@/components/admin/styles";
import PhoneCode from "@/components/office/phone-code";
import { requireUser } from "@/lib/admin/auth";
import { spareLeft } from "@/lib/admin/phone-code";
import { OwnAddress } from "@/components/office/mail-settings";
import { ownSenders } from "@/lib/office/mailer";
import { getSetting } from "@/lib/office/settings";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser();
  const own = ownSenders(user);
  return (
    <>
      <Account name={user.name} email={user.email} role={user.role} />
      <section className={`${box} mx-auto mt-5 max-w-[560px] p-5 md:p-7`}>
        <h2 className="mb-1 text-[17px] font-semibold">Phone code</h2>
        <PhoneCode on={user.codeOn} spare={spareLeft(user.id)} needed={getSetting("security").codeForAll} />
      </section>
      {own.length > 0 && <section className={`${box} mx-auto mt-5 max-w-[560px] p-5 md:p-7`}><h2 className="text-[17px] font-semibold">Sending from your own address</h2>{own.map((s) => <OwnAddress key={s.id} sender={s} />)}</section>}
    </>
  );
}
