// How a payment is counted. Used by the form while someone types, and again on the server.

/** Everything in paisa. `rate` is a percent, or null when the TDS is an exact amount. */
export type Typed = { received: number | null; rate: number | null; tds: number; fee: number; other: number };
/** `net` is the share of the invoice without VAT, because TDS is counted before VAT */
export function countPayment(t: Typed, balance: number, net: number) {
  const rest = t.fee + t.other;
  const share = ((t.rate ?? 0) / 100) * net;
  // Nothing typed for the amount: this payment closes the invoice
  if (t.received === null) {
    const tds = t.rate === null ? t.tds : Math.round(balance * share);
    return { received: balance - tds - rest, tds, total: balance };
  }
  if (t.rate === null) return { received: t.received, tds: t.tds, total: t.received + t.tds + rest };
  // What arrived is what was left after TDS, so the percent is of the part before it
  let tds = Math.round(((t.received + rest) / (1 - share)) * share);
  const off = balance - (t.received + rest + tds);
  // Rounding never leaves one or two paisa open
  if (tds > 0 && off !== 0 && Math.abs(off) <= 2) tds += off;
  return { received: t.received, tds, total: t.received + rest + tds };
}
