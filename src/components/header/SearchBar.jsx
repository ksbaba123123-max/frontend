import "./topbar.css";

export default function SearchBar({ query, onQuery }) {
  return (
    <form
      className={query ? "search-bar has-query" : "search-bar"}
      onSubmit={(event) => event.preventDefault()}
      role="search"
    >
      <input
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder="Search Events"
        aria-label="Search events"
        autoComplete="off"
      />
      {query ? (
        <button type="button" className="search-clear" onClick={() => onQuery("")} aria-label="Clear search">
          ×
        </button>
      ) : null}
      <button type="submit" className="search-go" aria-label="Search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      </button>
    </form>
  );
}
