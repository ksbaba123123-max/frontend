function quote(price, size) {
  if (!price || price === "-") return null;
  return { price: String(price), size: size && size !== "-" ? String(size) : "" };
}

function side(text) {
  if (!text || text === "-") return { back: null, lay: null };
  const parts = text.split("|");
  const back = parts[0] || "-";
  const lay = parts.length > 2 && !String(parts[1]).includes("/")
    ? `${parts[1]}/${parts.slice(2).join("")}`
    : (parts[1] || "-");
  const [backPrice, backSize] = back.split("/");
  const [layPrice, laySize] = lay.split("/");
  return {
    back: quote(backPrice, backSize),
    lay: quote(layPrice, laySize),
  };
}

export function book(text) {
  const [one, draw, two] = String(text || "-;-;-").split(";");
  return { one: side(one), draw: side(draw), two: side(two) };
}

export function event(sport, row) {
  const [title, subtitle, date, time, tags = "", badges = "", prices] = row;
  const id = `${sport}-${title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 64);
  return {
    id,
    sport,
    title,
    subtitle,
    date,
    time,
    live: tags.includes("L"),
    virtual: tags.includes("V"),
    premium: tags.includes("R"),
    badges: badges ? badges.split(" ").filter(Boolean) : [],
    odds: book(prices),
  };
}
