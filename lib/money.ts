// Prices are whole naira. 12500 -> "₦12,500"
export function formatNaira(amount: number): string {
  return "₦" + Math.trunc(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
