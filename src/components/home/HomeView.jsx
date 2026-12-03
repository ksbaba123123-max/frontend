import { useMemo, useState } from "react";
import { SPORTS } from "../../data/sports";
import HomePromo from "./HomePromo";
import "./home.css";

const TABS = [
  { id: "live", label: "LIVE" },
  { id: "virtual", label: "VIRTUAL" },
  { id: "premium", label: "PREMIUM" },
];
const MARKETS = ["one", "draw", "two"];
const SPORT_ORDER = SPORTS.map((item) => item.id);

export default function HomeView({ matches, query, selection, onPick, onOpen }) {
  const [tab, setTab] = useState("live");
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const picked = matches.filter((item) => {
      if (q && !`${item.title} ${item.subtitle}`.toLowerCase().includes(q)) return false;
      if (tab === "virtual") return item.virtual;
      if (tab === "premium") return item.premium;
      return item.live;
    });
    const buckets = new Map();
    picked.forEach((item) => {
      const list = buckets.get(item.sport) || [];
      if (list.length < 4) list.push(item);
      buckets.set(item.sport, list);
    });
    return SPORT_ORDER.filter((sport) => buckets.has(sport)).map((sport) => [
      sport,
      buckets.get(sport),
    ]);
  }, [matches, query, tab]);

  return (
    <section className="home">
      <HomePromo onOpen={onOpen} />

      {groups.length === 0 ? (
        <p className="home-empty">No events in this tab.</p>
      ) : (
        groups.map(([sport, rows]) => (
          <section className="hgroup" key={sport}>
            <header className="hhead">
              <strong>{sport}</strong>
              <div className="hcols" aria-hidden="true">
                <span>1</span>
                <span>X</span>
                <span>2</span>
              </div>
              <div className="hchips">
                {TABS.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={tab === item.id ? "on" : undefined}
                    onClick={() => setTab(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </header>
            {rows.map((match) => (
              <article className="hmatch" key={match.id}>
                <div className="hinfo">
                  <div className="hmeta">
                    <strong className="htitle">{match.title}</strong>
                    <span>{match.subtitle}</span>
                  </div>
                  {match.live ? <b className="hlive">LIVE</b> : <span />}
                  <div className="hside">
                    <span>
                      {match.date} {match.time}
                    </span>
                    {match.live && <i className="htv" aria-hidden="true" />}
                    {match.badges.map((badge) => (
                      <em key={badge} className={badge.toLowerCase()}>
                        {badge.toLowerCase()}
                      </em>
                    ))}
                    <span className="hstar" aria-hidden="true">
                      ☆
                    </span>
                  </div>
                </div>
                <div className="hodds">
                  {MARKETS.flatMap((market) =>
                    ["back", "lay"].map((side) => {
                      const quote = match.odds[market][side];
                      const price = Number(quote?.price);
                      const open = price > 1;
                      const selected =
                        selection?.matchId === match.id &&
                        selection.market === market &&
                        selection.side === side;
                      return (
                        <button
                          type="button"
                          key={`${market}-${side}`}
                          className={`${side}${selected ? " on" : ""}${quote?.dir ? ` ${quote.dir}` : ""}`}
                          disabled={!open}
                          onClick={() => onPick(match, market, side, price)}
                        >
                          {open ? price : "-"}
                        </button>
                      );
                    })
                  )}
                </div>
              </article>
            ))}
          </section>
        ))
      )}
    </section>
  );
}
