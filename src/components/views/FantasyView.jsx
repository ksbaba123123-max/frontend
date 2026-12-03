import { useMemo, useState } from "react";
import { CONTESTS } from "../../data/fantasy";
import LegalNote from "../common/LegalNote";
import "./views.css";

export default function FantasyView({ query, onJoin }) {
  const [joined, setJoined] = useState([]);
  const contests = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CONTESTS;
    return CONTESTS.filter((item) =>
      `${item.name} ${item.match}`.toLowerCase().includes(q)
    );
  }, [query]);

  function join(contest) {
    setJoined((prev) => (prev.includes(contest.id) ? prev : [...prev, contest.id]));
    onJoin(`${contest.name} joined in demo`);
  }

  return (
    <section className="fantasy">
      <header className="view-head light">
        <p>FANTASY 11</p>
        <h1>Pick a contest</h1>
      </header>
      {contests.length === 0 ? (
        <p className="view-empty dark">No contests match that search.</p>
      ) : (
        <div className="contest-grid">
          {contests.map((contest) => {
            const done = joined.includes(contest.id);
            return (
              <article key={contest.id} className="contest">
                <header>
                  <h2>{contest.name}</h2>
                  <b>{contest.prize}</b>
                </header>
                <p>{contest.match}</p>
                <div className="bar" aria-hidden="true">
                  <span style={{ width: `${contest.filled}%` }} />
                </div>
                <footer>
                  <span>{contest.spots}</span>
                  <em>{contest.entry}</em>
                  <button type="button" disabled={done} onClick={() => join(contest)}>
                    {done ? "JOINED" : "JOIN"}
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}
      <LegalNote />
    </section>
  );
}
