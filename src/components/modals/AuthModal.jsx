import { useEffect, useState } from "react";
import { ApiClientError, authApi } from "../../api";
import "./login.css";

const REMEMBER_KEY = "rb_remember_user";
const LOGIN_SLIDES = [
  "/assets/log_one.png",
  "/assets/log_three.png",
  "/assets/log_four.png",
];

function errMessage(error, fallback) {
  if (error instanceof ApiClientError) return error.message || fallback;
  if (error?.message) return error.message;
  return fallback;
}

export default function AuthModal({ mode, onClose, onSwitch, onSubmit, onNotify }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true);
  const [mobileValue, setMobileValue] = useState("");
  const [otpValue, setOtpValue] = useState("");
  const [otpNotice, setOtpNotice] = useState("");
  const [timer, setTimer] = useState(0);
  const [slide, setSlide] = useState(0);
  const [waHref, setWaHref] = useState(
    `https://api.whatsapp.com/send?text=${encodeURIComponent("Hello ReddyBook Support")}`
  );

  const [loginStep, setLoginStep] = useState(1);
  const [loginUserKey, setLoginUserKey] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginMaskedMobile, setLoginMaskedMobile] = useState("");

  const isLogin = mode === "login";
  const isForgot = mode === "forgot";
  const isSignup = mode === "signup";
  const remembered = localStorage.getItem(REMEMBER_KEY) || "";

  useEffect(() => {
    setLoginStep(1);
    setError("");
    setOtpNotice("");
    setOtpValue("");
    setBusy(false);
  }, [mode]);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  useEffect(() => {
    const interval = setInterval(() => setSlide((s) => (s + 1) % LOGIN_SLIDES.length), 3500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => {
    let alive = true;
    authApi
      .whatsappConfig()
      .then((cfg) => {
        if (!alive || !cfg?.number) return;
        const text = encodeURIComponent(cfg.message || cfg.defaultMessage || "Hello ReddyBook Support");
        setWaHref(`https://wa.me/${String(cfg.number).replace(/\D/g, "")}?text=${text}`);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  function finishSession(user, extras = {}) {
    const username = user?.username || extras.username || "Guest";
    if (remember) localStorage.setItem(REMEMBER_KEY, username);
    onSubmit({
      username,
      role: user?.role || extras.role || "user",
      permissions: user?.permissions || extras.permissions || [],
      walletBalance: Number(user?.walletBalance ?? extras.walletBalance ?? 0),
      mobile: user?.mobile || extras.mobile || "",
    });
  }

  async function handleSendOtp(identifier, purpose = "verification") {
    setError("");
    const targetMobile = String(identifier || mobileValue).replace(/\D/g, "");
    if (targetMobile.length < 10) {
      setError("Enter a 10-digit mobile number to receive OTP.");
      return;
    }
    setBusy(true);
    try {
      const data = await authApi.sendOtp({ mobile: targetMobile, purpose });
      const otp = data?.otp || "1234";
      setOtpValue(otp);
      setOtpNotice(data?.defaultOtpNotice || `OTP sent! Default OTP: ${otp}`);
      setTimer(30);
    } catch {
      setOtpNotice("Default OTP: 1234 active");
      setOtpValue("1234");
      setTimer(30);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const username = String(data.get("username") || loginUserKey).trim();
    const mobile = String(data.get("mobile") || mobileValue).trim();
    const identifier = String(data.get("identifier") || "").trim();
    const otp = String(data.get("otp") || otpValue).trim();
    const password = String(data.get("password") || loginPassword);
    const newPassword = String(data.get("newPassword") || "");
    const referral = String(data.get("referral") || "").trim();

    if (isForgot) {
      if (!identifier) {
        setError("Please enter your username, email or mobile number.");
        return;
      }
      if (!otp || otp.length < 4) {
        setError("Please enter the 4-digit OTP. (Default: 1234)");
        return;
      }
      if (newPassword.length < 4) {
        setError("New password must be at least 4 characters.");
        return;
      }
      setBusy(true);
      try {
        await authApi.resetPassword({ identifier, otp, newPassword });
        onNotify("Password reset successfully! Please log in.");
        onSwitch("login");
      } catch (error) {
        setError(errMessage(error, "Failed to reset password."));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (isLogin) {
      if (loginStep === 1) {
        if (!username) {
          setError("Please enter your username or mobile number.");
          return;
        }
        if (password.length < 4) {
          setError("Use a password of at least 4 characters.");
          return;
        }
        setBusy(true);
        try {
          const result = await authApi.login({ username, password });
          if (result?.requiresOtp) {
            setLoginUserKey(username);
            setLoginPassword(password);
            setLoginMaskedMobile(result.maskedMobile || result.mobile || "");
            setOtpValue(result.otp || "1234");
            setOtpNotice(result.otpNotice || "Credentials verified! Default OTP: 1234 active");
            setTimer(30);
            setLoginStep(2);
            return;
          }
          if (result?.token && result?.user) {
            finishSession(result.user, { username });
            return;
          }
          setError("Unexpected login response.");
        } catch (error) {
          setError(errMessage(error, "Invalid credentials."));
        } finally {
          setBusy(false);
        }
        return;
      }

      if (loginStep === 2) {
        if (!otp || otp.length < 4) {
          setError("Please enter 4-digit OTP. (Default: 1234)");
          return;
        }
        setBusy(true);
        try {
          const result = await authApi.login({
            username: loginUserKey,
            password: loginPassword,
            otp,
          });
          if (result?.token && result?.user) {
            finishSession(result.user, { username: loginUserKey });
            return;
          }
          setError("Unexpected login response.");
        } catch (error) {
          setError(errMessage(error, "Invalid OTP. (Default OTP: 1234)"));
        } finally {
          setBusy(false);
        }
      }
      return;
    }

    if (isSignup) {
      if (!username || username.length < 3) {
        setError("Username must be at least 3 characters.");
        return;
      }
      const cleanMobile = mobile.replace(/\D/g, "");
      if (cleanMobile.length < 10) {
        setError("Enter a 10 digit mobile number.");
        return;
      }
      if (!otp || otp.length < 4) {
        setError("Please enter the 4-digit OTP. (Default: 1234)");
        return;
      }
      if (password.length < 4) {
        setError("Use a password of at least 4 characters.");
        return;
      }
      setBusy(true);
      try {
        const result = await authApi.register({
          username,
          mobile: cleanMobile,
          password,
          otp,
          name: username,
          referralCode: referral || undefined,
        });
        finishSession(result.user, { username });
      } catch (error) {
        setError(errMessage(error, "Registration failed."));
      } finally {
        setBusy(false);
      }
    }
  }

  async function shareApk() {
    const url = window.location.origin;
    if (navigator.share) {
      try {
        await navigator.share({ title: "ReddyBook APK", url, text: "Download ReddyBook APK" });
      } catch {
        /* closed */
      }
      return;
    }
    onNotify(url);
  }

  function demoLogin() {
    onSubmit({
      username: "Demo",
      role: "user",
      permissions: [],
      walletBalance: 10000,
    });
  }

  const title = isLogin
    ? loginStep === 2
      ? "Login Verification"
      : "Login Now"
    : isSignup
      ? "Sign Up"
      : "Reset Password";

  return (
    <div className="login-overlay" onClick={onClose}>
      <div
        className="login-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="login-x" onClick={onClose} aria-label="Close">
          ×
        </button>

        <div className="login-dialog-inner">
          <div className="login-carousel" aria-hidden="true">
            <img src={LOGIN_SLIDES[slide]} alt="" />
          </div>

          <div>
            <div className="login-sec">
              <h2>{title}</h2>
              <form className="login-form" onSubmit={submit}>
                {isLogin && loginStep === 1 && (
                  <>
                    <label className="field">
                      Username / Mobile Number
                      <input
                        name="username"
                        autoFocus
                        autoComplete="username"
                        defaultValue={remembered}
                      />
                    </label>
                    <label className="field">
                      Password
                      <input name="password" type="password" autoComplete="current-password" />
                    </label>
                    <label className="login-check">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
                      />
                      Remember Me?
                    </label>
                    <button type="button" className="login-forgot" onClick={() => onSwitch("forgot")}>
                      Forgot Password/Username?
                    </button>
                  </>
                )}

                {isLogin && loginStep === 2 && (
                  <>
                    <p className="login-notice">
                      Logging in as <b>{loginUserKey}</b>
                      {loginMaskedMobile ? ` · OTP sent to ${loginMaskedMobile}` : ""}
                    </p>
                    <label className="field">
                      OTP Code
                      <div className="login-otp-row">
                        <input
                          name="otp"
                          value={otpValue}
                          onChange={(e) => setOtpValue(e.target.value)}
                          autoFocus
                          inputMode="numeric"
                          maxLength={4}
                        />
                        <button
                          type="button"
                          onClick={() => handleSendOtp(loginMaskedMobile || loginUserKey, "login")}
                          disabled={timer > 0 || busy}
                        >
                          {timer > 0 ? `${timer}s` : "Resend"}
                        </button>
                      </div>
                      {otpNotice ? <span className="login-notice">{otpNotice}</span> : null}
                    </label>
                    <button
                      type="button"
                      className="login-forgot"
                      onClick={() => {
                        setLoginStep(1);
                        setError("");
                      }}
                    >
                      ← Back to credentials
                    </button>
                  </>
                )}

                {isSignup && (
                  <>
                    <label className="field">
                      Username
                      <input name="username" autoFocus autoComplete="username" required />
                    </label>
                    <label className="field">
                      Mobile Number
                      <input
                        name="mobile"
                        value={mobileValue}
                        onChange={(e) => setMobileValue(e.target.value)}
                        inputMode="numeric"
                        autoComplete="tel"
                        required
                      />
                    </label>
                    <label className="field">
                      Password
                      <input name="password" type="password" autoComplete="new-password" />
                    </label>
                    <label className="field">
                      Referral Code (optional)
                      <input name="referral" autoComplete="off" />
                    </label>
                    <label className="field">
                      OTP
                      <div className="login-otp-row">
                        <input
                          name="otp"
                          value={otpValue}
                          onChange={(e) => setOtpValue(e.target.value)}
                          inputMode="numeric"
                          maxLength={4}
                        />
                        <button
                          type="button"
                          onClick={() => handleSendOtp(mobileValue, "verification")}
                          disabled={timer > 0 || busy}
                        >
                          {timer > 0 ? `${timer}s` : "GET OTP"}
                        </button>
                      </div>
                      {otpNotice ? <span className="login-notice">{otpNotice}</span> : null}
                    </label>
                  </>
                )}

                {isForgot && (
                  <>
                    <label className="field">
                      Username / Mobile Number
                      <input
                        name="identifier"
                        value={mobileValue}
                        onChange={(e) => setMobileValue(e.target.value)}
                        autoFocus
                      />
                    </label>
                    <label className="field">
                      OTP
                      <div className="login-otp-row">
                        <input
                          name="otp"
                          value={otpValue}
                          onChange={(e) => setOtpValue(e.target.value)}
                          inputMode="numeric"
                          maxLength={4}
                        />
                        <button
                          type="button"
                          onClick={() => handleSendOtp(mobileValue, "reset")}
                          disabled={timer > 0 || busy}
                        >
                          {timer > 0 ? `${timer}s` : "GET OTP"}
                        </button>
                      </div>
                      {otpNotice ? <span className="login-notice">{otpNotice}</span> : null}
                    </label>
                    <label className="field">
                      New Password
                      <input name="newPassword" type="password" autoComplete="new-password" />
                    </label>
                  </>
                )}

                {error ? <p className="login-error">{error}</p> : null}

                <button type="submit" className="btn-login-white" disabled={busy}>
                  {busy
                    ? "PLEASE WAIT..."
                    : isLogin
                      ? loginStep === 2
                        ? "VERIFY & LOGIN"
                        : "Log In"
                      : isSignup
                        ? "Sign Up"
                        : "Reset Password"}
                </button>

                {isLogin && loginStep === 1 && (
                  <button type="button" className="btn-login-white" onClick={demoLogin}>
                    Login with Demo ID
                  </button>
                )}

                {isSignup && (
                  <button type="button" className="login-forgot" onClick={() => onSwitch("login")}>
                    Already have account? Log In
                  </button>
                )}
                {isForgot && (
                  <button type="button" className="login-forgot" onClick={() => onSwitch("login")}>
                    Remember your password? Log In
                  </button>
                )}
              </form>

              <p className="login-copy">
                Powered by <button type="button">reddybook</button>
              </p>
            </div>

            <p className="login-panel-contact">
              For Panel Contact:{" "}
              <a href="mailto:masterb2badmin@gmail.com">masterb2badmin@gmail.com</a>
            </p>
            <hr className="login-hr" />

            <div className="login-actions">
              <button
                type="button"
                className="btn-apk"
                onClick={() => onNotify("This demo has no APK to download.")}
              >
                🤖 Download .Apk
              </button>
              <a className="btn-wa" href={waHref} target="_blank" rel="noreferrer">
                CONTACT ON WHATSAPP ›
              </a>
              <button type="button" className="btn-share-apk" onClick={shareApk}>
                SHARE THIS APK TO FRIEND
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
