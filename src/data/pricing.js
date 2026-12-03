export const DEMO_BANK = 10000;

export function inr(value, digits = 2) {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value) || 0);
}

export function exposureOf(stake, price, side) {
  const amount = Number(stake) || 0;
  const odds = Number(price) || 0;
  if (side === "lay") return amount * Math.max(odds - 1, 0);
  return amount;
}

export function profitOf(stake, price, side) {
  const amount = Number(stake) || 0;
  const odds = Number(price) || 0;
  if (side === "back") return amount * Math.max(odds - 1, 0);
  return amount;
}

export function liability(bet) {
  return exposureOf(bet.stake, bet.price, bet.side);
}
