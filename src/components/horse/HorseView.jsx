import { useEffect, useMemo, useState } from "react";
import { RACE, RUNNERS, nudge } from "../../data/horses";
import "./horse.css";

const BACK = ["#d7f0fc", "#a9def8", "#72cff6"];
const LAY = ["#f7b3cb", "#f8c6d8", "#fadcea"];

export default function HorseView({ query, selection, onPick }) {
  const [runners, setRunners] = useState(RUNNERS);

  useEffect(() => {
    const id = setInterval(() => setRunners((list) => nudge(list, RUNNERS)), 1400);
    return () => clearInterval(id);
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return runners;
    return runners.filter((runner) =>
      `${runner.name} ${runner.jockey}`.toLowerCase().includes(q)
    );
  }, [runners, query]);

  return (
    <section className="race">
      <header className="race-top">
        <div className="race-title">
          <strong>{RACE.title}</strong>
          <span className="mark" aria-hidden="true" />
          <em className="cash">SPEED CASH</em>
          <em className="play">IN PLAY</em>
        </div>
        <span className="limits">Min: {RACE.min} | Max: {RACE.max}</span>
      </header>
      <div className="race-cols">
        <span />
        <div>
          <b>BACK</b>
          <b>LAY</b>
        </div>
      </div>
      {list.length === 0 ? (
        <p className="race-empty">No runners match this search.</p>
      ) : (
        list.map((runner) => (
          <article className="runner" key={runner.id}>
            <div className="who">
              <i style={{ background: runner.silk }} />
              <div>
                <strong>{runner.name}</strong>
                <p>
                  <span>Jockey: {runner.jockey}</span>
                  <span>Age: {runner.age}</span>
                </p>
              </div>
            </div>
            <div className="ladder">
              {runner.back.map((cell, index) => (
                <Price
                  key={`b${index}`}
                  cell={cell}
                  tone={BACK[index]}
                  selected={selection?.matchId === runner.id && selection.market === `b${index}`}
                  blocked={runner.suspended && index === 2}
                  onPick={() => pick(onPick, runner, `b${index}`, "back", cell[0])}
                />
              ))}
              {runner.lay.map((cell, index) => (
                <Price
                  key={`l${index}`}
                  cell={cell}
                  tone={LAY[index]}
                  selected={selection?.matchId === runner.id && selection.market === `l${index}`}
                  blocked={runner.suspended && index === 0}
                  onPick={() => pick(onPick, runner, `l${index}`, "lay", cell[0])}
                />
              ))}
              {runner.suspended && <div className="suspended">SUSPENDED</div>}
            </div>
          </article>
        ))
      )}
    </section>
  );
}

function pick(onPick, runner, market, side, price) {
  onPick(
    { id: runner.id, title: `${runner.name} · ${RACE.title}`, sport: "Horse Racing" },
    market,
    side,
    price
  );
}

function Price({ cell, tone, selected, blocked, onPick }) {
  const price = Number(cell[0]);
  const open = price > 1 && !blocked;
  return (
    <button
      type="button"
      className={selected ? "px on" : "px"}
      style={{ background: tone }}
      disabled={!open}
      onClick={onPick}
    >
      {blocked ? null : (
        <>
          <b>{show(price)}</b>
          <small>{price > 1 ? show(cell[1]) : "0"}</small>
        </>
      )}
    </button>
  );
}

function show(value) {
  const n = Number(value);
  if (!n) return "0";
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}
