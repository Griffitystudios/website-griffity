import "server-only";
import { isCurrency } from "./currencies";

// The rate of Nepal Rastra Bank for a day. Only a suggestion: someone can always type another one.

export type Rate = { rate: number; day: string };
const known = new Map<string, { rates: Map<string, number>; day: string; until: number }>();
type Answer = { data?: { payload?: { date: string; rates: { currency: { iso3?: string; ISO3?: string; unit: number }; buy: string | number }[] }[] } };

export async function bankRate(currency: string, day: string): Promise<Rate | null> {
  if (!isCurrency(currency) || currency === "NPR" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return null;
  let found = known.get(day);
  if (!found || found.until < Date.now()) {
    try {
      // Nothing is published on some days, so the newest of the last ten counts
      const from = new Date(Date.parse(day) - 10 * 86_400_000).toISOString().slice(0, 10);
      const r = await fetch(`${process.env.RATES_URL || "https://www.nrb.org.np/api/forex/v1/rates"}?page=1&per_page=20&from=${from}&to=${day}`, { signal: AbortSignal.timeout(8000), headers: { accept: "application/json" }, cache: "no-store" });
      const list = ((await r.json()) as Answer).data?.payload ?? [];
      const last = list.filter((p) => p.date <= day && p.rates?.length).sort((a, b) => b.date.localeCompare(a.date))[0];
      if (!last) return null;
      found = { day: last.date, until: Date.now() + 3600_000, rates: new Map(last.rates.map((x) => [String(x.currency.iso3 ?? x.currency.ISO3).toUpperCase(), Number(x.buy) / (Number(x.currency.unit) || 1)])) };
      if (known.size > 60) known.clear();
      known.set(day, found);
    } catch (error) {
      console.error("Exchange rates:", (error as Error).message);
      return null;
    }
  }
  const rate = found.rates.get(currency);
  return rate && Number.isFinite(rate) && rate > 0 ? { rate: Number(rate.toFixed(6)), day: found.day } : null;
}
