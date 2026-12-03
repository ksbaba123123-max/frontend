import { useMemo, useState } from "react";
import { CHIPS, GAMES, PROVIDERS } from "../../data/casino";
import "./casino.css";

export default function CasinoView({ query }) {
  const [provider, setProvider] = useState("ALL");
  const [chip, setChip] = useState("Others");
  const [local, setLocal] = useState("");
  const [active, setActive] = useState(null);

  const games = useMemo(() => {
    const q = `${query} ${local}`.trim().toLowerCase();
    return GAMES.filter((game) => {
      const groupOk = provider === "ALL" || game.group === provider;
      const chipOk = chip === "Others" || game.chip === chip;
      const text = `${game.name} ${game.line}`.toLowerCase();
      return groupOk && chipOk && (!q || text.includes(q));
    });
  }, [query, local, provider, chip]);

  return (
    <section className="lobby">
      <header className="lobby-bar">
        <h1>
          <span className="lobby-speaker" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3 10v4h4l5 4V6L7 10H3z" />
              <path d="M16 8.5a5 5 0 010 7" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </span>
          CASINO
        </h1>
        <form className="lobby-search" onSubmit={(event) => event.preventDefault()}>
          <input
            value={local}
            onChange={(event) => setLocal(event.target.value)}
            placeholder="Search Games..."
            aria-label="Search games"
          />
          <button type="submit" aria-label="Search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </button>
        </form>
      </header>

      <div className="providers" role="tablist" aria-label="Game groups">
        {PROVIDERS.map((item) => (
          <button
            type="button"
            key={item}
            role="tab"
            aria-selected={provider === item}
            className={provider === item ? "on" : undefined}
            onClick={() => setProvider(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="chips" aria-label="Game types">
        {CHIPS.map((item) => (
          <button
            type="button"
            key={item}
            className={chip === item ? "on" : undefined}
            onClick={() => setChip(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {active && (
        <div className="table-note">
          <b>{active.name}</b>
          <span>Demo table only. No real play on this screen.</span>
          <button type="button" onClick={() => setActive(null)}>Close</button>
        </div>
      )}

      {games.length === 0 ? (
        <p className="lobby-empty">No games match this filter.</p>
      ) : (
        <div className="posters">
          {games.map((game) => (
            <button
              type="button"
              key={game.id}
              className="poster"
              onClick={() => setActive(game)}
            >
              <img src={`/casino/casino-${game.id}.jpg`} alt="" />
              <span>{game.name}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
