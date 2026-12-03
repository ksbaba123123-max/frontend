import { useState, useRef, useEffect } from "react";
import "./topbar.css";

export default function TopBar({
  onRules,
  onLogin,
  onSignup,
  onHome,
  user,
  userRole,
  onAdmin,
  balance = 0,
  exposure = 0,
  onDeposit,
  onWithdraw,
  onLogout,
  onNotify,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownOpen]);

  const numBal = Number(balance) || 0;
  const numExp = Number(exposure) || 0;
  const numBonus = numBal > 0 ? Number((numBal * 0.1).toFixed(2)) : 0;
  const availableWithdrawal = Math.max(0, Math.floor(numBal - numExp));

  return (
    <div className="top-row">
      <button type="button" className="brand" onClick={onHome} aria-label="ReddyBook home">
        <img src="/assets/logo-reddybook.png" alt="ReddyBook" />
      </button>

      {userRole === "superadmin" && (
        <button type="button" className="topbar-admin-btn" onClick={onAdmin}>
          Admin
        </button>
      )}

      <div className="actions">
        {user ? (
          <div className="user-top-container" ref={dropdownRef}>
            <div className="ribbon-badge-wrapper" onClick={() => setDropdownOpen(!dropdownOpen)}>
              <div className="ribbon-badge">
                <span className="ribbon-badge-label">BAL</span>
              </div>
              <span className="ribbon-badge-value">{Math.floor(numBal)}</span>
            </div>

            <div className="ribbon-badge-wrapper" onClick={() => setDropdownOpen(!dropdownOpen)}>
              <div className="ribbon-badge">
                <span className="ribbon-badge-label">EXP</span>
              </div>
              <span className="ribbon-badge-value">{Math.floor(numExp)}</span>
            </div>

            <button
              type="button"
              className={`topbar-user-trigger ${dropdownOpen ? "active" : ""}`}
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
              <span>{user.toUpperCase()}</span>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                style={{
                  transform: dropdownOpen ? "rotate(180deg)" : "none",
                  transition: "transform 0.2s",
                }}
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {dropdownOpen && (
              <div className="user-profile-dropdown">
                <div className="dropdown-hi-header">HI, {user.toUpperCase()}</div>

                <div className="dropdown-scrollable-body">
                  <div className="dropdown-wallet-breakdown">
                    <div className="wallet-breakdown-row">
                      <div>
                        <div className="breakdown-title">Wallet Amount</div>
                        <div className="breakdown-subtitle">(Inclusive bonus)</div>
                      </div>
                      <div className="breakdown-value">{numBal.toFixed(2)}</div>
                    </div>

                    <div className="wallet-breakdown-row">
                      <div className="breakdown-title">Net Exposure</div>
                      <div className="breakdown-value">{numExp.toFixed(2)}</div>
                    </div>

                    <div className="wallet-breakdown-row">
                      <div className="breakdown-title">Bonus</div>
                      <div className="breakdown-value">{numBonus.toFixed(2)}</div>
                    </div>

                    <div className="wallet-breakdown-row">
                      <div className="breakdown-title">Available Withdrawal</div>
                      <div className="breakdown-value">{availableWithdrawal}</div>
                    </div>
                  </div>

                  <div className="dropdown-action-pills">
                    <div className="dropdown-pill-outlined">
                      <span>AWAITING BONUS</span>
                      <span style={{ fontWeight: "800" }}>25230</span>
                    </div>

                    <button
                      type="button"
                      className="dropdown-pill-solid"
                      onClick={() => {
                        if (onNotify) onNotify("Referral link copied to clipboard!");
                      }}
                    >
                      REFER AND EARN
                    </button>

                    <button
                      type="button"
                      className="dropdown-pill-solid"
                      onClick={() => {
                        if (onNotify) onNotify("Bonus coupon code applied!");
                      }}
                    >
                      BONUS COUPON
                    </button>
                  </div>

                  <div className="dropdown-nav-list">
                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onHome) onHome();
                      }}
                    >
                      <span className="dropdown-item-icon blue">🏠</span>
                      <span>Home</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item deposit-green"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onDeposit) onDeposit();
                      }}
                    >
                      <span className="dropdown-item-icon white">💸</span>
                      <span>Deposit</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item withdraw-maroon"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onWithdraw) onWithdraw();
                      }}
                    >
                      <span className="dropdown-item-icon white">📈</span>
                      <span>Withdraw</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onNotify) onNotify(`User Profile: ${user}`);
                      }}
                    >
                      <span className="dropdown-item-icon gray">👤</span>
                      <span>My Profile</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onNotify) onNotify("Opening Account Statement...");
                      }}
                    >
                      <span className="dropdown-item-icon gray">📑</span>
                      <span>Account Statement</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onRules) onRules();
                      }}
                    >
                      <span className="dropdown-item-icon gray">📜</span>
                      <span>Bonus Rules</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onNotify) onNotify("Stake Settings: Default ₹100");
                      }}
                    >
                      <span className="dropdown-item-icon gray">🎯</span>
                      <span>Stake Settings</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onNotify) onNotify(numExp > 0 ? "Active Bets: Pending Settlement" : "No Unsettled Bets");
                      }}
                    >
                      <span className="dropdown-item-icon gray">📊</span>
                      <span>Unsettled Bets</span>
                    </button>

                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        if (onNotify) onNotify("Password change request: Contact Support or Admin.");
                      }}
                    >
                      <span className="dropdown-item-icon gray">🔒</span>
                      <span>Change Password</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="dropdown-signout-btn"
                  onClick={() => {
                    setDropdownOpen(false);
                    if (onLogout) onLogout();
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>SIGN OUT</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <button type="button" className="signup" onClick={onSignup}>
              SIGNUP
            </button>
            <button type="button" className="login" onClick={onLogin}>
              LOGIN
            </button>
          </>
        )}
      </div>
    </div>
  );
}
