// Currencies for invoices and quotations: code, name, one, many, small part.
const list: [string, string, string, string, string][] = [
  ["NPR", "Nepali rupee", "rupee", "rupees", "paisa"], ["USD", "US dollar", "US dollar", "US dollars", "cents"], ["GBP", "British pound", "pound sterling", "pounds sterling", "pence"], ["EUR", "Euro", "euro", "euros", "cents"], ["AUD", "Australian dollar", "Australian dollar", "Australian dollars", "cents"], ["CAD", "Canadian dollar", "Canadian dollar", "Canadian dollars", "cents"], ["INR", "Indian rupee", "Indian rupee", "Indian rupees", "paise"],
  ["AED", "UAE dirham", "UAE dirham", "UAE dirhams", "fils"], ["BDT", "Bangladeshi taka", "Bangladeshi taka", "Bangladeshi taka", "poisha"], ["BRL", "Brazilian real", "Brazilian real", "Brazilian reais", "centavos"], ["BTN", "Bhutanese ngultrum", "ngultrum", "ngultrum", "chhertum"], ["CHF", "Swiss franc", "Swiss franc", "Swiss francs", "rappen"], ["CNY", "Chinese yuan", "Chinese yuan", "Chinese yuan", "fen"], ["CZK", "Czech koruna", "Czech koruna", "Czech koruna", "haler"], ["DKK", "Danish krone", "Danish krone", "Danish kroner", "øre"], ["HKD", "Hong Kong dollar", "Hong Kong dollar", "Hong Kong dollars", "cents"], ["IDR", "Indonesian rupiah", "Indonesian rupiah", "Indonesian rupiah", "sen"], ["ILS", "Israeli shekel", "Israeli shekel", "Israeli shekels", "agorot"], ["JPY", "Japanese yen", "Japanese yen", "Japanese yen", "sen"], ["KRW", "South Korean won", "South Korean won", "South Korean won", "jeon"], ["LKR", "Sri Lankan rupee", "Sri Lankan rupee", "Sri Lankan rupees", "cents"], ["MVR", "Maldivian rufiyaa", "Maldivian rufiyaa", "Maldivian rufiyaa", "laari"], ["MXN", "Mexican peso", "Mexican peso", "Mexican pesos", "centavos"], ["MYR", "Malaysian ringgit", "Malaysian ringgit", "Malaysian ringgit", "sen"], ["NOK", "Norwegian krone", "Norwegian krone", "Norwegian kroner", "øre"], ["NZD", "New Zealand dollar", "New Zealand dollar", "New Zealand dollars", "cents"], ["PHP", "Philippine peso", "Philippine peso", "Philippine pesos", "centavos"], ["PKR", "Pakistani rupee", "Pakistani rupee", "Pakistani rupees", "paisa"], ["PLN", "Polish zloty", "Polish zloty", "Polish zlotys", "groszy"], ["QAR", "Qatari riyal", "Qatari riyal", "Qatari riyals", "dirhams"], ["SAR", "Saudi riyal", "Saudi riyal", "Saudi riyals", "halalas"], ["SEK", "Swedish krona", "Swedish krona", "Swedish kronor", "öre"], ["SGD", "Singapore dollar", "Singapore dollar", "Singapore dollars", "cents"], ["THB", "Thai baht", "Thai baht", "Thai baht", "satang"], ["TRY", "Turkish lira", "Turkish lira", "Turkish lira", "kurus"], ["TWD", "Taiwan dollar", "Taiwan dollar", "Taiwan dollars", "cents"], ["VND", "Vietnamese dong", "Vietnamese dong", "Vietnamese dong", "xu"], ["ZAR", "South African rand", "South African rand", "South African rand", "cents"],
];
export const currencies = list.map(([code, name]) => ({ code, name }));
export const isCurrency = (code: string) => list.some(([c]) => c === code);

const small = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const below = (n: number): string => (n < 20 ? small[n] : n < 100 ? tens[Math.floor(n / 10)] + (n % 10 ? `-${small[n % 10]}` : "") : `${small[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${below(n % 100)}` : ""}`);
/** With millions, the way clients outside Nepal count. Rupees use `inWords` with lakhs. */
export function foreignWords(amount: number, code: string) {
  const [, , one, many, part] = list.find(([c]) => c === code) ?? ["", "", code, code, "cents"];
  const whole = Math.floor(amount / 100), rest = amount % 100;
  const groups: string[] = [];
  let n = whole;
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]] as [number, string][]) if (n >= size) { groups.push(`${below(Math.floor(n / size))} ${name}`); n %= size; }
  if (n || !whole) groups.push(`${groups.length && n < 100 ? "and " : ""}${below(n)}`);
  const line = `${groups.join(" ")} ${whole === 1 ? one : many}${rest ? ` and ${below(rest)} ${rest === 1 ? part.replace(/^cents$/, "cent").replace(/^pence$/, "penny") : part}` : ""} only.`;
  return line[0].toUpperCase() + line.slice(1);
}
