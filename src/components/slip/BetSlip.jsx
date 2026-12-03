import { useEffect, useState } from "react";
import { exposureOf, inr, profitOf } from "../../data/pricing";
import "./slip.css";

const MARKET = { one: "1", draw: "X", two: "2" };
const PRESETS = [100, 500, 1000, 5000];

export default function BetSlip({
  selection,
  stake,
  onStake,
  onPlace,
  onClear,
  bets,
  onRemove,
  balance,
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (selection) setOpen(true);
  }, [selection]);

  if (!open) return null;

  const profit = selection ? profitOf(stake, selection.price, selection.side) : 0;
  const risk = selection ? exposureOf(stake, selection.price, selection.side) : 0;

  return (
    <aside className="slip">
      <header className="slip-head">
        <strong>BET SLIP</strong>
        <button type="button" onClick={() => setOpen(false)} aria-label="Hide bet slip">
          ×
        </button>
      </header>
      <div className="slip-body">
        <p className="avail">Available to bet ₹{inr(balance, 0)}</p>
        {selection ? (
          <article className={`pick ${selection.side}`}>
            <header>
              <b>
                {selection.side === "back" ? "BACK" : "LAY"}
                {MARKET[selection.market] ? ` ${MARKET[selection.market]}` : ""}
              </b>
              <button type="button" onClick={onClear} aria-label="Remove selection">
                ×
              </button>
            </header>
            <p>{selection.title}</p>
            <div className="price">@ {formatOdds(selection.price)}</div>
          </article>
        ) : (
          <div className="drop">Tap a blue Back or pink Lay price.</div>
        )}
        <label className="stake">
          Stake
          <input
            inputMode="decimal"
            value={stake}
            onChange={(event) => onStake(event.target.value.replace(/[^\d.]/g, ""))}
          />
        </label>
        <div className="presets">
          {PRESETS.map((amount) => (
            <button
              type="button"
              key={amount}
              className={Number(stake) === amount ? "chip on" : "chip"}
              onClick={() => onStake(String(amount))}
            >
              {amount}
            </button>
          ))}
        </div>
        <div className="calc">
          <span>
            Profit <b>₹{inr(profit)}</b>
          </span>
          <span>
            Liability <b>₹{inr(risk)}</b>
          </span>
        </div>
        <button type="button" className="place" disabled={!selection} onClick={onPlace}>
          PLACE BET
        </button>
        <p className="fine">Demo only. No real-money bet is placed.</p>
        {bets.length > 0 && (
          <ul className="open-bets">
            {bets.map((bet) => (
              <li key={bet.id} className={bet.side}>
                <div>
                  <b>
                    {bet.side === "back" ? "BACK" : "LAY"} {MARKET[bet.market]} @{" "}
                    {formatOdds(bet.price)}
                  </b>
                  <span>{bet.title}</span>
                  <em>₹{inr(bet.stake, 0)}</em>
                </div>
                <button type="button" onClick={() => onRemove(bet.id)} aria-label="Remove bet">
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

function formatOdds(value) {
  return Number.isInteger(value) ? String(value) : Number(value).toFixed(2);
}
