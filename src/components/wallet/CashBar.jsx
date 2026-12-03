import "./wallet.css";

export default function CashBar({ mode, onDeposit, onWithdraw }) {
  return (
    <div className="cashbar">
      <button type="button" className={mode === "deposit" ? "dep on" : "dep"} onClick={onDeposit}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="6" width="18" height="13" rx="2" />
          <path d="M3 10h18M12 13v3M10.5 14.5H13" />
        </svg>
        DEPOSIT
      </button>
      <button type="button" className={mode === "withdraw" ? "wit on" : "wit"} onClick={onWithdraw}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 7h11M12 4l4 3-4 3" />
          <rect x="4" y="11" width="16" height="9" rx="2" />
        </svg>
        WITHDRAWAL
      </button>
    </div>
  );
}
