/** 17:05 becomes 5:05 PM */
export const clock = (time: string) => {
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3)} ${h < 12 ? "AM" : "PM"}`;
};
/** Paisa as rupees with commas the way Nepal writes them: 1,20,000.00 */
export const money = (paisa: number, currency = "NPR") => (paisa / 100).toLocaleString(currency === "NPR" || currency === "INR" ? "en-IN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Rs 1,20,000.00 or USD 1,200.00 */
export const cash = (paisa: number, currency = "NPR") => `${currency === "NPR" ? "Rs" : currency} ${money(paisa, currency)}`;
/** For a field: no commas, no .00, empty when zero */
export const plainMoney = (paisa: number) => (paisa ? String(paisa / 100) : "");
export const monthName = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
