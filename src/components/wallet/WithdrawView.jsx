import { useState, useEffect } from "react";
import { ApiClientError, paymentApi } from "../../api";
import "./wallet.css";

const RULES = [
  "1. This form is for withdrawing the amount from the main wallet only.",
  "2. The bonus wallet amount cannot be withdrawn by this form.",
  "3. Do not put Withdraw request without betting with deposit amount.",
  "4. If multiple users are using same withdraw account then all the linked accounts may be blocked.",
  "5. Maximum Withdraw time is 45 minutes then only complain on WhatsApp support.",
];

export default function WithdrawView({ onBack, onNotify, user, onBalanceRefresh }) {
  const activeUser =
    user ||
    localStorage.getItem("khatushyam_user") ||
    localStorage.getItem("khatushyam-demo-name") ||
    "User";

  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [withdrawals, setWithdrawals] = useState([]);
  const [amount, setAmount] = useState("");
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [showWithdrawPassword, setShowWithdrawPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Edit account modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAcc, setEditingAcc] = useState(null);
  const [editAccType, setEditAccType] = useState("Bank Account");
  const [editName, setEditName] = useState("");
  const [editAccNo, setEditAccNo] = useState("");
  const [editIfsc, setEditIfsc] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // New account form state
  const [newAccType, setNewAccType] = useState("Bank Account");
  const [newName, setNewName] = useState("");
  const [newAccNo, setNewAccNo] = useState("");
  const [newIfsc, setNewIfsc] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [addingAcc, setAddingAcc] = useState(false);

  useEffect(() => {
    fetchAccounts();
    fetchWithdrawals();
  }, [activeUser]);

  // Auto-refresh withdrawals every 7 seconds if there is a pending request
  useEffect(() => {
    const hasPending = withdrawals.some(
      (w) => String(w.status).toUpperCase() === "PENDING"
    );
    if (!hasPending) return;

    const timer = setInterval(() => {
      fetchWithdrawals();
    }, 7000);

    return () => clearInterval(timer);
  }, [withdrawals]);

  async function fetchAccounts() {
    if (!activeUser) return;
    try {
      const data = await paymentApi.myAccounts({ username: activeUser });
      if (Array.isArray(data) && data.length > 0) {
        setAccounts(data);
        if (!selectedAccountId) setSelectedAccountId(data[0]._id);
        return;
      }
    } catch {
      /* fall through to local */
    }

    const local = JSON.parse(
      localStorage.getItem(`khatushyam_accounts_${activeUser}`) || "[]"
    );
    if (local.length > 0) {
      setAccounts(local);
      if (!selectedAccountId) setSelectedAccountId(local[0]._id);
    } else {
      setAccounts([]);
      setSelectedAccountId("");
    }
  }

  async function fetchWithdrawals() {
    if (!activeUser) return;
    let serverList = [];
    try {
      const data = await paymentApi.myWithdrawals({ username: activeUser });
      if (Array.isArray(data)) serverList = data;
    } catch {
      /* merge local below */
    }

    const local = JSON.parse(
      localStorage.getItem(`khatushyam_withdrawals_${activeUser}`) || "[]"
    );
    const allGlobal = JSON.parse(
      localStorage.getItem("khatushyam_all_withdrawals") || "[]"
    );
    const globalForUser = allGlobal.filter(
      (w) =>
        (w.username && w.username.toLowerCase() === activeUser.toLowerCase()) ||
        (w.mobile && w.mobile === activeUser)
    );

    const map = new Map();
    serverList.forEach((w) => map.set(w._id || w.transactionNo, w));
    globalForUser.forEach((w) => {
      const key = w._id || w.transactionNo;
      map.set(key, { ...(map.get(key) || {}), ...w });
    });
    local.forEach((w) => {
      const key = w._id || w.transactionNo;
      if (!map.has(key)) map.set(key, w);
    });

    setWithdrawals(Array.from(map.values()));
  }

  function handleOpenEditAccount(acc) {
    if (!acc) return;
    setEditingAcc(acc);
    setEditAccType(acc.accountType || "Bank Account");
    setEditName(acc.name || "");
    setEditAccNo(acc.accountNumber || "");
    setEditIfsc(acc.ifscCode || "");
    setEditPassword(acc.withdrawPassword || "");
    setEditMobile(acc.mobile || "");
    setShowEditModal(true);
  }

  async function handleEditAccountSubmit(e) {
    e.preventDefault();
    if (!editingAcc) return;
    if (!editName.trim() || editName.trim().length < 2) {
      if (onNotify) onNotify("Please enter account holder name.");
      return;
    }
    if (!editAccNo.trim() || editAccNo.trim().length < 6) {
      if (onNotify) onNotify("Please enter a valid Account Number.");
      return;
    }
    if (!editIfsc.trim() || editIfsc.trim().length < 4) {
      if (onNotify) onNotify("Please enter a valid IFSC code.");
      return;
    }

    setSavingEdit(true);
    const updatedPayload = {
      accountType: editAccType,
      name: editName.trim().toUpperCase(),
      accountNumber: editAccNo.trim(),
      ifscCode: editIfsc.trim().toUpperCase(),
      withdrawPassword: editPassword,
      mobile: editMobile,
    };

    try {
      const data = await paymentApi.updateAccount(editingAcc._id, updatedPayload);
      setAccounts((prev) =>
        prev.map((a) => (a._id === editingAcc._id ? { ...a, ...(data || updatedPayload) } : a))
      );
      setShowEditModal(false);
      if (onNotify) onNotify("Bank account updated successfully!");
      setSavingEdit(false);
      return;
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (onNotify) onNotify(error.message || "Failed to update account.");
        setSavingEdit(false);
        return;
      }
    }

    const userKey = `khatushyam_accounts_${activeUser}`;
    const saved = JSON.parse(localStorage.getItem(userKey) || "[]");
    const updatedList = saved.map((a) =>
      a._id === editingAcc._id ? { ...a, ...updatedPayload } : a
    );
    localStorage.setItem(userKey, JSON.stringify(updatedList));
    setAccounts((prev) =>
      prev.map((a) => (a._id === editingAcc._id ? { ...a, ...updatedPayload } : a))
    );
    setShowEditModal(false);
    setSavingEdit(false);
    if (onNotify) onNotify("Bank account updated successfully!");
  }

  async function handleDeleteAccount(accId) {
    if (!accId) return;
    const targetAcc = accounts.find((a) => a._id === accId);
    const targetName = targetAcc ? targetAcc.name : "this";
    if (!window.confirm(`Are you sure you want to delete bank account of '${targetName}'?`)) {
      return;
    }

    try {
      await paymentApi.deleteAccount(accId);
    } catch {
      /* continue local delete */
    }

    const remaining = accounts.filter((a) => a._id !== accId);
    setAccounts(remaining);
    if (selectedAccountId === accId) {
      setSelectedAccountId(remaining.length > 0 ? remaining[0]._id : "");
    }

    const userKey = `khatushyam_accounts_${activeUser}`;
    const saved = JSON.parse(localStorage.getItem(userKey) || "[]");
    localStorage.setItem(userKey, JSON.stringify(saved.filter((a) => a._id !== accId)));

    if (onNotify) onNotify("Bank account deleted successfully.");
  }

  function handleCopy(text, label) {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    if (onNotify) onNotify(`Copied ${label}: ${text}`);
  }

  async function handleAddAccountSubmit(e) {
    e.preventDefault();
    if (!newAccType || newAccType.includes("Select")) {
      if (onNotify) onNotify("Please select an Account Type.");
      return;
    }
    if (!newName.trim() || newName.trim().length < 2) {
      if (onNotify) onNotify("Please enter account holder name.");
      return;
    }
    if (!newAccNo.trim() || newAccNo.trim().length < 6) {
      if (onNotify) onNotify("Please enter a valid Account Number.");
      return;
    }
    if (!newIfsc.trim() || newIfsc.trim().length < 4) {
      if (onNotify) onNotify("Please enter a valid IFSC code.");
      return;
    }

    setAddingAcc(true);
    const accountPayload = {
      username: activeUser,
      accountType: newAccType,
      name: newName.trim(),
      accountNumber: newAccNo.trim(),
      ifscCode: newIfsc.trim().toUpperCase(),
      withdrawPassword: newPassword,
      mobile: newMobile || "",
    };

    try {
      const data = await paymentApi.saveAccount(accountPayload);
      if (onNotify) onNotify("Bank account added successfully!");
      setAccounts((prev) => [data, ...prev]);
      setSelectedAccountId(data._id);
      setShowAddModal(false);
      resetForm();
      return;
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (onNotify) onNotify(error.message || "Failed to save account.");
        setAddingAcc(false);
        return;
      }
    }

    const localNew = {
      _id: "acc_" + Date.now(),
      ...accountPayload,
    };
    const saved = JSON.parse(
      localStorage.getItem(`khatushyam_accounts_${activeUser}`) || "[]"
    );
    const updated = [localNew, ...saved];
    localStorage.setItem(`khatushyam_accounts_${activeUser}`, JSON.stringify(updated));
    setAccounts(updated);
    setSelectedAccountId(localNew._id);
    setShowAddModal(false);
    resetForm();
    if (onNotify) onNotify("Bank account added successfully!");
    setAddingAcc(false);
  }

  function resetForm() {
    setNewName("");
    setNewAccNo("");
    setNewIfsc("");
    setNewPassword("");
    setNewMobile("");
    setAddingAcc(false);
  }

  async function handleSubmitWithdrawal(e) {
    e.preventDefault();
    const val = Number(amount);
    if (!val || val < 300) {
      if (onNotify) onNotify("Minimum withdrawal amount is ₹300.");
      return;
    }

    const selectedAcc = accounts.find((a) => a._id === selectedAccountId);
    if (!selectedAcc) {
      if (onNotify) onNotify("Please select or add a bank account first.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await paymentApi.submitWithdraw({
        username: activeUser,
        amount: val,
        withdrawPassword,
        accountDetails: {
          name: selectedAcc.name,
          accountNumber: selectedAcc.accountNumber,
          ifscCode: selectedAcc.ifscCode,
          mobile: selectedAcc.mobile,
        },
      });
      if (onNotify) {
        onNotify(
          "Withdrawal request submitted! Status: PENDING (Admin approval required)."
        );
      }
      if (data) {
        try {
          const allSaved = JSON.parse(
            localStorage.getItem("khatushyam_all_withdrawals") || "[]"
          );
          localStorage.setItem(
            "khatushyam_all_withdrawals",
            JSON.stringify([data, ...allSaved])
          );
        } catch {
          /* ignore */
        }
      }
      setAmount("");
      setWithdrawPassword("");
      fetchWithdrawals();
      if (onBalanceRefresh) onBalanceRefresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (onNotify) onNotify(error.message || "Failed to submit withdrawal.");
        setSubmitting(false);
        return;
      }
      // Offline fallback
      const accLast4 = selectedAcc.accountNumber
        ? selectedAcc.accountNumber.slice(-4)
        : "8593";
      const dummyWth = {
        _id: "wth_" + Date.now(),
        transactionNo: "7" + Math.floor(10000000000 + Math.random() * 90000000000),
        amount: val,
        status: "PENDING",
        account: `${(selectedAcc.name || "User").split(" ")[0]}-${accLast4}`,
        accountDetails: selectedAcc,
        username: activeUser,
        date:
          new Date().toLocaleDateString("en-GB") +
          " " +
          new Date().toLocaleTimeString(),
      };
      const userKey = `khatushyam_withdrawals_${activeUser}`;
      const saved = JSON.parse(localStorage.getItem(userKey) || "[]");
      const updated = [dummyWth, ...saved];
      localStorage.setItem(userKey, JSON.stringify(updated));
      try {
        const allSaved = JSON.parse(
          localStorage.getItem("khatushyam_all_withdrawals") || "[]"
        );
        localStorage.setItem(
          "khatushyam_all_withdrawals",
          JSON.stringify([dummyWth, ...allSaved])
        );
      } catch {}
      setWithdrawals(updated);
      setAmount("");
      setWithdrawPassword("");
      if (onNotify)
        onNotify(
          "Withdrawal request submitted! Status: PENDING (Admin approval required)."
        );
    } finally {
      setSubmitting(false);
    }
  }

  const selectedAcc = accounts.find((a) => a._id === selectedAccountId) || accounts[0];
  const pendingWithdrawals = withdrawals.filter(
    (w) => String(w.status).toUpperCase() === "PENDING"
  );

  return (
    <div className="deposit-page-wrapper">
      {/* Top action bar matching user screenshot */}
      <div className="withdraw-top-actions">
        <button type="button" className="withdraw-btn-back" onClick={onBack}>
          &lt; BACK
        </button>
        <button
          type="button"
          className="withdraw-btn-add-acc"
          onClick={() => setShowAddModal(true)}
        >
          <span>➕</span> + ADD ACCOUNT
        </button>
      </div>

      <div className="deposit-grid">
        {/* LEFT COLUMN: GUIDELINES & WITHDRAW FORM */}
        <div className="deposit-left-col">
          {/* 5 Rules in Red */}
          <div className="withdraw-rule-box">
            <ul className="withdraw-rule-list">
              {RULES.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>

          {/* Reset password button */}
          <a
            href="https://wa.me/916205840090?text=Hello%20Support,%20I%20need%20help%20with%20resetting%20my%20withdrawal%20password."
            target="_blank"
            rel="noopener noreferrer"
            className="withdraw-reset-btn"
          >
            FOR RESET WITHDRAW PASSWORD
          </a>

          {/* Saved Bank Account Card */}
          {accounts.length > 0 && selectedAcc ? (
            <div className="saved-account-card selected">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                }}
              >
                <div className="saved-account-name" style={{ margin: 0 }}>
                  {selectedAcc.name}
                </div>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    type="button"
                    className="account-action-btn edit"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditAccount(selectedAcc);
                    }}
                    title="Edit account details"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    type="button"
                    className="account-action-btn delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteAccount(selectedAcc._id);
                    }}
                    title="Delete bank account"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
              <div className="saved-account-row">
                <span>Account No : {selectedAcc.accountNumber}</span>
                <button
                  type="button"
                  className="saved-account-copy"
                  onClick={() =>
                    handleCopy(selectedAcc.accountNumber, "Account Number")
                  }
                  title="Copy Account Number"
                >
                  📋
                </button>
              </div>
              <div className="saved-account-row">
                <span>IFSC Code : {selectedAcc.ifscCode}</span>
                <button
                  type="button"
                  className="saved-account-copy"
                  onClick={() => handleCopy(selectedAcc.ifscCode, "IFSC Code")}
                  title="Copy IFSC Code"
                >
                  📋
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                background: "#fef2f2",
                border: "1px dashed #fca5a5",
                borderRadius: "8px",
                padding: "16px",
                textAlign: "center",
                marginBottom: "14px",
              }}
            >
              <div style={{ color: "#991b1b", fontWeight: "700", fontSize: "13px" }}>
                No bank account added yet.
              </div>
              <div style={{ color: "#7f1d1d", fontSize: "11px", marginTop: "4px" }}>
                Click "+ ADD ACCOUNT" above to link your bank account for withdrawal payouts.
              </div>
            </div>
          )}

          {/* If multiple accounts, list pills to select */}
          {accounts.length > 1 && (
            <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
              {accounts.map((acc) => (
                <button
                  key={acc._id}
                  type="button"
                  onClick={() => setSelectedAccountId(acc._id)}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "4px",
                    fontSize: "11px",
                    fontWeight: "700",
                    border: "1px solid",
                    borderColor: acc._id === selectedAccountId ? "#8e1736" : "#cbd5e1",
                    background: acc._id === selectedAccountId ? "#8e1736" : "#fff",
                    color: acc._id === selectedAccountId ? "#fff" : "#475569",
                    cursor: "pointer",
                  }}
                >
                  {acc.name} ({acc.accountNumber?.slice(-4)})
                </button>
              ))}
            </div>
          )}

          {/* PENDING WITHDRAWAL ALERT BOX (SHOWS ACTIVE PENDING REQUEST) */}
          {pendingWithdrawals.length > 0 && (
            <div className="pending-withdraw-alert-box">
              <div className="pending-alert-top">
                <span className="pending-badge-pulsing">⏳ PENDING APPROVAL ({pendingWithdrawals.length})</span>
                <span className="pending-badge-amount">
                  ₹{Number(pendingWithdrawals[0].amount).toFixed(2)}
                </span>
              </div>
              <p className="pending-alert-text">
                Your withdrawal request of <strong>₹{pendingWithdrawals[0].amount}</strong> (Txn #{pendingWithdrawals[0].transactionNo}) is currently pending admin review.
                Funds will be deposited to A/C: <strong>{pendingWithdrawals[0].account || selectedAcc?.accountNumber?.slice(-4)}</strong> upon verification.
              </p>
              <div className="pending-alert-footer">
                <span>Requested: {pendingWithdrawals[0].date}</span>
                <button
                  type="button"
                  onClick={fetchWithdrawals}
                  className="pending-refresh-btn"
                >
                  🔄 Refresh Status
                </button>
              </div>
            </div>
          )}

          {/* Withdrawal Submit Form */}
          <form
            onSubmit={handleSubmitWithdrawal}
            style={{
              background: "#ffffff",
              padding: "16px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ marginBottom: "12px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: "700",
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                Amount (₹) *
              </label>
              <input
                type="number"
                min="300"
                max="500000"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                style={{
                  width: "100%",
                  height: "42px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  padding: "0 12px",
                  fontSize: "14px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#334155",
                    margin: 0,
                  }}
                >
                  Withdraw Password (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => setShowWithdrawPassword((prev) => !prev)}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#8e1736",
                    fontSize: "11px",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: 0,
                  }}
                >
                  {showWithdrawPassword ? "🙈 Hide" : "👁️ Show"}
                </button>
              </div>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <input
                  type={showWithdrawPassword ? "text" : "password"}
                  placeholder="Enter Withdraw password"
                  value={withdrawPassword}
                  onChange={(e) => setWithdrawPassword(e.target.value)}
                  style={{
                    width: "100%",
                    height: "42px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "0 40px 0 12px",
                    fontSize: "14px",
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowWithdrawPassword((prev) => !prev)}
                  title={showWithdrawPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: "8px",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "16px",
                    color: "#64748b",
                    padding: "4px 6px",
                  }}
                >
                  {showWithdrawPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                width: "100%",
                height: "44px",
                background: "#8e1736",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontSize: "14px",
                fontWeight: "800",
                cursor: "pointer",
                letterSpacing: "0.05em",
              }}
            >
              {submitting ? "SUBMITTING..." : "SUBMIT WITHDRAW REQUEST"}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: WITHDRAWAL TRANSACTION HISTORY TABLE */}
        <div className="deposit-right-col">
          <div className="deposit-history-card">
            <div
              style={{
                padding: "12px 16px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: "800",
                  color: "#8e1736",
                  letterSpacing: "0.04em",
                }}
              >
                WITHDRAWAL HISTORY
              </span>
              <button
                type="button"
                onClick={fetchWithdrawals}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "4px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: "700",
                  color: "#334155",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
                title="Refresh withdrawal records"
              >
                🔄 Refresh
              </button>
            </div>
            <div className="history-table-wrapper">
              <table className="deposit-txn-table">
                <thead>
                  <tr>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                    <th>ACCOUNT</th>
                    <th>DATE</th>
                  </tr>
                </thead>
                <tbody>
                  {withdrawals.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                        No withdrawal transactions found.
                      </td>
                    </tr>
                  ) : (
                    withdrawals.map((w) => (
                      <tr key={w._id || w.transactionNo}>
                        <td className="tx-amount" style={{ color: "#0f172a", fontWeight: "800" }}>
                          {Number(w.amount).toFixed(2)}
                        </td>
                        <td className="tx-status">
                          <span className={`status-pill ${String(w.status).toLowerCase()}`}>
                            {w.status}
                          </span>
                        </td>
                        <td style={{ fontWeight: "700", color: "#334155" }}>
                          {w.account || `${w.accountDetails?.name || "Bank"}-${w.accountDetails?.accountNumber?.slice(-4) || "8593"}`}
                        </td>
                        <td className="tx-date">{w.date}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================
          + ADD ACCOUNT MODAL (EXACT POPUP FROM USER SCREENSHOT)
          =================================================================== */}
      {showAddModal && (
        <div className="withdraw-modal-overlay">
          <div className="withdraw-modal-dialog">
            <div className="withdraw-modal-header">
              <h3>+ ADD BANK ACCOUNT</h3>
              <button
                type="button"
                className="withdraw-modal-close"
                onClick={() => setShowAddModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddAccountSubmit} className="withdraw-modal-body">
              {/* ACCOUNT TYPE */}
              <div className="withdraw-field-group">
                <label>ACCOUNT TYPE</label>
                <select
                  value={newAccType}
                  onChange={(e) => setNewAccType(e.target.value)}
                  required
                >
                  <option value="">---Select Account Type---</option>
                  <option value="Bank Account">Bank Account</option>
                </select>
              </div>

              {/* NAME */}
              <div className="withdraw-field-group">
                <label>NAME</label>
                <input
                  type="text"
                  placeholder="Enter Name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>

              {/* A/C NUMBER */}
              <div className="withdraw-field-group">
                <label>A/C NUMBER</label>
                <input
                  type="text"
                  placeholder="Enter A/C Number"
                  value={newAccNo}
                  onChange={(e) => setNewAccNo(e.target.value)}
                  required
                />
              </div>

              {/* IFSC CODE */}
              <div className="withdraw-field-group">
                <label>IFSC CODE</label>
                <input
                  type="text"
                  placeholder="Enter IFSC CODE"
                  value={newIfsc}
                  onChange={(e) => setNewIfsc(e.target.value)}
                  required
                />
              </div>

              {/* WITHDRAW PASSWORD */}
              <div className="withdraw-field-group">
                <label>WITHDRAW PASSWORD</label>
                <input
                  type="password"
                  placeholder="Enter Withdraw password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              {/* MOBILE NO */}
              <div className="withdraw-field-group">
                <label>MOBILE NO</label>
                <input
                  type="tel"
                  placeholder="Enter Mobile No"
                  value={newMobile}
                  onChange={(e) => setNewMobile(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={addingAcc}
                className="withdraw-submit-btn"
              >
                {addingAcc ? "SAVING ACCOUNT..." : "ADD ACCOUNT"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          ✏️ EDIT ACCOUNT MODAL
          =================================================================== */}
      {showEditModal && editingAcc && (
        <div className="withdraw-modal-overlay">
          <div className="withdraw-modal-dialog">
            <div className="withdraw-modal-header">
              <h3>✏️ EDIT BANK ACCOUNT</h3>
              <button
                type="button"
                className="withdraw-modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditAccountSubmit} className="withdraw-modal-body">
              {/* ACCOUNT TYPE */}
              <div className="withdraw-field-group">
                <label>ACCOUNT TYPE</label>
                <select
                  value={editAccType}
                  onChange={(e) => setEditAccType(e.target.value)}
                  required
                >
                  <option value="Bank Account">Bank Account</option>
                </select>
              </div>

              {/* NAME */}
              <div className="withdraw-field-group">
                <label>NAME</label>
                <input
                  type="text"
                  placeholder="Enter Name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              {/* A/C NUMBER */}
              <div className="withdraw-field-group">
                <label>A/C NUMBER</label>
                <input
                  type="text"
                  placeholder="Enter A/C Number"
                  value={editAccNo}
                  onChange={(e) => setEditAccNo(e.target.value)}
                  required
                />
              </div>

              {/* IFSC CODE */}
              <div className="withdraw-field-group">
                <label>IFSC CODE</label>
                <input
                  type="text"
                  placeholder="Enter IFSC CODE"
                  value={editIfsc}
                  onChange={(e) => setEditIfsc(e.target.value)}
                  required
                />
              </div>

              {/* WITHDRAW PASSWORD */}
              <div className="withdraw-field-group">
                <label>WITHDRAW PASSWORD (OPTIONAL)</label>
                <input
                  type="password"
                  placeholder="Leave empty or enter new password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  style={{
                    flex: 1,
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    height: "42px",
                    fontWeight: "700",
                    fontSize: "13px",
                    color: "#475569",
                    cursor: "pointer",
                  }}
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="withdraw-submit-btn"
                  style={{ flex: 2, marginTop: 0 }}
                >
                  {savingEdit ? "SAVING..." : "UPDATE ACCOUNT"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
