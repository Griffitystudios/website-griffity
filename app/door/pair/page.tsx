import { Pair } from "@/components/office/door-screen";
import { pairLinkWorks } from "@/lib/office/door";

export default async function PairPage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k = "" } = await searchParams;
  return pairLinkWorks(k) ? <Pair link={k} /> : <p className="max-w-[420px] text-soft">This link was used already, or is too old. Make a new one in Work rules.</p>;
}
