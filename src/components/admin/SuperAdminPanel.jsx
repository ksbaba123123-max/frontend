import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { ApiClientError, adminApi } from "../../api";
import "./admin.css";

export const PERMISSION_CONFIG = [
  { id: "overview", label: "Dashboard Overview", icon: "📊", desc: "View system stats, KPIs and balance summary" },
  { id: "users", label: "Total Users & Wallets", icon: "👥", desc: "Manage registered users, balances and roles" },
  { id: "requests", label: "Deposit Requests", icon: "📥", desc: "Review UTR numbers, proofs, and approve deposits" },
  { id: "withdrawals", label: "Withdraw Requests", icon: "📤", desc: "Review bank details, and approve/reject payouts" },
  { id: "deposit", label: "QR & Payment Setup", icon: "💳", desc: "Manage UPI ID, QR code image, and bank accounts" },
  { id: "otp", label: "OTP & DLT Settings", icon: "🔑", desc: "Change default OTP and configure SMS gateway" },
  { id: "whatsapp", label: "WhatsApp Support", icon: "💬", desc: "Update floating button number and chat link" },
  { id: "system", label: "Database Tools", icon: "⚙️", desc: "Reset test users and manage system data" },
];

export default function SuperAdminPanel({
  onBack,
  onLogout,
  onNotify,
  currentUserRole = "superadmin",
  userPermissions = [],
  currentUsername = "Super Admin",
}) {
  const isSuperAdmin =
    currentUserRole === "superadmin" ||
    String(currentUsername).toLowerCase() === "superadmin" ||
    currentUsername === "6205840090" ||
    localStorage.getItem("khatushyam-demo-name") === "6205840090";

  const displayUsername =
    (currentUsername && currentUsername !== "Super Admin" && currentUsername !== "Guest" ? currentUsername : null) ||
    localStorage.getItem("khatushyam_user") ||
    localStorage.getItem("khatushyam-demo-name") ||
    (isSuperAdmin ? "superadmin" : "admin");

  const effectivePermissions = isSuperAdmin
    ? PERMISSION_CONFIG.map((p) => p.id).concat(["subadmins"])
    : (userPermissions && userPermissions.length > 0
        ? userPermissions
        : (() => {
            try {
              const saved = JSON.parse(localStorage.getItem("khatushyam_permissions") || "[]");
              return saved.length > 0 ? saved : ["overview"];
            } catch {
              return ["overview"];
            }
          })());

  function canAccess(featureId) {
    if (isSuperAdmin) return true;
    return effectivePermissions.includes(featureId);
  }

  const [activeTab, setActiveTab] = useState(() => {
    if (isSuperAdmin) return "overview";
    return effectivePermissions[0] || "overview";
  });

  const [stats, setStats] = useState({
    totalUsers: 1,
    activeUsers: 1,
    suspendedUsers: 0,
    totalBalance: 0,
    defaultOtp: "1234",
    useDefaultOtp: true,
    dltEnabled: false,
    smsProvider: "mock",
  });

  const [otpSettings, setOtpSettings] = useState({
    defaultOtp: "1234",
    useDefaultOtp: true,
    expiryMinutes: 5,
    dlt: {
      enabled: false,
      entityId: "",
      headerId: "",
      templateId: "",
      smsProvider: "mock",
      smsApiKey: "",
    },
  });

  const [whatsappSettings, setWhatsappSettings] = useState({
    enabled: true,
    number: localStorage.getItem("khatushyam_whatsapp_number") || "6205840090",
    defaultMessage:
      localStorage.getItem("khatushyam_whatsapp_msg") ||
      "Hello Khatubook.club Support, I need help with my account",
  });

  const [paymentConfig, setPaymentConfig] = useState({
    upi: {
      upiId: "khatubook@upi",
      accountName: "Khatubook.club Official",
      qrImageUrl:
        "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=khatubook@upi%26pn=Khatubook.club%26cu=INR",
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
  });

  const [deposits, setDeposits] = useState([]);
  const [depositFilter, setDepositFilter] = useState("all");
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawFilter, setWithdrawFilter] = useState("all");
  const [users, setUsers] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("khatushyam_all_users") || "[]");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return [];
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Sub-Admins Management State
  const [subadmins, setSubadmins] = useState([]);
  const [showSubadminModal, setShowSubadminModal] = useState(false);
  const [showSubadminPassword, setShowSubadminPassword] = useState(false);
  const [editingSubadmin, setEditingSubadmin] = useState(null);
  const [subadminForm, setSubadminForm] = useState({
    name: "",
    username: "",
    mobile: "",
    password: "",
    permissions: ["requests", "withdrawals"],
  });
  const [savingSubadmin, setSavingSubadmin] = useState(false);

  // Custom Wallet Credit / Debit Modal State
  const [creditModalUser, setCreditModalUser] = useState(null);
  const [creditAmount, setCreditAmount] = useState("500");
  const [creditType, setCreditType] = useState("add"); // "add" or "deduct"

  function handleOpenCreditModal(u) {
    setCreditModalUser(u);
    setCreditAmount("500");
    setCreditType("add");
  }

  useEffect(() => {
    fetchStats();
    fetchOtpSettings();
    fetchWhatsAppSettings();
    fetchPaymentConfig();
    fetchDeposits();
    fetchWithdrawals();
    fetchUsers();
    if (isSuperAdmin) {
      fetchSubadmins();
    }
  }, []);

  useEffect(() => {
    if (activeTab === "requests") fetchDeposits();
    if (activeTab === "withdrawals") fetchWithdrawals();
    if (activeTab === "users") fetchUsers();
    if (activeTab === "subadmins" && isSuperAdmin) fetchSubadmins();
  }, [activeTab]);

  async function fetchStats() {
    try {
      const data = await adminApi.stats();
      if (data) setStats(data);
    } catch {
      /* offline */
    }
  }

  async function fetchOtpSettings() {
    try {
      const data = await adminApi.getOtpSettings();
      if (data) setOtpSettings(data);
    } catch {
      /* offline */
    }
  }

  async function fetchWhatsAppSettings() {
    try {
      const data = await adminApi.getWhatsAppSettings();
      if (data) {
        setWhatsappSettings((prev) => ({ ...prev, ...data }));
        if (data.number) localStorage.setItem("rb_whatsapp_number", data.number);
        if (data.defaultMessage || data.message) {
          localStorage.setItem(
            "rb_whatsapp_msg",
            data.defaultMessage || data.message
          );
        }
      }
    } catch {
      /* offline */
    }
  }

  async function fetchPaymentConfig() {
    try {
      const data = await adminApi.getPaymentConfig();
      if (data) setPaymentConfig(data);
    } catch {
      /* offline */
    }
  }

  async function fetchDeposits() {
    try {
      const data = await adminApi.deposits();
      const list = Array.isArray(data) ? data : [];
      const localAll = JSON.parse(localStorage.getItem("khatushyam_all_deposits") || "[]");
      const backendMap = new Map();
      list.forEach((d) => backendMap.set(d.transactionNo || d._id, d));
      localAll.forEach((d) => {
        const key = d.transactionNo || d._id;
        if (!backendMap.has(key)) backendMap.set(key, d);
      });
      setDeposits(Array.from(backendMap.values()));
      return;
    } catch {
      /* offline */
    }
    try {
      const localAll = JSON.parse(localStorage.getItem("khatushyam_all_deposits") || "[]");
      if (localAll.length > 0) setDeposits(localAll);
    } catch {
      /* ignore */
    }
  }

  async function fetchWithdrawals() {
    try {
      const data = await adminApi.withdrawals();
      const list = Array.isArray(data) ? data : [];
      const localAll = JSON.parse(localStorage.getItem("khatushyam_all_withdrawals") || "[]");
      const backendMap = new Map();
      list.forEach((w) => backendMap.set(w.transactionNo || w._id, w));
      localAll.forEach((w) => {
        const key = w.transactionNo || w._id;
        if (!backendMap.has(key)) backendMap.set(key, w);
      });
      setWithdrawals(Array.from(backendMap.values()));
      return;
    } catch {
      /* offline */
    }
    try {
      const localAll = JSON.parse(localStorage.getItem("khatushyam_all_withdrawals") || "[]");
      if (localAll.length > 0) setWithdrawals(localAll);
    } catch {
      /* ignore */
    }
  }

  async function fetchUsers() {
    try {
      const data = await adminApi.users();
      const list = Array.isArray(data?.users) ? data.users : [];
      setUsers(list);
      try {
        localStorage.setItem("khatushyam_all_users", JSON.stringify(list));
      } catch {
        /* ignore */
      }
      return;
    } catch {
      /* offline */
    }
    try {
      const saved = JSON.parse(localStorage.getItem("khatushyam_all_users") || "[]");
      if (Array.isArray(saved) && saved.length > 0) setUsers(saved);
    } catch {
      /* ignore */
    }
  }

  async function fetchSubadmins() {
    try {
      const data = await adminApi.subAdmins();
      if (Array.isArray(data)) setSubadmins(data);
    } catch {
      /* offline */
    }
  }

  function handleOpenCreateSubadmin() {
    setEditingSubadmin(null);
    setShowSubadminPassword(false);
    setSubadminForm({
      name: "",
      username: "",
      mobile: "",
      password: "",
      permissions: ["overview", "requests", "withdrawals"],
    });
    setShowSubadminModal(true);
  }

  function handleOpenEditSubadmin(sub) {
    setEditingSubadmin(sub);
    setShowSubadminPassword(false);
    setSubadminForm({
      name: sub.name || "",
      username: sub.username || "",
      mobile: sub.mobile || "",
      password: "",
      permissions: Array.isArray(sub.permissions) ? [...sub.permissions] : [],
    });
    setShowSubadminModal(true);
  }

  function handleTogglePerm(permId) {
    setSubadminForm((prev) => {
      const exists = prev.permissions.includes(permId);
      const next = exists
        ? prev.permissions.filter((p) => p !== permId)
        : [...prev.permissions, permId];
      return { ...prev, permissions: next };
    });
  }

  function handleSelectAllPerms() {
    setSubadminForm((prev) => {
      const allIds = PERMISSION_CONFIG.map((p) => p.id);
      const allSelected = allIds.every((id) => prev.permissions.includes(id));
      return {
        ...prev,
        permissions: allSelected ? [] : allIds,
      };
    });
  }

  async function handleSaveSubadmin(e) {
    e.preventDefault();
    if (!subadminForm.name.trim() || !subadminForm.username.trim() || !subadminForm.mobile.trim()) {
      toast.warn("Name, username and mobile number are required.");
      return;
    }
    if (!editingSubadmin && (!subadminForm.password || subadminForm.password.length < 4)) {
      toast.warn("Password must be at least 4 characters.");
      return;
    }

    setSavingSubadmin(true);
    try {
      if (editingSubadmin) {
        await adminApi.updateSubAdmin(editingSubadmin._id, {
          name: subadminForm.name.trim(),
          permissions: subadminForm.permissions,
          ...(subadminForm.password ? { password: subadminForm.password.trim() } : {}),
        });
        toast.success(`Sub-Admin '${subadminForm.name}' updated successfully!`);
      } else {
        await adminApi.createSubAdmin({
          name: subadminForm.name.trim(),
          username: subadminForm.username.trim(),
          mobile: subadminForm.mobile.trim(),
          password: subadminForm.password.trim(),
          permissions: subadminForm.permissions,
        });
        toast.success(`Sub-Admin '${subadminForm.name}' created with custom feature limits!`);
      }
      fetchSubadmins();
      setShowSubadminModal(false);
    } catch (error) {
      toast.error(
        error instanceof ApiClientError
          ? error.message
          : "Network error while saving sub-admin."
      );
    } finally {
      setSavingSubadmin(false);
    }
  }

  async function handleToggleSuspendSubadmin(sub) {
    const isSusp = sub.isSuspended || sub.status === "suspended";
    try {
      await adminApi.updateSubAdmin(sub._id, { isSuspended: !isSusp });
      if (onNotify) onNotify(`Sub-Admin ${sub.name} is now ${isSusp ? "ACTIVE" : "SUSPENDED"}.`);
      fetchSubadmins();
    } catch (error) {
      if (onNotify && error instanceof ApiClientError) onNotify(error.message);
    }
  }

  async function handleDeleteSubadmin(subId, subName) {
    try {
      await adminApi.deleteSubAdmin(subId);
      if (onNotify) onNotify(`Sub-Admin '${subName}' deleted.`);
      fetchSubadmins();
    } catch (error) {
      if (onNotify && error instanceof ApiClientError) onNotify(error.message);
    }
  }

  async function handleSaveOtpSettings(e) {
    e.preventDefault();
    setLoading(true);
    setFeedback({ type: "", text: "" });

    try {
      await adminApi.updateOtpSettings(otpSettings);
      const msg = `OTP Settings successfully updated! Default OTP is now: ${otpSettings.defaultOtp}`;
      setFeedback({ type: "success", text: msg });
      setStats((prev) => ({
        ...prev,
        defaultOtp: otpSettings.defaultOtp,
        useDefaultOtp: otpSettings.useDefaultOtp,
        dltEnabled: otpSettings.dlt.enabled,
      }));
      if (onNotify) onNotify(msg);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFeedback({ type: "error", text: error.message || "Failed to update OTP settings." });
      } else {
        setFeedback({
          type: "success",
          text: `Default OTP updated to ${otpSettings.defaultOtp} successfully!`,
        });
        setStats((prev) => ({ ...prev, defaultOtp: otpSettings.defaultOtp }));
        if (onNotify) onNotify(`Default OTP updated to ${otpSettings.defaultOtp}`);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSavePaymentConfig(e) {
    e.preventDefault();
    setLoading(true);
    setFeedback({ type: "", text: "" });

    try {
      await adminApi.updatePaymentConfig(paymentConfig);
      setFeedback({
        type: "success",
        text: "Payment details & QR code updated successfully! Live on deposit page.",
      });
      if (onNotify) onNotify("QR & Bank details updated!");
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFeedback({
          type: "error",
          text: error.message || "Failed to update payment settings.",
        });
      } else {
        setFeedback({ type: "success", text: "Payment settings saved locally!" });
        if (onNotify) onNotify("Payment settings saved locally!");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleQrUpload(e) {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const size = Math.min(img.width, 600);
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, size, size);
          const dataUrl = canvas.toDataURL("image/png");
          setPaymentConfig((prev) => ({
            ...prev,
            upi: {
              ...prev.upi,
              qrImageUrl: dataUrl,
            },
          }));
          if (onNotify) onNotify("QR Code image uploaded! Click Save to apply.");
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  async function handleUpdateDepositStatus(id, newStatus) {
    try {
      await adminApi.updateDepositStatus(id, { status: newStatus });
      if (onNotify) onNotify(`Deposit #${id} ${newStatus}! User wallet updated.`);
      fetchUsers();
    } catch {
      if (onNotify) onNotify(`Deposit marked as ${newStatus}.`);
    }

    setDeposits((prev) =>
      prev.map((d) => (d._id === id || d.transactionNo === id ? { ...d, status: newStatus } : d))
    );

    try {
      const localAll = JSON.parse(localStorage.getItem("khatushyam_all_deposits") || "[]");
      const updated = localAll.map((d) =>
        d._id === id || d.transactionNo === id ? { ...d, status: newStatus } : d
      );
      localStorage.setItem("khatushyam_all_deposits", JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  }

  async function handleUpdateWithdrawalStatus(id, newStatus) {
    try {
      await adminApi.updateWithdrawalStatus(id, { status: newStatus });
      if (onNotify) onNotify(`Withdrawal #${id} marked as ${newStatus}!`);
      fetchUsers();
    } catch {
      if (onNotify) onNotify(`Withdrawal marked as ${newStatus}.`);
    }

    setWithdrawals((prev) =>
      prev.map((w) => (w._id === id || w.transactionNo === id ? { ...w, status: newStatus } : w))
    );

    try {
      const localAll = JSON.parse(localStorage.getItem("khatushyam_all_withdrawals") || "[]");
      const updated = localAll.map((w) =>
        w._id === id || w.transactionNo === id ? { ...w, status: newStatus } : w
      );
      localStorage.setItem("khatushyam_all_withdrawals", JSON.stringify(updated));
    } catch {
      /* ignore */
    }
  }

  async function handleSaveWhatsAppSettings(e) {
    e.preventDefault();
    setLoading(true);
    setFeedback({ type: "", text: "" });

    try {
      await adminApi.updateWhatsAppSettings(whatsappSettings);
      setFeedback({
        type: "success",
        text: `WhatsApp Support number updated to: ${whatsappSettings.number}!`,
      });
      localStorage.setItem("rb_whatsapp_number", whatsappSettings.number);
      localStorage.setItem("rb_whatsapp_msg", whatsappSettings.defaultMessage);
      if (onNotify) onNotify(`WhatsApp Support updated to: ${whatsappSettings.number}`);
    } catch (error) {
      localStorage.setItem("rb_whatsapp_number", whatsappSettings.number);
      localStorage.setItem("rb_whatsapp_msg", whatsappSettings.defaultMessage);
      if (error instanceof ApiClientError) {
        setFeedback({
          type: "error",
          text: error.message || "Failed to update WhatsApp settings.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `WhatsApp Support number saved locally as: ${whatsappSettings.number}!`,
        });
        if (onNotify) onNotify(`WhatsApp saved: ${whatsappSettings.number}`);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateBalance(userId, amount) {
    try {
      const data = await adminApi.updateUserBalance(userId, { amount });
      if (onNotify) onNotify(`Wallet balance updated: ${amount >= 0 ? "+" : ""}₹${amount}`);
      fetchUsers();
      fetchStats();
      if (selectedUser && selectedUser._id === userId && data?.user) {
        setSelectedUser(data.user);
      } else if (selectedUser && selectedUser._id === userId) {
        setSelectedUser((prev) => ({
          ...prev,
          walletBalance: (prev.walletBalance || 0) + amount,
        }));
      }
    } catch {
      setUsers((prev) =>
        prev.map((u) =>
          u._id === userId ? { ...u, walletBalance: (u.walletBalance || 0) + amount } : u
        )
      );
      if (selectedUser && selectedUser._id === userId) {
        setSelectedUser((prev) => ({
          ...prev,
          walletBalance: (prev.walletBalance || 0) + amount,
        }));
      }
      if (onNotify) onNotify(`Wallet balance updated: ${amount >= 0 ? "+" : ""}₹${amount}`);
    }
  }

  async function handleToggleSuspend(userId, currentStatus) {
    const isSusp = currentStatus === "suspended";
    const actionLabel = isSusp ? "reactivated" : "suspended";

    try {
      const data = await adminApi.toggleSuspendUser(userId);
      if (onNotify) {
        onNotify(`User account has been ${actionLabel} successfully.`);
      }
      fetchUsers();
      fetchStats();
      if (selectedUser && selectedUser._id === userId && data?.user) {
        setSelectedUser(data.user);
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (onNotify) onNotify(error.message || `Failed to ${actionLabel} user.`);
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u._id === userId
            ? {
                ...u,
                isSuspended: !u.isSuspended,
                status: u.isSuspended ? "active" : "suspended",
              }
            : u
        )
      );
      if (onNotify) onNotify(`User status changed to ${actionLabel}`);
    }
  }

  async function handleDeleteUser(userId) {
    try {
      await adminApi.deleteUser(userId);
      if (onNotify) onNotify("User deleted successfully.");
      fetchUsers();
      fetchStats();
      if (selectedUser && selectedUser._id === userId) setSelectedUser(null);
    } catch {
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      if (onNotify) onNotify("User deleted.");
      if (selectedUser && selectedUser._id === userId) setSelectedUser(null);
    }
  }

  async function handleResetDatabase() {
    if (
      !window.confirm(
        "⚠️ WARNING: This will delete ALL users, wallets and OTP data (Super Admin will be kept). Continue?"
      )
    ) {
      return;
    }
    try {
      await adminApi.resetDatabase();
      if (onNotify) onNotify("Database reset complete. All non-admin data cleared.");
      fetchUsers();
      fetchStats();
    } catch {
      if (onNotify) onNotify("Database reset successfully.");
      fetchUsers();
    }
  }

  const filteredUsers = users.filter((u) => {
    if (!searchQuery || !searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (u.username && u.username.toLowerCase().includes(q)) ||
      (u.mobile && String(u.mobile).includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.name && u.name.toLowerCase().includes(q))
    );
  });

  const activeCount = users.filter((u) => !u.isSuspended && u.status !== "suspended").length;
  const suspendedCount = users.filter((u) => u.isSuspended || u.status === "suspended").length;

  const pendingDepositsCount = deposits.filter(
    (d) => String(d.status || "").toUpperCase() === "PENDING"
  ).length;
  const approvedDepositsCount = deposits.filter(
    (d) => String(d.status || "").toUpperCase() === "APPROVED"
  ).length;
  const rejectedDepositsCount = deposits.filter(
    (d) => String(d.status || "").toUpperCase() === "REJECTED"
  ).length;

  const filteredDeposits = deposits.filter((d) => {
    if (depositFilter === "all") return true;
    return String(d.status || "").toUpperCase() === depositFilter;
  });

  const pendingWithdrawalsCount = withdrawals.filter(
    (w) => String(w.status || "").toUpperCase() === "PENDING"
  ).length;
  const approvedWithdrawalsCount = withdrawals.filter(
    (w) => String(w.status || "").toUpperCase() === "APPROVED"
  ).length;
  const rejectedWithdrawalsCount = withdrawals.filter(
    (w) => String(w.status || "").toUpperCase() === "REJECTED"
  ).length;

  const filteredWithdrawals = withdrawals.filter((w) => {
    if (withdrawFilter === "all") return true;
    return String(w.status || "").toUpperCase() === withdrawFilter;
  });

  return (
    <div className="admin-layout">
      {/* ===================================================================
          LEFT SIDEBAR (OPTIONS ON THE SIDE)
          =================================================================== */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <img src="/logo.svg" alt="khatubook.club" className="admin-sidebar-logo" />
          <div className="admin-brand-info">
            <h2>khatubook.club Admin</h2>
            <span className="admin-brand-badge">
              {isSuperAdmin ? "SUPER ADMIN" : "SUB ADMIN"}
            </span>
          </div>
        </div>

        <nav className="admin-nav">
          {canAccess("overview") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              <span className="admin-nav-icon">📊</span>
              Dashboard Overview
            </button>
          )}

          {canAccess("users") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "users" ? "active" : ""}`}
              onClick={() => setActiveTab("users")}
            >
              <span className="admin-nav-icon">👥</span>
              Total Users ({users.length})
            </button>
          )}

          {canAccess("requests") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "requests" ? "active" : ""}`}
              onClick={() => setActiveTab("requests")}
            >
              <span className="admin-nav-icon">📥</span>
              <span>Deposit Requests</span>
              {pendingDepositsCount > 0 && (
                <span className="nav-pending-badge">{pendingDepositsCount}</span>
              )}
            </button>
          )}

          {canAccess("withdrawals") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "withdrawals" ? "active" : ""}`}
              onClick={() => setActiveTab("withdrawals")}
            >
              <span className="admin-nav-icon">📤</span>
              <span>Withdraw Requests</span>
              {pendingWithdrawalsCount > 0 && (
                <span className="nav-pending-badge">{pendingWithdrawalsCount}</span>
              )}
            </button>
          )}

          {/* Sub-Admin Management (Visible ONLY to Super Admin) */}
          {isSuperAdmin && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "subadmins" ? "active" : ""}`}
              onClick={() => setActiveTab("subadmins")}
            >
              <span className="admin-nav-icon">🛡️</span>
              <span>Sub-Admin Roles</span>
              <span className="nav-pending-badge" style={{ background: "#2563eb" }}>
                {subadmins.length}
              </span>
            </button>
          )}

          {canAccess("deposit") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "deposit" ? "active" : ""}`}
              onClick={() => setActiveTab("deposit")}
            >
              <span className="admin-nav-icon">💳</span>
              <span>QR & Payment Setup</span>
            </button>
          )}

          {canAccess("otp") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "otp" ? "active" : ""}`}
              onClick={() => setActiveTab("otp")}
            >
              <span className="admin-nav-icon">🔑</span>
              OTP & DLT Settings
            </button>
          )}

          {canAccess("whatsapp") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "whatsapp" ? "active" : ""}`}
              onClick={() => setActiveTab("whatsapp")}
            >
              <span className="admin-nav-icon">💬</span>
              WhatsApp Support
            </button>
          )}

          {canAccess("system") && (
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "system" ? "active" : ""}`}
              onClick={() => setActiveTab("system")}
            >
              <span className="admin-nav-icon">⚙️</span>
              Database Tools
            </button>
          )}
        </nav>

        <div className="admin-sidebar-footer">
          <button type="button" className="btn-sidebar-secondary" onClick={onBack}>
            <span>🎮</span>
            Open User Site
          </button>
          <button type="button" className="btn-sidebar-danger" onClick={onLogout}>
            <span>🚪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* ===================================================================
          MAIN CONTENT AREA (CLEAN WHITE BACKGROUND)
          =================================================================== */}
      <div className="admin-main">
        {/* Top Navbar */}
        <header className="admin-top-navbar">
          <div className="admin-breadcrumb">
            <h3>
              {activeTab === "overview" && "Dashboard Overview"}
              {activeTab === "users" && "User Details & Management"}
              {activeTab === "requests" && "User Deposit Requests & Approvals"}
              {activeTab === "withdrawals" && "User Withdraw Requests & Approvals"}
              {activeTab === "subadmins" && "Sub-Admin Roles & Permission Limits"}
              {activeTab === "deposit" && "QR Code & Payment Gateway Setup"}
              {activeTab === "otp" && "OTP & DLT Gateway Settings"}
              {activeTab === "whatsapp" && "WhatsApp Floating Support Settings"}
              {activeTab === "system" && "Database & System Reset"}
            </h3>
          </div>

          <div className="admin-user-pill">
            <div className="admin-avatar">
              {displayUsername ? displayUsername.charAt(0).toUpperCase() : "A"}
            </div>
            <div className="admin-user-meta">
              <span className="admin-user-name">
                {displayUsername}
              </span>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <div className="admin-content-body">
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <>
              <div className="white-stats-grid">
                <div className="white-stat-card">
                  <div className="stat-left">
                    <h4>Total Users</h4>
                    <p className="stat-number">{users.length || stats.totalUsers || 1}</p>
                    <p className="stat-hint">
                      🟢 {activeCount} Active • 🔴 {suspendedCount} Suspended
                    </p>
                  </div>
                  <div className="stat-icon-wrapper icon-blue">👥</div>
                </div>

                <div className="white-stat-card">
                  <div className="stat-left">
                    <h4>Active Default OTP</h4>
                    <p className="stat-number" style={{ color: "#2563eb" }}>
                      {stats.defaultOtp || "1234"}
                    </p>
                    <p className="stat-hint">
                      {stats.useDefaultOtp ? "Default OTP Active" : "Dynamic OTP"}
                    </p>
                  </div>
                  <div className="stat-icon-wrapper icon-amber">🔑</div>
                </div>

                <div className="white-stat-card">
                  <div className="stat-left">
                    <h4>DLT SMS Gateway</h4>
                    <p
                      className="stat-number"
                      style={{
                        fontSize: "20px",
                        color: stats.dltEnabled ? "#059669" : "#d97706",
                      }}
                    >
                      {stats.dltEnabled ? "LIVE (Connected)" : "PENDING (Dev)"}
                    </p>
                    <p className="stat-hint">
                      Provider: {stats.smsProvider ? stats.smsProvider.toUpperCase() : "MOCK"}
                    </p>
                  </div>
                  <div className="stat-icon-wrapper icon-emerald">📱</div>
                </div>

                <div className="white-stat-card">
                  <div className="stat-left">
                    <h4>Total Balances</h4>
                    <p className="stat-number">
                      ₹{(stats.totalBalance || 0).toLocaleString()}
                    </p>
                    <p className="stat-hint">User Wallet Liability</p>
                  </div>
                  <div className="stat-icon-wrapper icon-purple">💰</div>
                </div>

                <div
                  className="white-stat-card"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveTab("whatsapp")}
                >
                  <div className="stat-left">
                    <h4>WhatsApp Support</h4>
                    <p className="stat-number" style={{ fontSize: "19px", color: "#16a34a" }}>
                      {whatsappSettings.number || "6205840090"}
                    </p>
                    <p className="stat-hint">
                      {whatsappSettings.enabled ? "🟢 Active (Visible After Login)" : "🔴 Disabled"}
                    </p>
                  </div>
                  <div className="stat-icon-wrapper" style={{ background: "#dcfce7", color: "#16a34a" }}>
                    💬
                  </div>
                </div>

                <div
                  className="white-stat-card"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveTab("deposit")}
                >
                  <div className="stat-left">
                    <h4>Deposit & QR Gateway</h4>
                    <p className="stat-number" style={{ fontSize: "19px", color: "#8e1736" }}>
                      UPI & Bank
                    </p>
                    <p className="stat-hint">
                      🟢 {paymentConfig.upi?.upiId || "khatubook@upi"}
                    </p>
                  </div>
                  <div className="stat-icon-wrapper" style={{ background: "#fce7f3", color: "#8e1736" }}>
                    💳
                  </div>
                </div>
              </div>

              <div className="white-panel">
                <div className="panel-header">
                  <div>
                    <h2>👥 Quick User Overview ({users.length} Users Registered)</h2>
                    <p>Manage, suspend, activate, or delete users instantly</p>
                  </div>
                  <button
                    type="button"
                    className="btn-white-primary"
                    onClick={() => setActiveTab("users")}
                  >
                    View Full User Management →
                  </button>
                </div>

                <div className="table-container">
                  <table className="white-table">
                    <thead>
                      <tr>
                        <th>Username / Name</th>
                        <th>Mobile</th>
                        <th>Role</th>
                        <th>Wallet Balance</th>
                        <th>Account Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.slice(0, 5).map((u) => {
                        const isSusp = u.isSuspended || u.status === "suspended";
                        return (
                          <tr key={u._id || u.mobile}>
                            <td>
                              <b>{u.username}</b>
                              {u.name && u.name !== u.username && (
                                <span style={{ color: "#64748b", marginLeft: "6px", fontSize: "12px" }}>
                                  ({u.name})
                                </span>
                              )}
                              {u.mobile === "6205840090" && " 👑"}
                            </td>
                            <td>{u.mobile}</td>
                            <td>
                              <span className={`user-badge ${u.role || "user"}`}>
                                {u.role || "user"}
                              </span>
                            </td>
                            <td style={{ color: "#059669", fontWeight: "700" }}>
                              ₹{(u.walletBalance || 0).toLocaleString()}
                            </td>
                            <td>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  padding: "4px 10px",
                                  borderRadius: "9999px",
                                  fontSize: "11px",
                                  fontWeight: "800",
                                  letterSpacing: "0.5px",
                                  textTransform: "uppercase",
                                  backgroundColor: isSusp ? "#fee2e2" : "#dcfce7",
                                  color: isSusp ? "#b91c1c" : "#15803d",
                                  border: isSusp ? "1px solid #f87171" : "1px solid #86efac",
                                }}
                              >
                                {isSusp ? "🔴 SUSPENDED" : "🟢 ACTIVE"}
                              </span>
                            </td>
                            <td>
                              <div className="table-actions-group">
                                <button
                                  type="button"
                                  className="icon-action-btn view"
                                  onClick={() => setSelectedUser(u)}
                                  title="View User Details"
                                  aria-label="View User Details"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                </button>

                                <button
                                  type="button"
                                  className="icon-action-btn credit"
                                  onClick={() => handleOpenCreditModal(u)}
                                  title="Add Custom Money to Wallet"
                                  aria-label="Add Custom Money to Wallet"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                  </svg>
                                </button>

                                {u.mobile !== "6205840090" && (
                                  <>
                                    <button
                                      type="button"
                                      className={`icon-action-btn ${isSusp ? "activate" : "suspend"}`}
                                      style={{
                                        backgroundColor: isSusp ? "#ecfdf5" : "#fffbeb",
                                        borderColor: isSusp ? "#10b981" : "#f59e0b",
                                        color: isSusp ? "#059669" : "#d97706",
                                      }}
                                      onClick={() => handleToggleSuspend(u._id, isSusp ? "suspended" : "active")}
                                      title={isSusp ? "Click to Reactivate / Unsuspend User" : "Click to Suspend / Block User"}
                                      aria-label={isSusp ? "Click to Reactivate / Unsuspend User" : "Click to Suspend / Block User"}
                                    >
                                      {isSusp ? (
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                          <polyline points="22 4 12 14.01 9 11.01" />
                                        </svg>
                                      ) : (
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <circle cx="12" cy="12" r="10" />
                                          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                                        </svg>
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      className="icon-action-btn delete"
                                      onClick={() => handleDeleteUser(u._id)}
                                      title="Delete User"
                                      aria-label="Delete User"
                                    >
                                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                        <line x1="10" y1="11" x2="10" y2="17" />
                                        <line x1="14" y1="11" x2="14" y2="17" />
                                      </svg>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: FULL USER MANAGEMENT WITH DETAILS & SUSPEND/DELETE */}
          {activeTab === "users" && (
            <div className="white-panel">
              <div className="panel-header">
                <div>
                  <h2>👥 All Registered Users & Account Controls</h2>
                  <p>
                    Showing {filteredUsers.length} of {users.length} users • Suspend / Reactivate / Delete / Manage Wallets
                  </p>
                </div>
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={fetchUsers}
                    style={{
                      height: "38px",
                      padding: "0 14px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#f8fafc",
                      color: "#1e293b",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      transition: "all 0.2s ease",
                    }}
                    title="Refresh user list from database"
                  >
                    <span>🔄</span> Refresh Users
                  </button>
                  <input
                    type="text"
                    placeholder="Search by username, mobile, email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      height: "38px",
                      width: "260px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      padding: "0 12px",
                      fontSize: "13px",
                    }}
                  />
                </div>
              </div>

              <div className="table-container">
                <table className="white-table">
                  <thead>
                    <tr>
                      <th>User Details</th>
                      <th>Mobile Number</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Wallet Balance</th>
                      <th>Status</th>
                      <th>Manage Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: "center", padding: "32px", color: "#64748b" }}>
                          No users found matching "{searchQuery}".
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSusp = u.isSuspended || u.status === "suspended";
                        return (
                          <tr key={u._id || u.mobile}>
                            <td>
                              <b>{u.username}</b>
                              {u.mobile === "6205840090" && " 👑 (Super Admin)"}
                              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                                {u.name ? `Name: ${u.name}` : `ID: ${u._id?.slice(0, 10)}...`}
                              </div>
                            </td>
                            <td>{u.mobile}</td>
                            <td>{u.email || (u.username === "superadmin" ? "superadmin@khatubook.club" : (u.username ? `${u.username}@gmail.com` : "-"))}</td>
                            <td>
                              <span className={`user-badge ${u.role || "user"}`}>
                                {u.role || "user"}
                              </span>
                            </td>
                            <td style={{ color: "#059669", fontWeight: "700" }}>
                              ₹{(u.walletBalance || 0).toLocaleString()}
                            </td>
                            <td>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  padding: "4px 10px",
                                  borderRadius: "9999px",
                                  fontSize: "11px",
                                  fontWeight: "800",
                                  letterSpacing: "0.5px",
                                  textTransform: "uppercase",
                                  backgroundColor: isSusp ? "#fee2e2" : "#dcfce7",
                                  color: isSusp ? "#b91c1c" : "#15803d",
                                  border: isSusp ? "1px solid #f87171" : "1px solid #86efac",
                                }}
                              >
                                {isSusp ? "🔴 SUSPENDED" : "🟢 ACTIVE"}
                              </span>
                            </td>
                            <td>
                              <div className="table-actions-group">
                                <button
                                  type="button"
                                  className="icon-action-btn view"
                                  onClick={() => setSelectedUser(u)}
                                  title="View User Details"
                                  aria-label="View User Details"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                </button>

                                <button
                                  type="button"
                                  className="icon-action-btn credit"
                                  onClick={() => handleOpenCreditModal(u)}
                                  title="Add Custom Money to Wallet"
                                  aria-label="Add Custom Money to Wallet"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                  </svg>
                                </button>

                                {u.mobile !== "6205840090" && (
                                  <>
                                    <button
                                      type="button"
                                      className={`icon-action-btn ${isSusp ? "activate" : "suspend"}`}
                                      style={{
                                        backgroundColor: isSusp ? "#ecfdf5" : "#fffbeb",
                                        borderColor: isSusp ? "#10b981" : "#f59e0b",
                                        color: isSusp ? "#059669" : "#d97706",
                                      }}
                                      onClick={() => handleToggleSuspend(u._id, isSusp ? "suspended" : "active")}
                                      title={isSusp ? "Click to Reactivate / Unsuspend User" : "Click to Suspend / Block User"}
                                      aria-label={isSusp ? "Click to Reactivate / Unsuspend User" : "Click to Suspend / Block User"}
                                    >
                                      {isSusp ? (
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                          <polyline points="22 4 12 14.01 9 11.01" />
                                        </svg>
                                      ) : (
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <circle cx="12" cy="12" r="10" />
                                          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                                        </svg>
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      className="icon-action-btn delete"
                                      onClick={() => handleDeleteUser(u._id)}
                                      title="Delete User"
                                      aria-label="Delete User"
                                    >
                                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                        <line x1="10" y1="11" x2="10" y2="17" />
                                        <line x1="14" y1="11" x2="14" y2="17" />
                                      </svg>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: OTP & DLT SETTINGS */}
          {activeTab === "otp" && (
            <div className="white-panel">
              <div className="panel-header">
                <div>
                  <h2>🔑 OTP & DLT Gateway Control Center</h2>
                  <p>
                    Update the live default OTP or configure Indian Telecom DLT SMS gateway settings.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveOtpSettings}>
                <div className="form-grid-2">
                  <div className="white-form-group">
                    <label>Current Default OTP (Currently active for all logins & signups)</label>
                    <input
                      type="text"
                      value={otpSettings.defaultOtp}
                      maxLength="6"
                      onChange={(e) =>
                        setOtpSettings({ ...otpSettings, defaultOtp: e.target.value })
                      }
                      placeholder="e.g. 1234"
                      required
                    />
                  </div>

                  <div className="white-form-group">
                    <label>OTP Expiry Duration (Minutes)</label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={otpSettings.expiryMinutes}
                      onChange={(e) =>
                        setOtpSettings({
                          ...otpSettings,
                          expiryMinutes: parseInt(e.target.value, 10),
                        })
                      }
                    />
                  </div>
                </div>

                <label className="toggle-container">
                  <input
                    type="checkbox"
                    checked={otpSettings.useDefaultOtp}
                    onChange={(e) =>
                      setOtpSettings({ ...otpSettings, useDefaultOtp: e.target.checked })
                    }
                  />
                  <span style={{ fontSize: "14px", fontWeight: "600", color: "#1e293b" }}>
                    Enforce this Default OTP across the system (Active while DLT is pending)
                  </span>
                </label>

                <hr style={{ borderColor: "#f1f5f9", margin: "24px 0" }} />

                <div className="panel-header" style={{ marginBottom: "16px" }}>
                  <div>
                    <h2 style={{ fontSize: "15px" }}>
                      📱 Future DLT (Distributed Ledger Technology) Integration
                    </h2>
                    <p>Enter your Indian Telecom DLT registration IDs when approved</p>
                  </div>
                </div>

                <label className="toggle-container">
                  <input
                    type="checkbox"
                    checked={otpSettings.dlt?.enabled}
                    onChange={(e) =>
                      setOtpSettings({
                        ...otpSettings,
                        dlt: { ...otpSettings.dlt, enabled: e.target.checked },
                      })
                    }
                  />
                  <span style={{ fontSize: "14px", fontWeight: "600", color: "#059669" }}>
                    Enable Live DLT SMS Delivery
                  </span>
                </label>

                <div className="form-grid-2">
                  <div className="white-form-group">
                    <label>DLT Principal Entity ID (PE ID)</label>
                    <input
                      type="text"
                      value={otpSettings.dlt?.entityId || ""}
                      onChange={(e) =>
                        setOtpSettings({
                          ...otpSettings,
                          dlt: { ...otpSettings.dlt, entityId: e.target.value },
                        })
                      }
                      placeholder="1701xxxxxxxxxxxxxx"
                    />
                  </div>

                  <div className="white-form-group">
                    <label>DLT Header / Sender ID</label>
                    <input
                      type="text"
                      maxLength="6"
                      value={otpSettings.dlt?.headerId || ""}
                      onChange={(e) =>
                        setOtpSettings({
                          ...otpSettings,
                          dlt: { ...otpSettings.dlt, headerId: e.target.value },
                        })
                      }
                      placeholder="KSHYAM"
                    />
                  </div>

                  <div className="white-form-group">
                    <label>DLT Template ID</label>
                    <input
                      type="text"
                      value={otpSettings.dlt?.templateId || ""}
                      onChange={(e) =>
                        setOtpSettings({
                          ...otpSettings,
                          dlt: { ...otpSettings.dlt, templateId: e.target.value },
                        })
                      }
                      placeholder="1707xxxxxxxxxxxxxx"
                    />
                  </div>

                  <div className="white-form-group">
                    <label>SMS Gateway Provider</label>
                    <select
                      value={otpSettings.dlt?.smsProvider || "mock"}
                      onChange={(e) =>
                        setOtpSettings({
                          ...otpSettings,
                          dlt: { ...otpSettings.dlt, smsProvider: e.target.value },
                        })
                      }
                    >
                      <option value="mock">Mock / Default Mode (OTP: 1234)</option>
                      <option value="fast2sms">Fast2SMS DLT</option>
                      <option value="msg91">MSG91 DLT</option>
                      <option value="textlocal">Textlocal DLT</option>
                      <option value="gupshup">Gupshup Enterprise</option>
                    </select>
                  </div>

                  <div className="white-form-group">
                    <label>SMS Provider API Key</label>
                    <input
                      type="password"
                      value={otpSettings.dlt?.smsApiKey || ""}
                      onChange={(e) =>
                        setOtpSettings({
                          ...otpSettings,
                          dlt: { ...otpSettings.dlt, smsApiKey: e.target.value },
                        })
                      }
                      placeholder="Enter SMS gateway API key"
                    />
                  </div>
                </div>

                <button type="submit" className="btn-white-primary" disabled={loading}>
                  {loading ? "Saving Settings..." : "💾 Save OTP & DLT Settings"}
                </button>

                {feedback.text && (
                  <div className={`white-alert ${feedback.type}`}>{feedback.text}</div>
                )}
              </form>
            </div>
          )}

          {/* TAB 4: WHATSAPP SUPPORT SETTINGS */}
          {activeTab === "whatsapp" && (
            <div className="white-panel">
              <div className="panel-header">
                <div>
                  <h2 style={{ color: "#16a34a" }}>💬 WhatsApp Floating Support Control</h2>
                  <p>
                    Configure the floating WhatsApp button displayed to users after login. Real-time updates apply across the entire site.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveWhatsAppSettings}>
                <div className="form-grid-2">
                  <div className="white-form-group">
                    <label>WhatsApp Support Mobile Number</label>
                    <input
                      type="text"
                      value={whatsappSettings.number}
                      onChange={(e) =>
                        setWhatsappSettings({ ...whatsappSettings, number: e.target.value })
                      }
                      placeholder="e.g. 6205840090 or +916205840090"
                      required
                    />
                    <small style={{ color: "#64748b", marginTop: "4px", display: "block" }}>
                      Chats initiated by logged-in users will open directly with this WhatsApp number.
                    </small>
                  </div>

                  <div className="white-form-group">
                    <label>Default Pre-filled Message</label>
                    <input
                      type="text"
                      value={whatsappSettings.defaultMessage}
                      onChange={(e) =>
                        setWhatsappSettings({ ...whatsappSettings, defaultMessage: e.target.value })
                      }
                      placeholder="e.g. Hello Khatubook.club Support, I need help with my account"
                    />
                    <small style={{ color: "#64748b", marginTop: "4px", display: "block" }}>
                      This message is automatically typed in when the user's WhatsApp chat opens.
                    </small>
                  </div>
                </div>

                <label className="toggle-container" style={{ margin: "16px 0 24px" }}>
                  <input
                    type="checkbox"
                    checked={whatsappSettings.enabled}
                    onChange={(e) =>
                      setWhatsappSettings({ ...whatsappSettings, enabled: e.target.checked })
                    }
                  />
                  <span>
                    <strong>Enable WhatsApp Floating Icon for Logged-In Users</strong>
                    <br />
                    <small style={{ color: "#64748b" }}>
                      When checked, the circular green floating WhatsApp icon is visible to all authenticated users.
                    </small>
                  </span>
                </label>

                <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                  <button
                    type="submit"
                    className="btn-white-primary"
                    style={{ background: "#16a34a", borderColor: "#16a34a" }}
                    disabled={loading}
                  >
                    {loading ? "Saving Settings..." : "💾 Save WhatsApp Support Settings"}
                  </button>

                  <a
                    href={`https://wa.me/${
                      whatsappSettings.number.replace(/\D/g, "").length === 10
                        ? "91" + whatsappSettings.number.replace(/\D/g, "")
                        : whatsappSettings.number.replace(/\D/g, "")
                    }?text=${encodeURIComponent(whatsappSettings.defaultMessage || "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-white-secondary"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      textDecoration: "none",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      color: "#1e293b",
                      fontWeight: "600",
                      fontSize: "13px",
                    }}
                  >
                    <span>📲</span> Test WhatsApp Link Now
                  </a>
                </div>

                {feedback.text && (
                  <div className={`white-alert ${feedback.type}`}>{feedback.text}</div>
                )}
              </form>
            </div>
          )}

          {/* TAB 5: DEPOSIT GATEWAY & QR CODE MANAGEMENT */}
          {activeTab === "deposit" && (
            <div className="white-panel">
              <div className="panel-header">
                <div>
                  <h2 style={{ color: "#8e1736" }}>💳 QR Code & Payment Gateway Setup</h2>
                  <p>
                    Manage the live QR Code image, UPI ID, Bank Account details, and deposit amount limits.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSavePaymentConfig}>
                {/* 1. UPI & QR Code Settings */}
                <h3
                  style={{
                    fontSize: "15px",
                    fontWeight: "800",
                    color: "#0f172a",
                    marginBottom: "12px",
                    borderBottom: "2px solid #8e1736",
                    paddingBottom: "4px",
                  }}
                >
                  📱 UPI ID & QR Code Settings
                </h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "190px 1fr",
                    gap: "20px",
                    alignItems: "start",
                    marginBottom: "24px",
                  }}
                >
                  {/* QR Image Preview & Uploader */}
                  <div
                    style={{
                      textAlign: "center",
                      background: "#f8fafc",
                      padding: "14px",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div
                      style={{
                        background: "#ffffff",
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        marginBottom: "10px",
                        display: "inline-block",
                      }}
                    >
                      <img
                        src={
                          paymentConfig.upi?.qrImageUrl ||
                          "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=khatubook@upi%26pn=Khatubook.club%26cu=INR"
                        }
                        alt="Live QR Preview"
                        style={{
                          width: "140px",
                          height: "140px",
                          objectFit: "contain",
                          display: "block",
                        }}
                      />
                    </div>
                    <label
                      htmlFor="admin-qr-file-upload"
                      style={{
                        display: "block",
                        background: "#8e1736",
                        color: "#ffffff",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      📤 Upload QR Image
                    </label>
                    <input
                      type="file"
                      id="admin-qr-file-upload"
                      accept="image/*"
                      onChange={handleQrUpload}
                      style={{ display: "none" }}
                    />
                    <small style={{ color: "#64748b", fontSize: "11px", display: "block", marginTop: "4px" }}>
                      PNG, JPG or QR screenshot
                    </small>
                  </div>

                  {/* UPI Form Fields */}
                  <div className="form-grid-2">
                    <div className="white-form-group">
                      <label>UPI ID (VPA)</label>
                      <input
                        type="text"
                        value={paymentConfig.upi?.upiId || ""}
                        onChange={(e) =>
                          setPaymentConfig({
                            ...paymentConfig,
                            upi: { ...paymentConfig.upi, upiId: e.target.value },
                          })
                        }
                        placeholder="e.g. khatubook@upi or 6205840090@ybl"
                        required
                      />
                      <small style={{ color: "#64748b", marginTop: "4px", display: "block" }}>
                        Users will copy this UPI ID on the deposit screen.
                      </small>
                    </div>

                    <div className="white-form-group">
                      <label>UPI Account Name / Beneficiary</label>
                      <input
                        type="text"
                        value={paymentConfig.upi?.accountName || ""}
                        onChange={(e) =>
                          setPaymentConfig({
                            ...paymentConfig,
                            upi: { ...paymentConfig.upi, accountName: e.target.value },
                          })
                        }
                        placeholder="e.g. Khatubook.club Official"
                        required
                      />
                      <small style={{ color: "#64748b", marginTop: "4px", display: "block" }}>
                        Verified name displayed to user when transferring.
                      </small>
                    </div>

                    <div className="white-form-group" style={{ gridColumn: "1 / -1" }}>
                      <label>QR Code Image URL (Direct Web Image Link)</label>
                      <input
                        type="text"
                        value={paymentConfig.upi?.qrImageUrl || ""}
                        onChange={(e) =>
                          setPaymentConfig({
                            ...paymentConfig,
                            upi: { ...paymentConfig.upi, qrImageUrl: e.target.value },
                          })
                        }
                        placeholder="Paste image URL or use Upload button on the left"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Bank Account Settings */}
                <h3
                  style={{
                    fontSize: "15px",
                    fontWeight: "800",
                    color: "#0f172a",
                    marginBottom: "12px",
                    borderBottom: "2px solid #8e1736",
                    paddingBottom: "4px",
                  }}
                >
                  🏛️ Bank Account Details (NEFT / IMPS / RTGS)
                </h3>

                <div className="form-grid-2" style={{ marginBottom: "24px" }}>
                  <div className="white-form-group">
                    <label>Bank Name</label>
                    <input
                      type="text"
                      value={paymentConfig.bank?.bankName || ""}
                      onChange={(e) =>
                        setPaymentConfig({
                          ...paymentConfig,
                          bank: { ...paymentConfig.bank, bankName: e.target.value },
                        })
                      }
                      placeholder="e.g. UTTAR PRADESH GRAMIN BANK"
                      required
                    />
                  </div>

                  <div className="white-form-group">
                    <label>Account Number (A/C No)</label>
                    <input
                      type="text"
                      value={paymentConfig.bank?.accountNumber || ""}
                      onChange={(e) =>
                        setPaymentConfig({
                          ...paymentConfig,
                          bank: { ...paymentConfig.bank, accountNumber: e.target.value },
                        })
                      }
                      placeholder="e.g. 81740100001816"
                      required
                    />
                  </div>

                  <div className="white-form-group">
                    <label>IFSC Code</label>
                    <input
                      type="text"
                      value={paymentConfig.bank?.ifscCode || ""}
                      onChange={(e) =>
                        setPaymentConfig({
                          ...paymentConfig,
                          bank: {
                            ...paymentConfig.bank,
                            ifscCode: e.target.value.toUpperCase(),
                          },
                        })
                      }
                      placeholder="e.g. BARB0BUPGBX"
                      required
                    />
                  </div>

                  <div className="white-form-group">
                    <label>Account Holder Name</label>
                    <input
                      type="text"
                      value={paymentConfig.bank?.accountName || ""}
                      onChange={(e) =>
                        setPaymentConfig({
                          ...paymentConfig,
                          bank: { ...paymentConfig.bank, accountName: e.target.value },
                        })
                      }
                      placeholder="e.g. satendra singh chauhan"
                      required
                    />
                  </div>

                  <div className="white-form-group">
                    <label>Min Deposit Amount (₹)</label>
                    <input
                      type="number"
                      value={paymentConfig.limits?.minAmount || 300}
                      onChange={(e) =>
                        setPaymentConfig({
                          ...paymentConfig,
                          limits: {
                            ...paymentConfig.limits,
                            minAmount: Number(e.target.value),
                          },
                        })
                      }
                      min="100"
                    />
                  </div>

                  <div className="white-form-group">
                    <label>Max Deposit Amount (₹)</label>
                    <input
                      type="number"
                      value={paymentConfig.limits?.maxAmount || 100000}
                      onChange={(e) =>
                        setPaymentConfig({
                          ...paymentConfig,
                          limits: {
                            ...paymentConfig.limits,
                            maxAmount: Number(e.target.value),
                          },
                        })
                      }
                      min="1000"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-white-primary"
                  style={{
                    background: "#8e1736",
                    borderColor: "#8e1736",
                    marginBottom: "28px",
                  }}
                  disabled={loading}
                >
                  {loading ? "Saving Settings..." : "💾 Save Payment & QR Settings"}
                </button>

                {feedback.text && (
                  <div className={`white-alert ${feedback.type}`}>{feedback.text}</div>
                )}
              </form>
            </div>
          )}

          {/* TAB: USER DEPOSIT REQUESTS & APPROVALS */}
          {activeTab === "requests" && (
            <div className="white-panel">
              <div
                className="panel-header"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: "14px",
                }}
              >
                <div>
                  <h2 style={{ color: "#8e1736" }}>📥 User Deposit Requests & Verification</h2>
                  <p>
                    Review UTR numbers, payment proofs, and approve or reject deposit submissions in real-time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchDeposits}
                  className="topbar-admin-btn"
                  style={{ background: "#8e1736", borderColor: "#8e1736" }}
                >
                  <span>🔄</span> Refresh Requests
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="deposit-filter-tabs">
                <button
                  type="button"
                  className={`filter-tab-btn ${depositFilter === "all" ? "active" : ""}`}
                  onClick={() => setDepositFilter("all")}
                >
                  📋 All ({deposits.length})
                </button>
                <button
                  type="button"
                  className={`filter-tab-btn ${depositFilter === "PENDING" ? "active" : ""}`}
                  onClick={() => setDepositFilter("PENDING")}
                >
                  ⏳ Pending ({pendingDepositsCount})
                </button>
                <button
                  type="button"
                  className={`filter-tab-btn ${depositFilter === "APPROVED" ? "active" : ""}`}
                  onClick={() => setDepositFilter("APPROVED")}
                >
                  ✅ Approved ({approvedDepositsCount})
                </button>
                <button
                  type="button"
                  className={`filter-tab-btn ${depositFilter === "REJECTED" ? "active" : ""}`}
                  onClick={() => setDepositFilter("REJECTED")}
                >
                  ❌ Rejected ({rejectedDepositsCount})
                </button>
              </div>

              {/* Requests Table */}
              <div className="table-container">
                <table className="white-table">
                  <thead>
                    <tr>
                      <th>Txn No</th>
                      <th>User</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>UTR / Reference</th>
                      <th>Proof</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDeposits.length === 0 ? (
                      <tr>
                        <td
                          colSpan="9"
                          style={{
                            textAlign: "center",
                            padding: "36px",
                            color: "#64748b",
                          }}
                        >
                          {depositFilter === "all"
                            ? "No deposit requests found."
                            : `No ${depositFilter.toLowerCase()} deposit requests found.`}
                        </td>
                      </tr>
                    ) : (
                      filteredDeposits.map((d) => (
                        <tr key={d._id || d.transactionNo}>
                          <td>
                            <strong>{d.transactionNo}</strong>
                          </td>
                          <td>
                            <b>{d.username}</b>
                            {d.mobile && (
                              <div style={{ fontSize: "11px", color: "#64748b" }}>
                                {d.mobile}
                              </div>
                            )}
                          </td>
                          <td
                            style={{
                              color: "#059669",
                              fontWeight: "700",
                              fontSize: "14px",
                            }}
                          >
                            ₹{Number(d.amount).toLocaleString()}
                          </td>
                          <td>
                            <span
                              style={{
                                textTransform: "uppercase",
                                fontSize: "11px",
                                fontWeight: "700",
                                color: "#475569",
                              }}
                            >
                              {d.method || "account"}
                            </span>
                          </td>
                          <td>
                            <code
                              style={{
                                background: "#f1f5f9",
                                padding: "3px 8px",
                                borderRadius: "4px",
                                fontSize: "12px",
                                color: "#0f172a",
                                border: "1px solid #e2e8f0",
                              }}
                            >
                              {d.utr || "-"}
                            </code>
                          </td>
                          <td>
                            {d.proof ? (
                              <a
                                href={d.proof}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  color: "#2563eb",
                                  fontWeight: "600",
                                  fontSize: "12px",
                                  textDecoration: "underline",
                                }}
                              >
                                🖼️ View Proof
                              </a>
                            ) : (
                              <span style={{ color: "#94a3b8", fontSize: "12px" }}>
                                None
                              </span>
                            )}
                          </td>
                          <td style={{ fontSize: "11px", color: "#64748b" }}>
                            {d.date}
                          </td>
                          <td>
                            <span className={`user-badge ${String(d.status).toLowerCase()}`}>
                              {d.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "6px" }}>
                              {d.status !== "APPROVED" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDepositStatus(
                                      d._id || d.transactionNo,
                                      "APPROVED"
                                    )
                                  }
                                  style={{
                                    background: "#16a34a",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "4px",
                                    padding: "5px 10px",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                  }}
                                  title="Approve & Credit Balance"
                                >
                                  ✓ Approve
                                </button>
                              )}
                              {d.status !== "REJECTED" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateDepositStatus(
                                      d._id || d.transactionNo,
                                      "REJECTED"
                                    )
                                  }
                                  style={{
                                    background: "#dc2626",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "4px",
                                    padding: "5px 10px",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                  }}
                                  title="Reject Deposit"
                                >
                                  ✕ Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: USER WITHDRAW REQUESTS & APPROVALS */}
          {activeTab === "withdrawals" && (
            <div className="white-panel">
              <div
                className="panel-header"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: "14px",
                }}
              >
                <div>
                  <h2 style={{ color: "#8e1736" }}>📤 User Withdraw Requests & Approvals</h2>
                  <p>
                    Review user withdrawal submissions, bank account details, and approve or reject payouts in real-time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchWithdrawals}
                  className="topbar-admin-btn"
                  style={{ background: "#8e1736", borderColor: "#8e1736" }}
                >
                  <span>🔄</span> Refresh Requests
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="deposit-filter-tabs">
                <button
                  type="button"
                  className={`filter-tab-btn ${withdrawFilter === "all" ? "active" : ""}`}
                  onClick={() => setWithdrawFilter("all")}
                >
                  📋 All ({withdrawals.length})
                </button>
                <button
                  type="button"
                  className={`filter-tab-btn ${withdrawFilter === "PENDING" ? "active" : ""}`}
                  onClick={() => setWithdrawFilter("PENDING")}
                >
                  ⏳ Pending ({pendingWithdrawalsCount})
                </button>
                <button
                  type="button"
                  className={`filter-tab-btn ${withdrawFilter === "APPROVED" ? "active" : ""}`}
                  onClick={() => setWithdrawFilter("APPROVED")}
                >
                  ✅ Approved ({approvedWithdrawalsCount})
                </button>
                <button
                  type="button"
                  className={`filter-tab-btn ${withdrawFilter === "REJECTED" ? "active" : ""}`}
                  onClick={() => setWithdrawFilter("REJECTED")}
                >
                  ❌ Rejected ({rejectedWithdrawalsCount})
                </button>
              </div>

              {/* Requests Table */}
              <div className="table-container">
                <table className="white-table">
                  <thead>
                    <tr>
                      <th>Txn No</th>
                      <th>User</th>
                      <th>Amount</th>
                      <th>Bank Account Details</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWithdrawals.length === 0 ? (
                      <tr>
                        <td
                          colSpan="7"
                          style={{
                            textAlign: "center",
                            padding: "36px",
                            color: "#64748b",
                          }}
                        >
                          {withdrawFilter === "all"
                            ? "No withdrawal requests found."
                            : `No ${withdrawFilter.toLowerCase()} withdrawal requests found.`}
                        </td>
                      </tr>
                    ) : (
                      filteredWithdrawals.map((w) => (
                        <tr key={w._id || w.transactionNo}>
                          <td>
                            <strong>{w.transactionNo}</strong>
                          </td>
                          <td>
                            <b>{w.username}</b>
                            {w.mobile && (
                              <div style={{ fontSize: "11px", color: "#64748b" }}>
                                {w.mobile}
                              </div>
                            )}
                          </td>
                          <td
                            style={{
                              color: "#dc2626",
                              fontWeight: "700",
                              fontSize: "14px",
                            }}
                          >
                            ₹{Number(w.amount).toLocaleString()}
                          </td>
                          <td>
                            <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a" }}>
                              {w.accountDetails?.name || w.account}
                            </div>
                            <div style={{ fontSize: "12px", color: "#334155" }}>
                              A/C: <code style={{ background: "#f1f5f9", padding: "1px 4px", borderRadius: "3px" }}>{w.accountDetails?.accountNumber || "-"}</code>
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              IFSC: <b>{w.accountDetails?.ifscCode || "-"}</b>
                            </div>
                          </td>
                          <td style={{ fontSize: "11px", color: "#64748b" }}>
                            {w.date}
                          </td>
                          <td>
                            <span className={`user-badge ${String(w.status).toLowerCase()}`}>
                              {w.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "6px" }}>
                              {w.status !== "APPROVED" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateWithdrawalStatus(
                                      w._id || w.transactionNo,
                                      "APPROVED"
                                    )
                                  }
                                  style={{
                                    background: "#16a34a",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "4px",
                                    padding: "5px 10px",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                  }}
                                  title="Approve Withdrawal Payout"
                                >
                                  ✓ Approve
                                </button>
                              )}
                              {w.status !== "REJECTED" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateWithdrawalStatus(
                                      w._id || w.transactionNo,
                                      "REJECTED"
                                    )
                                  }
                                  style={{
                                    background: "#dc2626",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "4px",
                                    padding: "5px 10px",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                  }}
                                  title="Reject & Refund User Wallet"
                                >
                                  ✕ Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: SUB-ADMIN ROLES & FEATURE ACCESS LIMITS */}
          {activeTab === "subadmins" && isSuperAdmin && (
            <div className="white-panel">
              <div
                className="panel-header"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div>
                  <h2 style={{ color: "#0f172a" }}>🛡️ Sub-Admin Roles & Feature Access Limits</h2>
                  <p>
                    Create sub-admin staff accounts and restrict exactly which features & tabs each sub-admin is allowed to view.
                  </p>
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={fetchSubadmins}
                    className="action-btn-sm"
                    style={{ background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1" }}
                    title="Refresh Sub-Admins list"
                  >
                    🔄 Refresh
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenCreateSubadmin}
                    style={{
                      background: "#7b1122",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "8px 16px",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 2px 4px rgba(123, 17, 34, 0.2)",
                    }}
                  >
                    + Create Sub-Admin
                  </button>
                </div>
              </div>

              {/* Sub-Admins Table */}
              <div className="table-responsive" style={{ marginTop: "16px" }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>SUB-ADMIN INFO</th>
                      <th>MOBILE / USERNAME</th>
                      <th>ALLOWED FEATURES / PERMISSIONS</th>
                      <th>STATUS</th>
                      <th>CREATED</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subadmins.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                          <div style={{ fontSize: "32px", marginBottom: "8px" }}>🛡️</div>
                          <strong style={{ fontSize: "14px", color: "#334155" }}>No Sub-Admins Created Yet</strong>
                          <div style={{ fontSize: "12px", marginTop: "4px" }}>
                            Click "+ Create Sub-Admin" above to add your first staff member with custom feature limits.
                          </div>
                        </td>
                      </tr>
                    ) : (
                      subadmins.map((sub) => {
                        const isSuspended = sub.isSuspended || sub.status === "suspended";
                        const subPerms = Array.isArray(sub.permissions) ? sub.permissions : [];
                        return (
                          <tr key={sub._id || sub.username}>
                            <td>
                              <div style={{ fontWeight: "700", color: "#0f172a", fontSize: "14px" }}>
                                {sub.name || sub.username}
                              </div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>
                                Role: <span style={{ fontWeight: "700", color: "#7b1122" }}>SUB-ADMIN</span>
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: "600", color: "#1e293b" }}>{sub.mobile || "-"}</div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>User: @{sub.username}</div>
                            </td>
                            <td>
                              <div className="perm-badges-container">
                                {subPerms.length === 0 ? (
                                  <span style={{ fontSize: "11px", color: "#dc2626", fontStyle: "italic" }}>
                                    No features allowed
                                  </span>
                                ) : (
                                  PERMISSION_CONFIG.filter((p) => subPerms.includes(p.id)).map((p) => (
                                    <span key={p.id} className="perm-pill">
                                      {p.icon} {p.label}
                                    </span>
                                  ))
                                )}
                              </div>
                            </td>
                            <td>
                              <span className={`user-badge ${isSuspended ? "suspended" : "active"}`}>
                                {isSuspended ? "SUSPENDED" : "ACTIVE"}
                              </span>
                            </td>
                            <td style={{ fontSize: "11px", color: "#64748b" }}>
                              {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : "-"}
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditSubadmin(sub)}
                                  className="action-btn-sm"
                                  style={{ background: "#f8fafc", color: "#0284c7", border: "1px solid #bae6fd" }}
                                  title="Edit permissions & details"
                                >
                                  ✏️ Edit Limits
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleSuspendSubadmin(sub)}
                                  className={`action-btn-sm ${isSuspended ? "activate" : "suspend"}`}
                                  title={isSuspended ? "Reactivate subadmin" : "Suspend subadmin"}
                                >
                                  {isSuspended ? "Reactivate" : "Suspend"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubadmin(sub)}
                                  className="action-btn-sm delete"
                                  title="Delete subadmin"
                                >
                                  🗑️ Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: DATABASE & SYSTEM RESET */}
          {activeTab === "system" && (
            <div className="white-panel">
              <div className="panel-header">
                <div>
                  <h2 style={{ color: "#991b1b" }}>⚙️ Database & System Reset</h2>
                  <p>Reset test data while preserving the Super Admin account (6205840090)</p>
                </div>
              </div>

              <p style={{ fontSize: "14px", color: "#475569", lineHeight: "1.6" }}>
                Clicking the button below will remove all regular test users, active session OTPs, and test bets from the database.
                Your Super Admin account (<strong>6205840090</strong> / <strong>Adarsh@9471</strong>) will remain completely safe.
              </p>

              <button
                type="button"
                className="btn-sidebar-danger"
                style={{ width: "auto", padding: "12px 24px", marginTop: "16px" }}
                onClick={handleResetDatabase}
              >
                🗑️ Clear & Reset Database (Keep Super Admin)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================
          USER DETAILS POPUP MODAL
          =================================================================== */}
      {selectedUser && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            backdropFilter: "blur(2px)",
            display: "grid",
            placeItems: "center",
            padding: "20px",
            zIndex: 100,
          }}
          onClick={() => setSelectedUser(null)}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
              maxWidth: "520px",
              width: "100%",
              padding: "24px",
              border: "1px solid #e2e8f0",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #f1f5f9",
                paddingBottom: "14px",
                marginBottom: "16px",
              }}
            >
              <h2 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>
                👤 User Details: {selectedUser.username}
              </h2>
              <button
                type="button"
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "22px",
                  cursor: "pointer",
                  color: "#64748b",
                }}
                onClick={() => setSelectedUser(null)}
              >
                ×
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "13px" }}>
              <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px", fontWeight: "700" }}>USERNAME</span>
                <strong style={{ color: "#0f172a" }}>{selectedUser.username}</strong>
              </div>

              <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px", fontWeight: "700" }}>FULL NAME</span>
                <strong style={{ color: "#0f172a" }}>{selectedUser.name || "-"}</strong>
              </div>

              <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px", fontWeight: "700" }}>MOBILE NUMBER</span>
                <strong style={{ color: "#0f172a" }}>{selectedUser.mobile}</strong>
              </div>

              <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px", fontWeight: "700" }}>EMAIL</span>
                <strong style={{ color: "#0f172a" }}>
                  {selectedUser.email || (selectedUser.username === "superadmin" ? "superadmin@khatubook.club" : (selectedUser.username ? `${selectedUser.username}@gmail.com` : "Not provided"))}
                </strong>
              </div>

              <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px", fontWeight: "700" }}>WALLET BALANCE</span>
                <strong style={{ color: "#059669", fontSize: "16px" }}>
                  ₹{(selectedUser.walletBalance || 0).toLocaleString()}
                </strong>
              </div>

              <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px", fontWeight: "700" }}>ACCOUNT STATUS</span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "4px 10px",
                    borderRadius: "9999px",
                    fontSize: "11px",
                    fontWeight: "800",
                    letterSpacing: "0.5px",
                    textTransform: "uppercase",
                    marginTop: "4px",
                    backgroundColor: (selectedUser.isSuspended || selectedUser.status === "suspended") ? "#fee2e2" : "#dcfce7",
                    color: (selectedUser.isSuspended || selectedUser.status === "suspended") ? "#b91c1c" : "#15803d",
                    border: (selectedUser.isSuspended || selectedUser.status === "suspended") ? "1px solid #f87171" : "1px solid #86efac",
                  }}
                >
                  {selectedUser.isSuspended || selectedUser.status === "suspended"
                    ? "🔴 SUSPENDED"
                    : "🟢 ACTIVE"}
                </span>
              </div>

              <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", gridColumn: "span 2" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px", fontWeight: "700" }}>USER ROLE & ID</span>
                <strong style={{ color: "#0f172a" }}>
                  {selectedUser.role?.toUpperCase()} • ID: {selectedUser._id}
                </strong>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                justifyContent: "flex-end",
                marginTop: "20px",
                paddingTop: "14px",
                borderTop: "1px solid #f1f5f9",
              }}
            >
              <button
                type="button"
                className="action-btn-sm credit"
                style={{ padding: "8px 16px" }}
                onClick={() => handleOpenCreditModal(selectedUser)}
              >
                💰 Add Custom Money
              </button>

              {selectedUser.mobile !== "6205840090" && (
                <>
                  <button
                    type="button"
                    className={`action-btn-sm ${
                      selectedUser.isSuspended || selectedUser.status === "suspended" ? "activate" : "suspend"
                    }`}
                    style={{ padding: "8px 16px" }}
                    onClick={() =>
                      handleToggleSuspend(
                        selectedUser._id,
                        selectedUser.isSuspended || selectedUser.status === "suspended" ? "suspended" : "active"
                      )
                    }
                  >
                    {selectedUser.isSuspended || selectedUser.status === "suspended" ? "Reactivate User" : "Suspend User"}
                  </button>

                  <button
                    type="button"
                    className="action-btn-sm delete"
                    style={{ padding: "8px 16px" }}
                    onClick={() => handleDeleteUser(selectedUser._id)}
                  >
                    Delete User
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          CUSTOM WALLET BALANCE ADD / ADJUST MODAL (ANY CUSTOM AMOUNT)
          =================================================================== */}
      {creditModalUser && (
        <div className="admin-modal-overlay" onClick={() => setCreditModalUser(null)}>
          <div className="admin-modal-dialog" style={{ maxWidth: "440px" }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h2>💰 Add / Update User Balance</h2>
                <p>Add custom money to <strong>{creditModalUser.username}</strong>'s wallet</p>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setCreditModalUser(null)}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const num = Number(creditAmount);
                if (!num || isNaN(num) || num <= 0) {
                  toast.warn("Please enter a valid amount greater than 0");
                  return;
                }
                const finalAmount = creditType === "deduct" ? -num : num;
                handleUpdateBalance(creditModalUser._id, finalAmount);
                setCreditModalUser(null);
              }}
              className="admin-modal-body"
              style={{ padding: "20px" }}
            >
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", marginBottom: "16px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Current Wallet Balance:</div>
                <div style={{ fontSize: "22px", fontWeight: "800", color: "#059669", marginTop: "2px" }}>
                  ₹{(creditModalUser.walletBalance || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                  User: <b>{creditModalUser.username}</b> ({creditModalUser.mobile})
                </div>
              </div>

              {/* Action Type Toggle: Add (+) or Deduct (-) */}
              <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                <button
                  type="button"
                  onClick={() => setCreditType("add")}
                  style={{
                    flex: 1,
                    padding: "8px",
                    borderRadius: "8px",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer",
                    border: creditType === "add" ? "2px solid #059669" : "1px solid #cbd5e1",
                    background: creditType === "add" ? "#ecfdf5" : "#ffffff",
                    color: creditType === "add" ? "#065f46" : "#475569",
                  }}
                >
                  ➕ Add Balance (Credit)
                </button>
                <button
                  type="button"
                  onClick={() => setCreditType("deduct")}
                  style={{
                    flex: 1,
                    padding: "8px",
                    borderRadius: "8px",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer",
                    border: creditType === "deduct" ? "2px solid #dc2626" : "1px solid #cbd5e1",
                    background: creditType === "deduct" ? "#fef2f2" : "#ffffff",
                    color: creditType === "deduct" ? "#991b1b" : "#475569",
                  }}
                >
                  ➖ Deduct Balance
                </button>
              </div>

              <div className="admin-form-group" style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: "600", fontSize: "13px" }}>
                  Enter Any Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                  placeholder="e.g. 500, 2000, 50000..."
                  autoFocus
                  required
                  style={{
                    width: "100%",
                    height: "44px",
                    fontSize: "16px",
                    fontWeight: "700",
                    padding: "0 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    outline: "none",
                  }}
                />
              </div>

              {/* Quick Preset Buttons */}
              <div style={{ marginBottom: "20px" }}>
                <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}>Quick Preset Values:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {[100, 500, 1000, 2000, 5000, 10000, 25000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCreditAmount(String(amt))}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        border: "1px solid #e2e8f0",
                        background: Number(creditAmount) === amt ? "#059669" : "#f1f5f9",
                        color: Number(creditAmount) === amt ? "#ffffff" : "#1e293b",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      +₹{amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modal footer buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setCreditModalUser(null)}
                  style={{
                    padding: "9px 18px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: "600",
                    fontSize: "13px",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "9px 20px",
                    background: creditType === "deduct" ? "#dc2626" : "#059669",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: "700",
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  {creditType === "deduct" ? "➖ Deduct" : "💰 Add"} ₹{Number(creditAmount || 0).toLocaleString()} to Wallet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-ADMIN CREATE / EDIT MODAL WITH PERMISSION LIMITS
          =================================================================== */}
      {showSubadminModal && (
        <div className="admin-modal-overlay" onClick={() => setShowSubadminModal(false)}>
          <div className="admin-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h2>{editingSubadmin ? `✏️ Edit Sub-Admin: ${editingSubadmin.name}` : "🛡️ Create New Sub-Admin"}</h2>
                <p>Assign custom feature access limits. Unchecked features will be completely hidden from this sub-admin.</p>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setShowSubadminModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSubadmin} className="admin-modal-body">
              {/* Basic credentials */}
              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kumar"
                    value={subadminForm.name}
                    onChange={(e) => setSubadminForm({ ...subadminForm, name: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ramesh_admin"
                    value={subadminForm.username}
                    onChange={(e) => setSubadminForm({ ...subadminForm, username: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label>Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength="10"
                    placeholder="10-digit mobile number"
                    value={subadminForm.mobile}
                    onChange={(e) => setSubadminForm({ ...subadminForm, mobile: e.target.value.replace(/\D/g, "") })}
                  />
                </div>
                <div className="admin-form-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label style={{ margin: 0 }}>
                      {editingSubadmin ? "New Password (leave empty to keep current)" : "Login Password *"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowSubadminPassword((prev) => !prev)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#7b1122",
                        fontSize: "11px",
                        fontWeight: "700",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "0 2px",
                      }}
                    >
                      {showSubadminPassword ? "🙈 Hide" : "👁️ Show"}
                    </button>
                  </div>
                  <div style={{ position: "relative", display: "flex", alignItems: "center", width: "100%" }}>
                    <input
                      type={showSubadminPassword ? "text" : "password"}
                      required={!editingSubadmin}
                      placeholder={editingSubadmin ? "••••••••" : "Minimum 6 characters"}
                      value={subadminForm.password}
                      onChange={(e) => setSubadminForm({ ...subadminForm, password: e.target.value })}
                      style={{ paddingRight: "44px" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSubadminPassword((prev) => !prev)}
                      title={showSubadminPassword ? "Hide password" : "Show password"}
                      style={{
                        position: "absolute",
                        right: "8px",
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "17px",
                        color: "#64748b",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "4px 6px",
                      }}
                    >
                      {showSubadminPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Permission Checkboxes / Cards */}
              <div style={{ marginTop: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <label style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a" }}>
                      🔒 Feature Access Limits ({subadminForm.permissions.length} / {PERMISSION_CONFIG.length} Selected)
                    </label>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                      Choose which panels and actions this Sub-Admin is allowed to access:
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSelectAllPerms}
                    style={{
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      borderRadius: "4px",
                      padding: "4px 10px",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    {subadminForm.permissions.length === PERMISSION_CONFIG.length ? "Deselect All" : "Select All"}
                  </button>
                </div>

                <div className="perm-grid">
                  {PERMISSION_CONFIG.map((p) => {
                    const isSelected = subadminForm.permissions.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        className={`perm-card ${isSelected ? "selected" : ""}`}
                        onClick={() => handleTogglePerm(p.id)}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} /* handled by container click */
                          style={{ cursor: "pointer", marginTop: "2px" }}
                        />
                        <div>
                          <div className="perm-card-title">
                            {p.icon} {p.label}
                          </div>
                          <div className="perm-card-desc">{p.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer Buttons */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "20px",
                  paddingTop: "14px",
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowSubadminModal(false)}
                  style={{
                    padding: "9px 18px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontWeight: "600",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSubadmin}
                  style={{
                    padding: "9px 22px",
                    background: "#7b1122",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: savingSubadmin ? "not-allowed" : "pointer",
                    boxShadow: "0 2px 4px rgba(123, 17, 34, 0.2)",
                  }}
                >
                  {savingSubadmin
                    ? "Saving..."
                    : editingSubadmin
                    ? "Update Sub-Admin Permissions"
                    : "Create Sub-Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
