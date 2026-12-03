const MARKETS = ["one", "draw", "two"];
const SIDES = ["back", "lay"];

function stepFor(value) {
  if (value >= 100) return 10;
  if (value >= 20) return 0.5;
  if (value >= 8) return 0.1;
  return 0.02;
}

function formatPrice(value) {
  if (value >= 100) return String(Math.round(value));
  return value.toFixed(2);
}

function movePrice(current, origin) {
  const value = Number(current);
  const base = Number(origin);
  if (!(value > 1) || !(base > 1)) return current;
  const step = stepFor(value);
  const direction = Math.random() < 0.5 ? -1 : 1;
  let next = value + direction * step;
  const floor = Math.max(1.02, base * 0.88);
  const ceil = base * 1.12;
  if (next < floor) next = value + step;
  if (next > ceil) next = value - step;
  if (!(next > 1) || Math.abs(next - value) < 0.001) return current;
  return formatPrice(next);
}

function moveSize(size) {
  const value = Number(size);
  if (!(value > 0)) return size || "";
  const next = value * (0.94 + Math.random() * 0.12);
  return next >= 100 ? next.toFixed(0) : next.toFixed(2);
}

function nudgeQuote(quote) {
  if (!quote || !(Number(quote.price) > 1) || Math.random() > 0.5) {
    return quote ? { ...quote, dir: "" } : quote;
  }
  const origin = quote.origin || quote.price;
  const price = movePrice(quote.price, origin);
  const dir = Number(price) > Number(quote.price) ? "up" : Number(price) < Number(quote.price) ? "down" : "";
  if (!dir) return { ...quote, origin, dir: "" };
  return {
    ...quote,
    origin,
    price,
    size: moveSize(quote.size),
    dir,
    tick: (quote.tick || 0) + 1,
  };
}

export function fluctuate(matches) {
  return matches.map((match) => {
    if (Math.random() > (match.live ? 0.72 : 0.38)) return match;
    const odds = { ...match.odds };
    let changed = false;
    for (const market of MARKETS) {
      const next = { ...odds[market] };
      for (const side of SIDES) next[side] = nudgeQuote(odds[market][side]);
      const back = Number(next.back?.price);
      const lay = Number(next.lay?.price);
      if (back > 1 && lay > 1 && lay <= back) {
        const bumped = formatPrice(back + stepFor(back));
        next.lay = { ...next.lay, price: bumped, dir: "up", tick: (next.lay.tick || 0) + 1 };
      }
      if (next.back !== odds[market].back || next.lay !== odds[market].lay) changed = true;
      odds[market] = next;
    }
    return changed ? { ...match, odds } : match;
  });
}
