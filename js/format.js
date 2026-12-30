export const amountFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatRWF(value) {
  const sign = value < 0 ? "-" : "";
  return `${sign}RWF ${amountFormat.format(Math.abs(value))}`;
}

export function monthLabel(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
