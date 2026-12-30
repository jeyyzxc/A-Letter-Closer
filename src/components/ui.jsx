import React, { useState, useEffect, useRef } from "react";
import {
  Menu,
  Mail,
  X,
  LoaderCircle,
  CircleAlert,
} from "lucide-react";
import { go, isSystemError } from "../api/client";
import { useModalScrollLock } from "./scrollLock";

function LettersNavIcon() {
  return (
    <svg
      className="nav-letters-icon"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {/* Back keepsake folio flap */}
      <path
        d="M3.5 9.2 C3.5 8 4.4 7.1 5.6 7.1 H9.3 L10.8 8.8 H18.4 C19.6 8.8 20.5 9.7 20.5 10.9 V18.2 C20.5 19.4 19.6 20.3 18.4 20.3 H5.6 C4.4 20.3 3.5 19.4 3.5 18.2 Z"
        fill="#e5c8c0"
        stroke="#703d4b"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Tucked cream letter sheet peeking out on the left */}
      <g className="folio-letter-a">
        <rect
          x="5.6"
          y="4.1"
          width="9.4"
          height="9.4"
          rx="1.2"
          transform="rotate(-5 10.3 8.8)"
          fill="#fffaf2"
          stroke="#703d4b"
          strokeWidth="1.05"
        />
        <line
          x1="7.8"
          y1="7"
          x2="12.6"
          y2="6.6"
          stroke="#a86472"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>
      {/* Tucked dusty-blush card peeking out on the right */}
      <g className="folio-letter-b">
        <rect
          x="10.4"
          y="4.8"
          width="8.4"
          height="8.8"
          rx="1.2"
          transform="rotate(6 14.6 9.2)"
          fill="#f2c4cc"
          stroke="#7a3b4a"
          strokeWidth="1.05"
        />
      </g>
      {/* Front tailored cotton keepsake pocket with curved notch & burgundy heart */}
      <path
        d="M2.8 11.2 C2.8 10.4 3.4 9.8 4.2 9.8 H8.4 C9.1 9.8 9.6 10.2 10 10.7 C10.6 11.4 11.2 11.8 12 11.8 C12.8 11.8 13.4 11.4 14 10.7 C14.4 10.2 14.9 9.8 15.6 9.8 H19.8 C20.6 9.8 21.2 10.4 21.2 11.2 L20.4 18.6 C20.3 19.6 19.5 20.3 18.5 20.3 H5.5 C4.5 20.3 3.7 19.6 3.6 18.6 Z"
        fill="#faf1e4"
        stroke="#6d3544"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        className="folio-heart"
        d="M12 17.5 C12 17.5 9.6 15.9 9.6 14.5 C9.6 13.7 10.2 13.1 10.9 13.1 C11.4 13.1 11.8 13.4 12 13.9 C12.2 13.4 12.6 13.1 13.1 13.1 C13.8 13.1 14.4 13.7 14.4 14.5 C14.4 15.9 12 17.5 12 17.5 Z"
        fill="#8d2438"
      />
    </svg>
  );
}

export function WriteSomeoneIcon() {
  return (
    <svg
      className="cta-icon cta-icon-someone"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle stationery ink flourish drawn along the baseline */}
      <path
        className="cta-ink-flourish"
        pathLength="1"
        d="M3.2 19.4 C5.4 18.2 7.5 20.2 10.2 19.2 C12.2 18.4 14.2 19.6 16.4 19.2"
        stroke="#f3d6c4"
        strokeOpacity="0.82"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      {/* Handcrafted fountain pen nib */}
      <g className="cta-nib">
        <path
          d="M16.2 3.4 L20.6 7.8 L11.4 17 L6.2 18.2 L7.4 13 Z"
          fill="#fff7ee"
          fillOpacity="0.16"
          stroke="#fff7ee"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <path
          d="M13.6 6 L18 10.4"
          stroke="#ebc991"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M6.6 17.8 L11.2 13.2"
          stroke="#ebc991"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="11.6" cy="12.8" r="1.05" fill="#fff7ee" />
      </g>
    </svg>
  );
}

export function WriteMyselfIcon() {
  return (
    <svg
      className="cta-icon cta-icon-self"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {/* Matte cream folded keepsake note */}
      <g className="cta-self-card">
        <rect
          x="3"
          y="4.8"
          width="18"
          height="14.4"
          rx="2.1"
          fill="#faf1e4"
          stroke="#6d3544"
          strokeWidth="1.35"
        />
        <path
          d="M3.5 5.6 L12 12.2 L20.5 5.6"
          stroke="#c5a492"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Pressed matte burgundy wax heart seal */}
        <g className="cta-self-heart">
          <circle
            cx="12"
            cy="13.2"
            r="4.2"
            fill="#8d2438"
            stroke="#5e1424"
            strokeWidth="0.7"
          />
          <path
            d="M12 15.1 C12 15.1 9.9 13.8 9.9 12.6 C9.9 11.9 10.4 11.4 11.05 11.4 C11.48 11.4 11.82 11.65 12 12.05 C12.18 11.65 12.52 11.4 12.95 11.4 C13.6 11.4 14.1 11.9 14.1 12.6 C14.1 13.8 12 15.1 12 15.1 Z"
            fill="#fff4ea"
          />
        </g>
      </g>
    </svg>
  );
}

function AuthSealIcon({ signedIn }) {
  if (signedIn) {
    return (
      <svg
        className="nav-auth-icon is-signout"
        viewBox="0 0 22 22"
        fill="none"
        aria-hidden="true"
      >
        {/* Warm cotton-tinted open doorway threshold */}
        <path
          d="M12.2 6.4 V5.1 C12.2 4.1 11.4 3.3 10.4 3.3 H5.6 C4.4 3.3 3.4 4.3 3.4 5.5 V16.5 C3.4 17.7 4.4 18.7 5.6 18.7 H10.4 C11.4 18.7 12.2 17.9 12.2 16.9 V15.6"
          fill="var(--auth-door, #f6eae0)"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Subtle burgundy wax latch detail */}
        <circle
          cx="6.1"
          cy="11"
          r="1.2"
          fill="var(--auth-wax, #8d2438)"
        />
        {/* Clean outgoing exit arrow */}
        <g className="nav-auth-arrow">
          <path
            d="M9.8 11 H18.8 M15.4 7.6 L19 11 L15.4 14.4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  }
  return (
    <svg
      className="nav-auth-icon is-signin"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
    >
      {/* Hanging burgundy wax seal medallion */}
      <line
        x1="11"
        y1="1.2"
        x2="11"
        y2="4.4"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <g className="nav-auth-seal">
        <path
          d="M11 3.9 C13.8 3.6 16.5 5 17.6 7.3 C18.7 9.6 18.4 12.6 17.1 15 C15.7 17.3 13.3 18.6 10.6 18.4 C7.7 18.2 5.2 16.7 4.2 14.2 C3.3 11.8 3.8 8.7 5.3 6.6 C6.8 4.4 8.8 4.1 11 3.9 Z"
          fill="var(--auth-wax, #8d2438)"
          stroke="var(--auth-wax-ring, #5e1424)"
          strokeWidth="0.85"
        />
        <circle
          cx="11"
          cy="11.2"
          r="4.7"
          fill="none"
          stroke="var(--auth-mark, #faf0e6)"
          strokeOpacity="0.38"
          strokeWidth="0.75"
        />
        <path
          d="M11 13.7 C11 13.7 8.4 12 8.4 10.4 C8.4 9.5 9.1 8.8 9.9 8.8 C10.45 8.8 10.85 9.1 11 9.7 C11.15 9.1 11.55 8.8 12.1 8.8 C12.9 8.8 13.6 9.5 13.6 10.4 C13.6 12 11 13.7 11 13.7 Z"
          fill="var(--auth-mark, #faf0e6)"
          fillOpacity="0.94"
        />
      </g>
    </svg>
  );
}

export function useAction({ onSystemError } = {}) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const systemHandler = useRef(onSystemError);
  systemHandler.current = onSystemError;

  function clearError() {
    setError(null);
  }

  async function run(fn) {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      if (systemHandler.current && isSystemError(e)) {
        systemHandler.current(e.message);
      } else {
        setError(e);
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, error, clearError, run };
}

export function Alert({
  error,
  onDismiss,
  autoDismissMs = 3000,
  className = "",
}) {
  const [exiting, setExiting] = useState(false);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    setExiting(false);
    if (!error || !dismissRef.current || !autoDismissMs) return;
    const fadeDelay = Math.max(0, autoDismissMs - 220);
    const fadeTimer = setTimeout(() => setExiting(true), fadeDelay);
    const hideTimer = setTimeout(() => dismissRef.current?.(), autoDismissMs);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [error, autoDismissMs]);

  if (!error) return null;
  return (
    <div
      role="alert"
      className={`alert${onDismiss ? " has-dismiss" : ""}${exiting ? " is-exiting" : ""}${className ? " " + className : ""}`}
    >
      <CircleAlert className="alert-icon" aria-hidden="true" />
      <span className="alert-text">{error.message}</span>
      {onDismiss && (
        <button
          type="button"
          className="alert-dismiss"
          aria-label="Dismiss alert"
          onClick={onDismiss}
        >
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <p role="status" className="loading">
      <LoaderCircle /> Loading…
    </p>
  );
}

let pendingHeaderIntro = true;

export function Brand({ entering, onIntroEnd }) {
  return (
    <a className="brand" href="#">
      <img
        src="/favicon.svg"
        width="52"
        height="52"
        alt=""
        className={entering ? "brand-intro" : undefined}
        onAnimationEnd={onIntroEnd}
      />
      A Letter Closer
    </a>
  );
}
export function Header({ owner, signOut, busy }) {
  const [menu, setMenu] = useState(false);
  const [brandIntro, setBrandIntro] = useState(
    () =>
      pendingHeaderIntro &&
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [navIntro, setNavIntro] = useState(() => brandIntro);
  const toggle = useRef();
  const header = useRef();
  useEffect(() => {
    if (pendingHeaderIntro) pendingHeaderIntro = false;
    function onPageShow(e) {
      if (
        e.persisted &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setBrandIntro(false);
        setNavIntro(false);
        requestAnimationFrame(() => {
          setBrandIntro(true);
          setNavIntro(true);
        });
      }
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  useEffect(() => {
    if (!menu) return;
    function close(e) {
      if (e.key === "Escape") {
        setMenu(false);
        toggle.current.focus();
      }
      if (e.type === "pointerdown" && !header.current.contains(e.target))
        setMenu(false);
    }
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [menu]);
  return (
    <header
      className="header"
      ref={header}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
      }}
    >
      <div
        className="nav-inner"
        onClick={(e) => {
          if (e.target.closest("a")) setMenu(false);
        }}
      >
        <Brand
          entering={brandIntro}
          onIntroEnd={() => setBrandIntro(false)}
        />
        <button
          type="button"
          ref={toggle}
          className="nav-toggle"
          aria-label="Menu"
          aria-expanded={menu}
          aria-controls="nav"
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <nav id="nav" className={menu ? "expanded" : ""} aria-label="Main">
          <a
            className={`nav-letters${navIntro ? " nav-intro-1" : ""}`}
            href={owner ? "#letters" : "#login/letters"}
          >
            <LettersNavIcon />
            <span className="nav-letters-label">My Letters</span>
          </a>
          <button
            className={`nav-auth${navIntro ? " nav-intro-2" : ""}`}
            disabled={busy}
            onAnimationEnd={() => setNavIntro(false)}
            onClick={() => {
              setMenu(false);
              owner ? signOut() : go("login");
            }}
          >
            <AuthSealIcon signedIn={Boolean(owner)} />
            <span>{owner ? "Sign out" : "Sign in"}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

function FooterSealCrest() {
  return (
    <span className="footer-crest" aria-hidden="true">
      <svg viewBox="0 0 28 28" fill="none">
        <path
          d="M14 2.4 C17.6 2 21.1 3.7 23 6.6 C25 9.6 25.3 13.7 23.8 17.3 C22.3 20.9 19.1 23.8 15.1 24.6 C10.9 25.4 6.6 23.7 4.2 20.2 C2 16.9 1.9 12.3 3.6 8.5 C5.4 4.7 9.3 2.8 14 2.4 Z"
          fill="#8c263a"
          stroke="#5f1625"
          strokeWidth="0.95"
        />
        <circle
          cx="13.9"
          cy="13.7"
          r="7.4"
          stroke="#fff4ea"
          strokeOpacity="0.34"
          strokeWidth="0.8"
        />
        <path
          d="M13.9 17.1 C13.9 17.1 10.6 15 10.6 13 C10.6 11.9 11.45 11.1 12.45 11.1 C13.1 11.1 13.6 11.45 13.9 12.05 C14.2 11.45 14.7 11.1 15.35 11.1 C16.35 11.1 17.2 11.9 17.2 13 C17.2 15 13.9 17.1 13.9 17.1 Z"
          fill="#fff5ec"
        />
      </svg>
    </span>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-divider" aria-hidden="true">
        <FooterSealCrest />
      </div>

      <div className="footer-inner">
        <a className="footer-brand" href="#">
          <img src="/favicon.svg" width="32" height="32" alt="" />
          <span>A Letter Closer</span>
        </a>
        <p className="footer-motto">
          For the hearts you love, including your own.
        </p>

        <span className="footer-rule" aria-hidden="true" />

        <nav className="footer-links" aria-label="Legal">
          <a href="#terms">Terms of Service</a>
          <span className="footer-sep" aria-hidden="true">
            ·
          </span>
          <a href="#privacy">Privacy Policy</a>
        </nav>

        <p className="footer-copy">© 2026 A Letter Closer</p>
      </div>
    </footer>
  );
}

export function Confirm({
  title,
  children,
  confirm,
  cancel,
  accept,
  danger = false,
}) {
  const dialog = useRef();
  useModalScrollLock(true);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-info"
      onCancel={cancel}
    >
      <h2 id="confirm-title">{title}</h2>
      <p id="confirm-info">{children}</p>
      <div className="row">
        <button autoFocus onClick={cancel}>
          Cancel
        </button>
        <button className={danger ? "danger" : "primary"} onClick={accept}>
          {confirm}
        </button>
      </div>
    </dialog>
  );
}

export function Unavailable({ error, shared, retry }) {
  return (
    <section className="empty">
      <Mail className="feature-icon" />
      <h1>
        {error.status === 404
          ? shared
            ? "This link is unavailable"
            : "Letter unavailable"
          : "Something went wrong"}
      </h1>
      <p role="alert">{error.message}</p>
      <div className="row">
        {error.status !== 404 && retry && (
          <button onClick={retry}>Try again</button>
        )}
        <a
          className="button primary"
          href={shared || error.status !== 404 ? "#" : "#letters"}
        >
          {shared || error.status !== 404 ? "Return home" : "My Letters"}
        </a>
      </div>
    </section>
  );
}
