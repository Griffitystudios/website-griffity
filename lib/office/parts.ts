// How a payment is counted. Used by the form while someone types, and again on the server.

/** Everything in paisa. `rate` is a percent, or null when the TDS is an exact amount. */
export type Typed = { received: number | null; rate: number | null; tds: number; fee: number; other: number };
/** What is still open on one invoice. `net` is its share without VAT, because TDS is counted before VAT. */
export type Open = { balance: number; net: number };
export type Counted = { received: number; tds: number; total: number; /** For each invoice: everything that counts for it, and what never reached the bank */ each: { amount: number; tds: number; fee: number; other: number }[] };

/** One payment for one or more invoices. The first ones in the list are paid first. */
export function countPayment(t: Typed, open: Open[]): Counted {
  const rest = t.fee + t.other;
  const balance = open.reduce((s, o) => s + o.balance, 0);
  const each = open.map(() => ({ amount: 0, tds: 0, fee: 0, other: 0 }));
  const shares = open.map((o) => ((t.rate ?? 0) / 100) * o.net);
  let extra = 0;
  if (t.received === null) {
    // Nothing typed for the amount: this payment closes everything
    open.forEach((o, i) => { each[i].amount = o.balance; each[i].tds = Math.round(o.balance * shares[i]); });
  } else {
    // What arrived is what was left after TDS, so the percent is of the part before it
    let cash = t.received + rest + (t.rate === null ? t.tds : 0);
    open.forEach((o, i) => {
      if (!(cash > 0)) return;
      const tds = Math.round(o.balance * shares[i]), needed = o.balance - tds;
      // Rounding never leaves one or two paisa open
      const near = shares[i] > 0 && Math.abs(cash - needed) <= 2;
      if (cash >= needed || near) {
        const used = near ? cash : needed;
        each[i].amount = o.balance; each[i].tds = o.balance - used; cash -= used;
      } else {
        each[i].tds = Math.round((cash / (1 - shares[i])) * shares[i]); each[i].amount = cash + each[i].tds; cash = 0;
      }
    });
    extra = cash;
  }
  // An exact TDS, the fee and the rest go to the last invoice first, as far as they fit
  const spread = (key: "tds" | "fee" | "other", value: number) => {
    for (let i = each.length - 1; i >= 0 && value > 0; i--) {
      const room = each[i].amount - each[i].tds - each[i].fee - each[i].other;
      const part = Math.max(0, Math.min(room, value));
      each[i][key] += part; value -= part;
    }
  };
  if (t.rate === null) spread("tds", t.tds);
  spread("fee", t.fee); spread("other", t.other);
  const tds = t.rate === null ? t.tds : each.reduce((s, e) => s + e.tds, 0);
  if (t.received === null) return { received: balance - tds - rest, tds, total: balance, each };
  return { received: t.received, tds, total: each.reduce((s, e) => s + e.amount, 0) + extra, each };
}
