import "./icon.css";

const GLYPH = {
  home: "🏠",
  cricket: "🏏",
  football: "⚽",
  tennis: "🎾",
  fantasy: "🏆",
  cockfight: "🐓",
  politics: "🗳️",
  casino: "🎰",
  book: "📘",
  horse: "🏇",
  hound: "🐕",
  other: "🗂️",
  binary: "💹",
  kabaddi: "🤼",
  basketball: "🏀",
  baseball: "⚾",
  table: "🏓",
  volley: "🏐",
  hockey: "🏒",
  rugby: "🏉",
  mma: "🥊",
  darts: "🎯",
  futsal: "👟",
  predix: "🤖",
  genius: "🧠",
};

export default function SportIcon({ name }) {
  if (name === "live") return <span className="pulse" aria-hidden="true" />;
  return (
    <span className="glyph" aria-hidden="true">
      {GLYPH[name] || "•"}
    </span>
  );
}
