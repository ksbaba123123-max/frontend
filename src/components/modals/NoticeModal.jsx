import { useEffect } from "react";
import "./notice.css";

const NOTICE_POSTER = "/assets/apk-download-poster.webp";

export default function NoticeModal({ onClose, onApk }) {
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

  function handlePosterClick(event) {
    event.preventDefault();
    if (onApk) onApk();
  }

  return (
    <div className="notice-overlay" onClick={onClose}>
      <div
        className="notice-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Important notice"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="notice-x" onClick={onClose} aria-label="Close">
          <span aria-hidden="true">×</span>
        </button>
        <a
          className="notice-poster-link"
          href="#download-apk"
          onClick={handlePosterClick}
        >
          <img
            className="notice-poster"
            src={NOTICE_POSTER}
            alt="Stop risking — download official APK once and use forever"
            width={500}
            height={700}
            decoding="async"
          />
        </a>
      </div>
    </div>
  );
}
