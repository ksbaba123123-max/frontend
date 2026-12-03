import { useMemo } from "react";
import "./ticker.css";

export default function LiveTicker({ matches, onOpen }) {
  const live = useMemo(() => matches.filter((item) => item.live), [matches]);
  if (live.length === 0) return null;

  return (
    <div className="ticker">
      <button type="button" className="ticker-play" aria-label="In Play" onClick={() => onOpen("In-Play")}>
        <span />
      </button>
      <div className="ticker-view">
        <div className="ticker-track" style={{ animationDuration: `${Math.max(24, live.length * 3)}s` }}>
          {[0, 1].map((copy) => (
            <div className="ticker-set" key={copy}>
              {live.map((match) => (
                <button type="button" key={`${copy}-${match.id}`} onClick={() => onOpen(match.sport)}>
                  {match.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
