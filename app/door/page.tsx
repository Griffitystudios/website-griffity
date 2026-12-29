import DoorScreen from "@/components/office/door-screen";
import { isScreen } from "@/lib/office/door";

export default async function DoorPage() {
  return (await isScreen()) ? <DoorScreen /> : <p className="max-w-[420px] text-soft">This is not the door screen. Make a link for it in the office, under Work rules, and open that link on the screen.</p>;
}
