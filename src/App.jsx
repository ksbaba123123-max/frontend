import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import useExchange from "./hooks/useExchange";
import { SPORTS } from "./data/sports";
import TopBar from "./components/header/TopBar";
import SearchBar from "./components/header/SearchBar";
import MainNav from "./components/nav/MainNav";
import SideNav from "./components/sidebar/SideNav";
import MarketPanel from "./components/market/MarketPanel";
import BetSlip from "./components/slip/BetSlip";
import AuthModal from "./components/modals/AuthModal";
import NoticeModal from "./components/modals/NoticeModal";
import RulesModal from "./components/modals/RulesModal";
import HomeView from "./components/home/HomeView";
import HomePromo from "./components/home/HomePromo";
import LiveTicker from "./components/home/LiveTicker";
import HorseView from "./components/horse/HorseView";
import CasinoView from "./components/views/CasinoView";
import FantasyView from "./components/views/FantasyView";
import CashBar from "./components/wallet/CashBar";
import DepositView from "./components/wallet/DepositView";
import WithdrawView from "./components/wallet/WithdrawView";
import SuperAdminPanel from "./components/admin/SuperAdminPanel";
import WhatsAppButton from "./components/common/WhatsAppButton";

export default function App() {
  const ex = useExchange();
  const showBoard = ex.mode === "sport" || ex.mode === "inplay";
  const horse = ex.mode === "sport" && ex.sport === "Horse Racing";

  if (ex.mode === "admin") {
    return (
      <div className="admin-root">
        <SuperAdminPanel
          onBack={() => ex.openItem("Home")}
          onLogout={ex.signOut}
          onNotify={ex.notify}
          currentUserRole={ex.userRole}
          userPermissions={ex.userPermissions}
          currentUsername={ex.user}
        />
        {ex.modal === "notice" && (
          <NoticeModal
            onClose={ex.dismissNotice}
            onApk={() => ex.notify("This demo has no APK to download.")}
          />
        )}
        <ToastContainer position="top-right" autoClose={3000} theme="colored" />
      </div>
    );
  }

  return (
    <div className={ex.mode === "home" ? "app home" : "app"}>
      <header className="site-header">
        <TopBar
          onRules={() => ex.setModal("rules")}
          onLogin={() => ex.setModal("login")}
          onSignup={() => ex.setModal("signup")}
          onHome={() => ex.openItem("Home")}
          user={ex.user}
          userRole={ex.userRole}
          onAdmin={() => ex.setMode("admin")}
          balance={ex.balance}
          exposure={ex.exposure}
          onDeposit={() => ex.openItem("Deposit")}
          onWithdraw={() => ex.openItem("Withdrawal")}
          onLogout={ex.signOut}
          onNotify={ex.notify}
        />
        <LiveTicker matches={ex.board} onOpen={ex.openItem} />
        <SearchBar query={ex.query} onQuery={ex.setQuery} />
      </header>
      {ex.user && (
        <CashBar
          mode={ex.mode}
          onDeposit={() => ex.openItem("Deposit")}
          onWithdraw={() => ex.openItem("Withdrawal")}
        />
      )}
      <MainNav active={ex.activeNav} onSelect={ex.openItem} />
      <div className="body">
        <SideNav items={SPORTS} active={ex.sideActive} onSelect={ex.openItem} />
        <main className="main">
          {showBoard && !horse && (
            <>
              {ex.mode === "inplay" && <HomePromo onOpen={ex.openItem} />}
              <MarketPanel
                title={ex.mode === "inplay" ? "In-Play" : ex.sport}
                matches={ex.matches}
                filters={ex.filters}
                onToggle={ex.toggleFilter}
                onClear={ex.clearFilters}
                selection={ex.selection}
                onPick={ex.pickOdd}
                pinned={ex.pinned}
                onPin={ex.togglePin}
                onInfo={() => ex.notify("Live book view is a demo")}
              />
            </>
          )}
          {ex.mode === "home" && (
            <HomeView
              matches={ex.board}
              query={ex.query}
              selection={ex.selection}
              onPick={ex.pickOdd}
              onOpen={ex.openItem}
            />
          )}
          {horse && (
            <HorseView
              query={ex.query}
              selection={ex.selection}
              onPick={ex.pickOdd}
            />
          )}
          {ex.mode === "deposit" && (
            <DepositView
              onBack={() => ex.openItem("Home")}
              onNotify={ex.notify}
              user={ex.user}
              onBalanceRefresh={ex.refreshWallet}
            />
          )}
          {ex.mode === "withdraw" && (
            <WithdrawView
              onBack={() => ex.openItem("Home")}
              onNotify={ex.notify}
              user={ex.user}
              onBalanceRefresh={ex.refreshWallet}
            />
          )}
          {ex.mode === "casino" && <CasinoView query={ex.query} />}
          {ex.mode === "fantasy" && (
            <FantasyView query={ex.query} onJoin={ex.notify} />
          )}
        </main>
        <BetSlip
          selection={ex.selection}
          stake={ex.stake}
          onStake={ex.setStake}
          onPlace={ex.placeBet}
          onClear={() => ex.setSelection(null)}
          bets={ex.bets}
          onRemove={ex.removeBet}
          balance={ex.balance}
        />
      </div>
      {ex.modal === "rules" && <RulesModal onClose={() => ex.setModal(null)} />}
      {ex.modal === "notice" && (
        <NoticeModal
          onClose={ex.dismissNotice}
          onApk={() => ex.notify("This demo has no APK to download.")}
        />
      )}
      {(ex.modal === "login" || ex.modal === "signup" || ex.modal === "forgot") && (
        <AuthModal
          key={ex.modal}
          mode={ex.modal}
          onClose={() => ex.setModal(null)}
          onSwitch={ex.setModal}
          onSubmit={ex.signIn}
          onNotify={ex.notify}
        />
      )}
      {/* Floating WhatsApp Support Button (Visible only after Login) */}
      {ex.user && <WhatsAppButton />}
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
    </div>
  );
}
