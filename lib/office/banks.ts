import "server-only";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run } from "./db";
import { text } from "./settings";

export type Bank = { id: number; holder: string; account: string; bank: string; branch: string; place: string; swift: string; swiftLong: string; active: boolean };
export type BankInput = Omit<Bank, "id">;
type Row = Omit<Bank, "active"> & { active: number };
const select = "SELECT id, holder, account, bank, branch, place, swift, swift_long AS swiftLong, active FROM banks";
const read = (r: Row): Bank => ({ ...r, active: r.active === 1 });

export const listBanks = () => all<Row>(`${select} ORDER BY active DESC, id`).map(read);
export const activeBanks = () => listBanks().filter((b) => b.active);

export function saveBank(id: number | null, input: BankInput, by: string) {
  const v = [text(input.holder, "Account name", 120), text(input.account, "Account number", 40), text(input.bank, "Bank", 120), text(input.branch, "Branch", 120), text(input.place, "Location", 160), text(input.swift, "SWIFT, 8 characters", 8).toUpperCase(), text(input.swiftLong, "SWIFT, 11 characters", 11).toUpperCase()];
  const [holder, account, bank, , , swift, long] = v;
  if (!holder || !account || !bank) throw new Problem("Fill in the account name, the account number and the bank.");
  if (swift && !/^[A-Z0-9]{8}$/.test(swift)) throw new Problem("The short SWIFT code has 8 letters or numbers.");
  if (long && !/^[A-Z0-9]{11}$/.test(long)) throw new Problem("The long SWIFT code has 11 letters or numbers.");
  if (one("SELECT 1 FROM banks WHERE account = ? AND bank = ? COLLATE NOCASE AND id <> ?", account, bank, id ?? -1)) throw new Problem("This account is already in the list.");
  if (id === null) run("INSERT INTO banks (holder, account, bank, branch, place, swift, swift_long) VALUES (?, ?, ?, ?, ?, ?, ?)", ...v);
  else if (!run("UPDATE banks SET holder = ?, account = ?, bank = ?, branch = ?, place = ?, swift = ?, swift_long = ?, active = ? WHERE id = ?", ...v, input.active ? 1 : 0, id).changes) throw new Problem("This account was not found.");
  // Only the last digits, because more people can read the activity
  log(by, `${id === null ? "Added" : "Changed"} the bank account at ${bank}, ending in ${account.slice(-4)}`);
}

/** The account printed on an invoice. It is kept with the invoice, so changing the list later never changes a paper that was sent. */
export function invoiceBank(saved: string): Bank | null {
  if (saved) return JSON.parse(saved) as Bank;
  const list = activeBanks();
  return list.length === 1 ? list[0] : null;
}
export function chooseBank(invoice: number, id: number): Bank {
  const bank = activeBanks().find((b) => b.id === id);
  if (!bank) throw new Problem("Choose a bank account.");
  run("UPDATE invoices SET bank = ? WHERE reference_id = ?", JSON.stringify(bank), invoice);
  return bank;
}
