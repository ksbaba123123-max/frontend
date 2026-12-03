import { MAIN_NAV } from "../../data/sports";
import SportIcon from "../icons/SportIcon";
import "./nav.css";

function navClass(item, active) {
  const parts = ["nav-btn"];
  if (active === item.id) parts.push("active");
  if (item.id === "Casino") parts.push("casino");
  if (item.id === "Fantasy 11" || item.id === "Predix") parts.push("fantasy");
  return parts.join(" ");
}

export default function MainNav({ active, onSelect }) {
  return (
    <nav className="mainnav" aria-label="Sports">
      {MAIN_NAV.map((item) => (
        <button
          type="button"
          key={item.id}
          className={navClass(item, active)}
          aria-current={active === item.id ? "page" : undefined}
          onClick={() => onSelect(item.id)}
        >
          <SportIcon name={item.icon} />
          <span>{item.id}</span>
        </button>
      ))}
    </nav>
  );
}
