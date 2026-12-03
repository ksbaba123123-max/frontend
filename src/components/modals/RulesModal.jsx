import Modal from "./Modal";

const RULES = [
  "Blue cells are Back prices. Pink cells are Lay prices.",
  "A dash means that side has no price yet.",
  "The bet slip maths is only for this demo screen.",
  "Login stays in this browser tab. It is not a real account.",
  "There are no deposits, withdrawals, or real-money bets.",
  "18+ only. Please play responsibly.",
];

export default function RulesModal({ onClose }) {
  return (
    <Modal title="Rules" onClose={onClose}>
      <ul className="rules">
        {RULES.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
    </Modal>
  );
}
