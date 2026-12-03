const MARKETS = ["one", "draw", "two"];

export default function MatchRow({ match, selection, pinned, onPick, onPin }) {
  return (
    <article className="hmatch">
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
          {match.badges.map((code) => (
            <em key={code} className={code.toLowerCase()}>
              {code.toLowerCase()}
            </em>
          ))}
          <button
            type="button"
            className={pinned ? "hstar on" : "hstar"}
            aria-label={pinned ? "Unpin event" : "Pin event"}
            onClick={() => onPin(match.id)}
          >
            {pinned ? "★" : "☆"}
          </button>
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
  );
}
