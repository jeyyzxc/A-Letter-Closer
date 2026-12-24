import React, { useState, useEffect, useRef } from "react";
import {
  Menu,
  X,
  MailOpen,
  ArrowRight,
  LoaderCircle,
  Eye,
  EyeOff,
  CircleAlert,
  Lock,
} from "lucide-react";
import { api, go } from "../api/client";
import { HangingLetters } from "./HangingLetters";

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
        <rect
          x="2.2"
          y="5.2"
          width="12.6"
          height="11.6"
          rx="1.7"
          fill="var(--auth-paper, #f7ecdd)"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M2.6 6.2 L8.5 10.8 L14.4 6.2"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g className="nav-auth-arrow">
          <path
            d="M12.2 11 H19.2 M16.6 8.3 L19.4 11 L16.6 13.7"
            stroke="currentColor"
            strokeWidth="1.45"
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

export function useAction() {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  async function run(fn) {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
export function Alert({ error }) {
  if (!error) return null;
  return (
    <div role="alert" className="alert">
      <CircleAlert aria-hidden="true" />
      <span>{error.message}</span>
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
              owner ? signOut() : go("login/letters");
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

export function Confirm({
  title,
  children,
  confirm,
  cancel,
  accept,
  danger = false,
}) {
  const dialog = useRef();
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

export function Auth({ register, target, complete }) {
  const { busy, run, error } = useAction();
  const [show, setShow] = useState(false);
  const writing = ["self", "someone"].includes(target);
  const title = register ? "Create account" : "Sign in";
  const submit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      const { owner } = await api(register ? "register" : "login", data);
      await complete(owner);
    });
  };
  return (
    <div className="auth-wrap">
      <div className="auth-art">
        <HangingLetters compact />
        <p>
          For the hearts you love, <em>including your own.</em>
        </p>
      </div>
      <form className="sheet auth" onSubmit={submit}>
        <MailOpen className="feature-icon" aria-hidden="true" />
        <h1>{register ? "Create an account" : "Welcome back"}</h1>
        <p>
          {writing
            ? target === "self"
              ? "Keep your letter to yourself private and come back to it whenever you like."
              : "Save your draft as you write. You decide when to share your letter."
            : "Sign in to read your letters and pick up where you left off."}
        </p>
        <fieldset disabled={busy}>
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="name"
            required
            autoComplete="username"
            pattern="[a-zA-Z0-9_\-]{3,32}"
            maxLength={32}
            minLength={3}
            placeholder="Your username"
            autoCapitalize="none"
            spellCheck="false"
          />
          {register && (
            <small>3–32 letters, digits, hyphens or underscores</small>
          )}
          <label htmlFor="password">Password</label>
          <div className="password">
            <input
              id="password"
              type={show ? "text" : "password"}
              required
              name="password"
              minLength={10}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
              placeholder={
                register ? "At least 10 characters" : "Your password"
              }
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {register && (
            <small>
              Keep your login details safe. There’s no password reset.
            </small>
          )}
          <Alert error={error} />
          <button className="primary full">
            {busy ? "Please wait…" : title} <ArrowRight />
          </button>
        </fieldset>
        <div className="switch">
          {register ? "Already have an account? " : "New here? "}
          <a href={"#" + (register ? "login/" : "register/") + target}>
            {register ? "Sign in" : "Create account"}
          </a>
        </div>
        <div className="privacy-note">
          <Lock /> Your letters are private by default.
        </div>
      </form>
    </div>
  );
}
