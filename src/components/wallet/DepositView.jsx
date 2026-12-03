import { useState, useEffect } from "react";
import { ApiClientError, paymentApi } from "../../api";
import "./wallet.css";

export default function DepositView({ onBack, onNotify, user, onBalanceRefresh }) {
  const [step, setStep] = useState("amount"); // "amount" | "details"
  const [amount, setAmount] = useState("");
  const [activeMethod, setActiveMethod] = useState("upi"); // "upi" | "account" | "paytm" | "whatsapp"
  const [utr, setUtr] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState("");
  const [agreed, setAgreed] = useState(true);
  const [copyFeedback, setCopyFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Config fetched from Admin panel / Backend
  const [config, setConfig] = useState({
    upi: {
      upiId: "reddybook@upi",
      accountName: "ReddyBook Official",
      qrImageUrl: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=reddybook@upi%26pn=ReddyBook%26cu=INR",
    },
    bank: {
      bankName: "UTTAR PRADESH GRAMIN BANK",
      accountNumber: "81740100001816",
      ifscCode: "BARB0BUPGBX",
      accountName: "satendra singh chauhan",
    },
    paytm: {
      number: "6205840090",
      upiId: "6205840090@paytm",
      accountName: "satendra singh chauhan",
    },
    limits: {
      minAmount: 300,
      maxAmount: 100000,
    },
    whatsappNumber: "6205840090",
    rules: [
      "1. Deposit money only in the below available accounts to get the fastest credits and avoid possible delays.",
      "2. Deposits made 45 minutes after the account removal from the site are valid & will be added to their wallets.",
      "3. Site is not responsible for money deposited to Old, Inactive or Closed accounts.",
      "4. After deposit, add your UTR and amount to receive balance.",
      "5. NEFT receiving time varies from 40 minutes to 2 hours.",
      "6. In case of account modification: payment valid for 1 hour after changing account details in deposit page."
    ]
  });

  // Transaction history
  const [transactions, setTransactions] = useState([]);

  const activeUser = user || localStorage.getItem("khatushyam-demo-name") || "";

  useEffect(() => {
    fetchConfig();
    fetchTransactions();
  }, [user]);

  async function fetchConfig() {
    try {
      const data = await paymentApi.getConfig();
      if (data) setConfig((prev) => ({ ...prev, ...data }));
    } catch {
      // Use default fallback config
    }
  }

  async function fetchTransactions() {
    const currentUsername = activeUser;
    if (!currentUsername) {
      setTransactions([]);
      return;
    }
    try {
      const data = await paymentApi.myDeposits({ username: currentUsername });
      setTransactions(Array.isArray(data) ? data : []);
    } catch {
      const userKey = `khatushyam_deposits_${currentUsername}`;
      const saved = JSON.parse(localStorage.getItem(userKey) || "[]");
      setTransactions(saved);
    }
  }

  function handleCopy(text, label) {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopyFeedback(`Copied ${label}: ${text}`);
    if (onNotify) onNotify(`Copied ${label}!`);
    setTimeout(() => setCopyFeedback(""), 2000);
  }

  function handleAmountSubmit(e) {
    e.preventDefault();
    const val = Number(amount);
    const min = config.limits?.minAmount || 300;
    const max = config.limits?.maxAmount || 100000;

    if (!val || val < min) {
      if (onNotify) onNotify(`Minimum deposit amount is ₹${min}`);
      return;
    }
    if (val > max) {
      if (onNotify) onNotify(`Maximum deposit amount is ₹${max}`);
      return;
    }
    setStep("details");
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (file) {
      setProofFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 1000;
          const MAX_HEIGHT = 1000;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          // Lightweight compressed JPEG data URL
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.75);
          setProofPreview(compressedDataUrl);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  async function handleFinalSubmit(e) {
    e.preventDefault();
    if (!utr || utr.trim().length < 6) {
      if (onNotify) onNotify("Please enter a valid 6 to 12 digit UTR / Ref Number.");
      return;
    }
    if (!agreed) {
      if (onNotify) onNotify("Please agree with terms of payment.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await paymentApi.submitDeposit({
        amount: Number(amount),
        utr: utr.trim(),
        proof: proofPreview || "",
        method: activeMethod,
        username: activeUser || "User",
      });
      if (onNotify) {
        onNotify(
          "Deposit submitted! Status: PENDING (Balance will be credited upon Admin approval)."
        );
      }
      if (data) {
        try {
          const allSaved = JSON.parse(localStorage.getItem("khatushyam_all_deposits") || "[]");
          const filtered = allSaved.filter(
            (d) => (d._id || d.transactionNo) !== (data._id || data.transactionNo)
          );
          localStorage.setItem("khatushyam_all_deposits", JSON.stringify([data, ...filtered]));
        } catch {
          /* ignore */
        }
        setTransactions((prev) => [data, ...prev.filter((d) => d._id !== data._id)]);
      }
      setUtr("");
      setProofFile(null);
      setProofPreview("");
      setStep("amount");
      fetchTransactions();
      if (onBalanceRefresh) onBalanceRefresh();
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 413) {
        if (onNotify) onNotify("Proof image is too large. Please select a lighter image.");
        return;
      }
      if (error instanceof ApiClientError) {
        if (onNotify) onNotify(error.message || "Failed to submit deposit.");
        return;
      }
      // Offline fallback for active user
      const dummyTxn = {
        _id: "dep_" + Date.now(),
        transactionNo: "6" + Math.floor(10000000000 + Math.random() * 90000000000),
        amount: Number(amount),
        utr: utr.trim(),
        proof: proofPreview || "",
        method: activeMethod,
        status: "PENDING",
        date: new Date().toLocaleDateString("en-GB") + " " + new Date().toLocaleTimeString(),
        username: activeUser || "User",
      };
      const userKey = `khatushyam_deposits_${activeUser || "user"}`;
      const saved = JSON.parse(localStorage.getItem(userKey) || "[]");
      const updated = [dummyTxn, ...saved];
      localStorage.setItem(userKey, JSON.stringify(updated));
      try {
        const allSaved = JSON.parse(localStorage.getItem("khatushyam_all_deposits") || "[]");
        localStorage.setItem("khatushyam_all_deposits", JSON.stringify([dummyTxn, ...allSaved]));
      } catch {
        /* ignore */
      }
      setTransactions(updated);
      if (onNotify) {
        onNotify("Deposit submitted! Status: PENDING (Verification required by Admin).");
      }
      setUtr("");
      setProofFile(null);
      setProofPreview("");
      setStep("amount");
    } finally {
      setSubmitting(false);
    }
  }

  function handleWhatsAppDeposit() {
    const cleanNumber = (config.whatsappNumber || "6205840090").replace(/\D/g, "");
    const waNum = cleanNumber.length === 10 ? "91" + cleanNumber : cleanNumber;
    const text = encodeURIComponent(
      `Hello ReddyBook Support, I want to deposit ₹${amount || "1000"} in my account (${user || "user"}). Please share active deposit details.`
    );
    window.open(`https://wa.me/${waNum}?text=${text}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="deposit-page-wrapper">
      {/* Top Header Bar */}
      <div className="deposit-top-header">
        <button
          type="button"
          className="deposit-back-btn"
          onClick={() => {
            if (step === "details") {
              setStep("amount");
            } else {
              onBack();
            }
          }}
        >
          &lt; BACK
        </button>
        <span className="deposit-top-title">Deposit</span>
      </div>

      <div className="deposit-two-column-layout">
        {/* =================================================================
            LEFT COLUMN: AMOUNT INPUT OR PAYMENT DETAILS
            ================================================================= */}
        <div className="deposit-left-column">
          {/* STEP 1: AMOUNT INPUT & GUIDELINES */}
          {step === "amount" && (
            <>
              <div className="deposit-card amount-box">
                <h3 className="deposit-card-label">Amount</h3>
                <form onSubmit={handleAmountSubmit} className="amount-input-row">
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                    placeholder="Enter amount"
                    inputMode="decimal"
                    autoFocus
                    required
                  />
                  <button type="submit" className="deposit-red-btn">
                    SUBMIT
                  </button>
                </form>
              </div>

              {/* Guidelines Box */}
              <div className="deposit-card rules-box">
                <ol className="deposit-rules-list">
                  {config.rules?.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ol>
              </div>
            </>
          )}

          {/* STEP 2: PAYMENT METHOD TABS, QR/BANK DETAILS & SUBMISSION FORM */}
          {step === "details" && (
            <div className="deposit-card details-box">
              {/* Payment Method Selector Pills Row */}
              <div className="payment-methods-pills">
                <button
                  type="button"
                  className={`method-pill ${activeMethod === "whatsapp" ? "active" : ""}`}
                  onClick={() => {
                    setActiveMethod("whatsapp");
                    handleWhatsAppDeposit();
                  }}
                >
                  <span className="pill-icon wa-icon">💬</span>
                  <span className="pill-text">WHATSAPP DEPOSIT</span>
                </button>

                <button
                  type="button"
                  className={`method-pill ${activeMethod === "upi" ? "active" : ""}`}
                  onClick={() => setActiveMethod("upi")}
                >
                  <span className="pill-icon">📱</span>
                  <span className="pill-text">UPI / QR</span>
                </button>

                <button
                  type="button"
                  className={`method-pill ${activeMethod === "account" ? "active" : ""}`}
                  onClick={() => setActiveMethod("account")}
                >
                  <span className="pill-icon">🏛️</span>
                  <span className="pill-text">ACCOUNT</span>
                </button>

                <button
                  type="button"
                  className={`method-pill ${activeMethod === "paytm" ? "active" : ""}`}
                  onClick={() => setActiveMethod("paytm")}
                >
                  <span className="pill-icon">💳</span>
                  <span className="pill-text">PAYTM</span>
                </button>
              </div>

              <div className="method-details-heading">
                <h4>
                  {activeMethod === "upi" && "UPI QR CODE SCAN & PAY"}
                  {activeMethod === "account" && "BANK ACCOUNT"}
                  {activeMethod === "paytm" && "PAYTM WALLET / UPI"}
                  {activeMethod === "whatsapp" && "WHATSAPP DIRECT DEPOSIT"}
                </h4>
              </div>

              <div className="payment-body-grid">
                {/* SUB-COLUMN A: ACCOUNT / QR DETAILS */}
                <div className="account-details-sidebar">
                  {/* UPI / QR VIEW */}
                  {activeMethod === "upi" && (
                    <div className="qr-container">
                      <div className="qr-image-wrapper">
                        <img
                          src={config.upi?.qrImageUrl || "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=reddybook@upi%26pn=ReddyBook%26cu=INR"}
                          alt="UPI QR Code"
                          className="deposit-qr-img"
                        />
                      </div>
                      <div className="qr-details-list">
                        <div className="detail-item">
                          <span>UPI ID:</span>
                          <strong>{config.upi?.upiId || "reddybook@upi"}</strong>
                          <button
                            type="button"
                            className="copy-btn"
                            onClick={() => handleCopy(config.upi?.upiId, "UPI ID")}
                            title="Copy UPI ID"
                          >
                            📋
                          </button>
                        </div>

                        <div className="detail-item">
                          <span>Account Name:</span>
                          <strong>{config.upi?.accountName || "ReddyBook"}</strong>
                          <button
                            type="button"
                            className="copy-btn"
                            onClick={() => handleCopy(config.upi?.accountName, "Name")}
                            title="Copy Name"
                          >
                            📋
                          </button>
                        </div>

                        <div className="detail-item">
                          <span>Min Amount:</span>
                          <strong>₹{config.limits?.minAmount || 300}</strong>
                        </div>

                        <div className="detail-item">
                          <span>Max Amount:</span>
                          <strong>₹{config.limits?.maxAmount?.toLocaleString() || "100,000"}</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* BANK ACCOUNT VIEW */}
                  {activeMethod === "account" && (
                    <div className="bank-details-list">
                      <div className="detail-item">
                        <span>Bank Name :</span>
                        <strong>{config.bank?.bankName || "UTTAR PRADESH GRAMIN BANK"}</strong>
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => handleCopy(config.bank?.bankName, "Bank Name")}
                        >
                          📋
                        </button>
                      </div>

                      <div className="detail-item">
                        <span>A/C No :</span>
                        <strong>{config.bank?.accountNumber || "81740100001816"}</strong>
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => handleCopy(config.bank?.accountNumber, "Account Number")}
                        >
                          📋
                        </button>
                      </div>

                      <div className="detail-item">
                        <span>IFSC Code :</span>
                        <strong>{config.bank?.ifscCode || "BARB0BUPGBX"}</strong>
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => handleCopy(config.bank?.ifscCode, "IFSC Code")}
                        >
                          📋
                        </button>
                      </div>

                      <div className="detail-item">
                        <span>Account Name :</span>
                        <strong>{config.bank?.accountName || "satendra singh chauhan"}</strong>
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => handleCopy(config.bank?.accountName, "Account Name")}
                        >
                          📋
                        </button>
                      </div>

                      <div className="detail-item">
                        <span>Min Amount :</span>
                        <strong>{config.limits?.minAmount || 300}</strong>
                      </div>

                      <div className="detail-item">
                        <span>Max Amount :</span>
                        <strong>{config.limits?.maxAmount || 100000}</strong>
                      </div>
                    </div>
                  )}

                  {/* PAYTM VIEW */}
                  {activeMethod === "paytm" && (
                    <div className="bank-details-list">
                      <div className="detail-item">
                        <span>Paytm Number :</span>
                        <strong>{config.paytm?.number || "6205840090"}</strong>
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => handleCopy(config.paytm?.number, "Paytm Number")}
                        >
                          📋
                        </button>
                      </div>

                      <div className="detail-item">
                        <span>Paytm UPI ID :</span>
                        <strong>{config.paytm?.upiId || "6205840090@paytm"}</strong>
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => handleCopy(config.paytm?.upiId, "Paytm UPI")}
                        >
                          📋
                        </button>
                      </div>

                      <div className="detail-item">
                        <span>Account Name :</span>
                        <strong>{config.paytm?.accountName || "satendra singh chauhan"}</strong>
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => handleCopy(config.paytm?.accountName, "Account Name")}
                        >
                          📋
                        </button>
                      </div>

                      <div className="detail-item">
                        <span>Min Amount :</span>
                        <strong>₹{config.limits?.minAmount || 300}</strong>
                      </div>

                      <div className="detail-item">
                        <span>Max Amount :</span>
                        <strong>₹{config.limits?.maxAmount || 100000}</strong>
                      </div>
                    </div>
                  )}

                  {/* WHATSAPP METHOD VIEW */}
                  {activeMethod === "whatsapp" && (
                    <div className="whatsapp-help-box">
                      <p>
                        Transfer directly to our official WhatsApp Deposit Operator. Your deposit will be credited in 2 minutes.
                      </p>
                      <button
                        type="button"
                        className="btn-open-wa"
                        onClick={handleWhatsAppDeposit}
                      >
                        📲 Open WhatsApp Operator ({config.whatsappNumber || "6205840090"})
                      </button>
                    </div>
                  )}

                  {copyFeedback && <div className="copy-toast">{copyFeedback}</div>}

                  {/* Help link banner */}
                  <div className="help-link-banner">
                    <strong>HOW TO TRANSFER UPI TO BANK</strong>
                    <span>CLICK HERE WWW.UPITOBANK.XYZ</span>
                  </div>
                </div>

                {/* SUB-COLUMN B: SUBMISSION FORM */}
                <form className="deposit-submit-form" onSubmit={handleFinalSubmit}>
                  <label className="form-field">
                    <span>Unique Transaction Reference *</span>
                    <input
                      type="text"
                      value={utr}
                      onChange={(e) => setUtr(e.target.value.replace(/[^\w]/g, ""))}
                      placeholder="6 to 12 Digit UTR Number"
                      maxLength="18"
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Upload Your Payment Proof [Required]</span>
                    <div className="file-upload-row">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        id="proof-upload-input"
                        style={{ display: "none" }}
                      />
                      <label htmlFor="proof-upload-input" className="choose-file-btn">
                        Choose file
                      </label>
                      <span className="file-name-label">
                        {proofFile ? proofFile.name : "No file chosen"}
                      </span>
                    </div>
                    {proofPreview && (
                      <div className="proof-thumb-preview">
                        <img src={proofPreview} alt="Proof Preview" />
                      </div>
                    )}
                  </label>

                  <label className="form-field">
                    <span>Amount *</span>
                    <input
                      type="text"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                      required
                    />
                  </label>

                  <label className="terms-checkbox-row">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      required
                    />
                    <span>
                      I have read and agree with the terms of payment and withdrawal policy.
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="deposit-green-btn"
                    disabled={submitting}
                  >
                    {submitting ? "SUBMITTING..." : "SUBMIT DEPOSIT"}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* =================================================================
            RIGHT COLUMN: TRANSACTION HISTORY TABLE (IDENTICAL TO SCREENSHOT)
            ================================================================= */}
        <div className="deposit-right-column">
          <div className="txn-table-container">
            <table className="deposit-txn-table">
              <thead>
                <tr>
                  <th>TRANSACTION NO</th>
                  <th>AMOUNT</th>
                  <th>STATUS</th>
                  <th>DATE</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: "center", padding: "36px 16px", color: "#64748b" }}>
                      <div style={{ fontSize: "22px", marginBottom: "6px" }}>🧾</div>
                      <strong style={{ display: "block", color: "#334155", fontSize: "13px" }}>No deposits found</strong>
                      <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                        Only your deposit transactions and status will appear here.
                      </span>
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id || tx.transactionNo}>
                      <td className="tx-num">{tx.transactionNo}</td>
                      <td className="tx-amount">
                        {Number(tx.amount).toFixed(2)}
                      </td>
                      <td className="tx-status">
                        <span className={`status-pill ${String(tx.status).toLowerCase()}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="tx-date">{tx.date}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
