import type { Currency } from "./trip";

/** CAD per 1 unit of `currency`, from Frankfurter (ECB reference rates, no key). */
export async function cadRate(currency: Currency): Promise<number> {
  if (currency === "CAD") return 1;
  const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${currency}&symbols=CAD`, { cache: "no-store" });
  if (!res.ok) throw new Error(`FX lookup failed (${res.status})`);
  const data = (await res.json()) as { rates?: { CAD?: number } };
  const rate = data.rates?.CAD;
  if (!rate) throw new Error("FX lookup returned no CAD rate");
  return rate;
}
