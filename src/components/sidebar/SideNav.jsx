import SportIcon from "../icons/SportIcon";
import "./sidebar.css";

export default function SideNav({ items, active, onSelect }) {
  return (
    <aside className="side" aria-label="All sports">
      <div className="side-scroll">
        {items.map((item) => (
          <button
            type="button"
            key={item.id}
            className={active === item.id ? "sport active" : "sport"}
            onClick={() => onSelect(item.id)}
          >
            <SportIcon name={item.icon} />
            <span>{item.id}</span>
            <i className="chev" />
          </button>
        ))}
        <div className="promo">
          <img src="/assets/logo-reddybook.png" alt="ReddyBook" />
        </div>
      </div>
    </aside>
  );
}
