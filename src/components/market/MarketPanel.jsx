import { useMemo } from "react";
import LegalNote from "../common/LegalNote";
import { SPORTS } from "../../data/sports";
import MatchRow from "./MatchRow";
import "../home/home.css";
import "./market.css";

const ORDER = SPORTS.map((item) => item.id);
const PILLS = [
  { key: "live", label: "LIVE" },
  { key: "virtual", label: "VIRTUAL" },
  { key: "premium", label: "PREMIUM" },
];

export default function MarketPanel({ matches, filters, onToggle, selection, onPick, pinned, onPin }) {
  const groups = useMemo(() => {
    const buckets = new Map();
    matches.forEach((item) => {
      const list = buckets.get(item.sport) || [];
      list.push(item);
      buckets.set(item.sport, list);
    });
    return ORDER.filter((sport) => buckets.has(sport)).map((sport) => [sport, buckets.get(sport)]);
  }, [matches]);

  return (
    <section className="board">
      {groups.length === 0 ? (
        <div className="empty">No events match this filter.</div>
      ) : (
        groups.map(([sport, rows]) => (
          <section key={sport}>
            <header className="hhead">
              <strong>{sport}</strong>
              <div className="hcols" aria-hidden="true">
                <span>1</span>
                <span>X</span>
                <span>2</span>
              </div>
              <div className="hchips">
                {PILLS.map((pill) => (
                  <button
                    type="button"
                    key={pill.key}
                    className={filters[pill.key] ? "on" : undefined}
                    aria-pressed={filters[pill.key]}
                    onClick={() => onToggle(pill.key)}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </header>
            {rows.map((item) => (
              <MatchRow
                key={item.id}
                match={item}
                selection={selection}
                pinned={pinned.includes(item.id)}
                onPick={onPick}
                onPin={onPin}
              />
            ))}
          </section>
        ))
      )}
      <LegalNote />
    </section>
  );
}
