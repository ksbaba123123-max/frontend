import SlideRow from "./SlideRow";
import "./home.css";

const POPULAR = [
  { id: "1", title: "Creed Roomz" },
  { id: "2", title: "Insta Live" },
  { id: "3", title: "Aviator" },
  { id: "4", title: "Bikini Games" },
  { id: "5", title: "Lightning" },
  { id: "6", title: "Sexy" },
  { id: "7", title: "Mines" },
  { id: "8", title: "Chicken Road" },
];

const LAUNCH = [
  { id: "teen", title: "Teen Patti" },
  { id: "aviator", title: "Aviator" },
  { id: "lightning", title: "Lightning Roulette" },
  { id: "andar", title: "Andar Bahar" },
  { id: "roulette", title: "Roulette" },
  { id: "poker", title: "Poker" },
  { id: "queen", title: "Queen Race" },
  { id: "worli", title: "Worli Matka" },
  { id: "race20", title: "Race 20" },
  { id: "dragon", title: "Dragon Tiger" },
];

export default function HomePromo({ onOpen }) {
  return (
    <>
      <div className="popular-thumbs" aria-label="Popular games">
        {POPULAR.map((item) => (
          <button type="button" key={item.id} className="popular-thumb" onClick={() => onOpen("Casino")}>
            <img src={`/thumbs/${item.id}.gif`} alt={item.title} />
          </button>
        ))}
      </div>

      <h2 className="launch-title">NEW LAUNCH</h2>

      <SlideRow className="launch" slidesPerView={3} spaceBetween={2} loop autoplay navigation>
        {LAUNCH.map((item) => (
          <button type="button" key={item.id} className="launch-card" onClick={() => onOpen("Casino")}>
            <img src={`/casino/casino-${item.id}.jpg`} alt={item.title} />
          </button>
        ))}
      </SlideRow>
    </>
  );
}
