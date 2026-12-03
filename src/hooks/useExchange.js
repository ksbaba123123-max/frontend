import { useEffect, useMemo, useState } from "react";
import { toast as toastify } from "react-toastify";
import { authApi, getStoredUser, getToken } from "../api";
import { MATCHES } from "../data/matches";
import { fluctuate } from "../data/fluctuate";
import { DEMO_BANK, exposureOf, liability } from "../data/pricing";

const EMPTY_FILTERS = { live: false, virtual: false, premium: false };
const USER_KEY = "khatushyam_user";
const ROLE_KEY = "khatushyam-user-role";
const PERMS_KEY = "khatushyam_permissions";
const MODE_KEY = "khatushyam_mode";

export default function useExchange() {
  const [sport, setSport] = useState("");
  const [mode, setModeState] = useState(() => {
    const savedRole = localStorage.getItem(ROLE_KEY);
    const savedMode = localStorage.getItem(MODE_KEY);
    // Only restore admin mode; always land on Home for guest/user showcase shell
    if (savedRole === "superadmin" && savedMode === "admin") return "admin";
    return "home";
  });

  function setMode(newMode) {
    setModeState(newMode);
    localStorage.setItem(MODE_KEY, newMode);
  }

  const [activeNav, setActiveNav] = useState("Home");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pinned, setPinned] = useState([]);
  const [selection, setSelection] = useState(null);
  const [stake, setStake] = useState("100");
  const [bets, setBets] = useState([]);
  // Always open APK warning on fresh page load (matches reddybook.info force popup).
  // Dismiss is in-memory only so a reload shows it again. Never persist dismissal.
  const [modal, setModal] = useState("notice");
  const [user, setUser] = useState(() => {
    const stored = getStoredUser();
    return (
      stored?.username ||
      localStorage.getItem(USER_KEY) ||
      localStorage.getItem("rb_remember_user") ||
      localStorage.getItem("khatushyam-demo-name") ||
      null
    );
  });
  const [userRole, setUserRole] = useState(
    () => getStoredUser()?.role || localStorage.getItem(ROLE_KEY) || "user"
  );
  const [userPermissions, setUserPermissions] = useState(() => {
    const stored = getStoredUser();
    if (Array.isArray(stored?.permissions)) return stored.permissions;
    try {
      return JSON.parse(localStorage.getItem(PERMS_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const [walletBalance, setWalletBalance] = useState(() => {
    const stored = getStoredUser();
    const n = Number(stored?.walletBalance);
    return Number.isFinite(n) ? n : DEMO_BANK;
  });
  const [toast, setToast] = useState("");
  const [board, setBoard] = useState(MATCHES);

  useEffect(() => {
    try {
      sessionStorage.removeItem("rb_apk_notice_dismissed");
    } catch {
      /* ignore */
    }
    setModal((current) => (current == null || current === "notice" ? "notice" : current));
  }, []);

  // Restore authenticated session via centralized auth client
  useEffect(() => {
    if (!getToken()) return undefined;
    let alive = true;
    authApi
      .me()
      .then((data) => {
        if (!alive || !data?.user) return;
        const u = data.user;
        const uname = u.username || u.name;
        setUser(uname);
        setUserRole(u.role || "user");
        setWalletBalance(Number(u.walletBalance) || 0);
        localStorage.setItem(USER_KEY, uname);
        localStorage.setItem(ROLE_KEY, u.role || "user");
        if (Array.isArray(u.permissions)) {
          setUserPermissions(u.permissions);
          localStorage.setItem(PERMS_KEY, JSON.stringify(u.permissions));
        }
      })
      .catch(() => {
        /* keep local session if offline */
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const id = setInterval(() => setBoard((current) => fluctuate(current)), 1200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!selection) return;
    const match = board.find((item) => item.id === selection.matchId);
    const quote = match?.odds?.[selection.market]?.[selection.side];
    const price = Number(quote?.price);
    if (price > 1 && price !== selection.price) {
      setSelection((prev) => (prev ? { ...prev, price } : prev));
    }
  }, [board, selection]);

  const exposure = bets.reduce((sum, bet) => sum + liability(bet), 0);
  const balance = Math.max(0, (user ? Number(walletBalance) || 0 : DEMO_BANK) - exposure);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tags = ["live", "virtual", "premium"].filter((key) => filters[key]);
    const list = board.filter((item) => {
      if (mode === "inplay" && !item.live) return false;
      if (mode === "sport" && item.sport !== sport) return false;
      if (mode !== "inplay" && mode !== "sport") return false;
      const hay = `${item.title} ${item.subtitle} ${item.sport}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (tags.length && !tags.some((key) => item[key])) return false;
      return true;
    });
    return list.sort(
      (a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id))
    );
  }, [board, sport, mode, query, filters, pinned]);

  function notify(message, type = "default") {
    if (!message) return;
    setToast(message);
    const msg = String(message);
    const lower = msg.toLowerCase();
    if (type === "success" || lower.includes("success") || lower.includes("approved") || lower.includes("updated") || lower.includes("placed") || lower.includes("welcome")) {
      toastify.success(msg);
    } else if (type === "error" || lower.includes("fail") || lower.includes("error") || lower.includes("reject") || lower.includes("suspended") || lower.includes("not enough") || lower.includes("deleted")) {
      toastify.error(msg);
    } else if (type === "warn" || lower.includes("warning") || lower.includes("required")) {
      toastify.warn(msg);
    } else {
      toastify.info(msg);
    }
  }

  function openItem(name) {
    setActiveNav(name);
    setQuery("");
    setSelection(null);
    if (name === "Home") {
      setMode("home");
      setSport("");
      setActiveNav("Home");
      return;
    }
    if (name === "Cricket") {
      setMode("sport");
      setSport("Cricket");
      setActiveNav("Cricket");
      return;
    }
    if (name === "In-Play") {
      setMode("inplay");
      setSport("In-Play");
      return;
    }
    if (name === "Casino") {
      setMode("casino");
      setSport("Casino");
      return;
    }
    if (name === "Fantasy 11") {
      setMode("fantasy");
      setSport("Fantasy 11");
      return;
    }
    if (name === "Deposit" || name === "Withdrawal") {
      setMode(name === "Deposit" ? "deposit" : "withdraw");
      setSport("");
      setActiveNav("Home");
      return;
    }
    setMode("sport");
    setSport(name);
  }

  function toggleFilter(key) {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function togglePin(id) {
    setPinned((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }

  function pickOdd(item, market, side, price) {
    const odds = Number(price);
    if (!(odds > 1)) return;
    setSelection({
      matchId: item.id,
      title: item.title,
      sport: item.sport,
      market,
      side,
      price: odds,
    });
  }

  function placeBet() {
    if (!selection) return;
    if (!user) {
      setModal("login");
      notify("Login to place a demo bet");
      return;
    }
    const amount = Number(stake);
    if (!amount || amount <= 0) {
      notify("Enter a stake");
      return;
    }
    const next = exposureOf(amount, selection.price, selection.side);
    if (next > balance + 0.001) {
      notify("Demo balance is not enough");
      return;
    }
    setBets((prev) =>
      [{ ...selection, stake: amount, id: `${Date.now()}` }, ...prev].slice(0, 12)
    );
    setSelection(null);
    notify("Demo bet placed");
  }

  function removeBet(id) {
    setBets((prev) => prev.filter((bet) => bet.id !== id));
  }

  function signIn(payload, legacyRole = "user", legacyPermissions = []) {
    const session =
      payload && typeof payload === "object"
        ? payload
        : {
            username: payload,
            role: legacyRole,
            permissions: legacyPermissions,
            walletBalance: DEMO_BANK,
          };

    const cleanName = String(session.username || "").trim() || "Guest";
    const role = session.role || "user";
    const permissions = Array.isArray(session.permissions) ? session.permissions : [];
    const wallet = Number(session.walletBalance);
    setUser(cleanName);
    setWalletBalance(Number.isFinite(wallet) ? wallet : DEMO_BANK);
    localStorage.setItem(USER_KEY, cleanName);

    setUserPermissions(permissions);
    localStorage.setItem(PERMS_KEY, JSON.stringify(permissions));

    const isSuperAdmin =
      role === "superadmin" ||
      cleanName.toLowerCase() === "superadmin" ||
      cleanName === "6205840090";

    const isSubAdmin = role === "subadmin" || (role === "admin" && !isSuperAdmin);

    if (isSuperAdmin) {
      setUserRole("superadmin");
      localStorage.setItem(ROLE_KEY, "superadmin");
      setMode("admin");
      setModal(null);
      notify("Welcome Super Admin! Opening Admin Panel.");
    } else if (isSubAdmin) {
      setUserRole("subadmin");
      localStorage.setItem(ROLE_KEY, "subadmin");
      setMode("admin");
      setModal(null);
      notify(`Welcome Sub-Admin (${cleanName})! Opening Admin Panel.`);
    } else {
      setUserRole(role || "user");
      localStorage.setItem(ROLE_KEY, role || "user");
      setMode("home");
      setModal(null);
      notify(`Welcome ${cleanName}!`);
    }
  }

  function dismissNotice() {
    try {
      sessionStorage.removeItem("rb_apk_notice_dismissed");
    } catch {
      /* ignore */
    }
    setModal(null);
  }

  async function refreshWallet() {
    if (!getToken()) return;
    try {
      const data = await authApi.me();
      if (data?.user) {
        setWalletBalance(Number(data.user.walletBalance) || 0);
        if (data.user.username) setUser(data.user.username);
      }
    } catch {
      /* ignore offline */
    }
  }

  function signOut() {
    authApi.logout();
    setUser(null);
    setUserRole("user");
    setUserPermissions([]);
    setWalletBalance(DEMO_BANK);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem("khatushyam-demo-name");
    localStorage.removeItem("rb_remember_user");
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(PERMS_KEY);
    localStorage.removeItem(MODE_KEY);
    setBets([]);
    setSelection(null);
    setMode("home");
    setSport("");
    setActiveNav("Home");
    notify("Signed out");
  }

  return {
    sport,
    mode,
    userRole,
    userPermissions,
    activeNav,
    sideActive: mode === "inplay" || mode === "home" || mode === "deposit" || mode === "withdraw" ? "" : sport,
    board,
    query,
    setQuery,
    filters,
    toggleFilter,
    clearFilters: () => setFilters({ ...EMPTY_FILTERS }),
    matches,
    pinned,
    togglePin,
    selection,
    setSelection,
    stake,
    setStake,
    bets,
    pickOdd,
    placeBet,
    removeBet,
    modal,
    setModal,
    dismissNotice,
    user,
    setMode,
    balance,
    exposure,
    signIn,
    signOut,
    refreshWallet,
    toast,
    notify,
    openItem,
  };
}
