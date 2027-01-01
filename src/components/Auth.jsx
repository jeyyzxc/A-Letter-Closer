import React, { useState, useEffect, useRef } from "react";
import {
  LoaderCircle,
  Eye,
  EyeOff,
  Check,
  TriangleAlert,
} from "lucide-react";
import { api, go } from "../api/client";
import { useToast } from "./Toast";
import { Alert, useAction } from "./ui";
import "../styles/workspace.css";
import { LegalModal } from "../features/Legal";
import {
  AUTH_POLICY,
  LEGAL_VERSION,
  evaluatePassword,
  validateEmail,
  validateNewPassword,
} from "../../shared/security.mjs";

function EnvelopeWaxSeal({ className = "" }) {
  return (
    <span className={`auth-wax-seal ${className}`.trim()}>
      <svg viewBox="0 0 44 44" fill="none">
        <path
          d="M22 4.5 C28.5 3.9 35.1 7.2 37.8 12.6 C40.4 17.9 39.8 25 36.7 30.8 C33.7 36.5 27.6 39.8 21.1 39.3 C14.2 38.8 8 35.1 5.6 29.2 C3.3 23.5 4.5 16 8 10.8 C11.5 5.7 16.8 5 22 4.5 Z"
          fill="#8d2438"
          stroke="#5e1424"
          strokeWidth="1.15"
        />
        <circle
          cx="22"
          cy="22"
          r="12.2"
          fill="none"
          stroke="#581220"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <circle
          cx="22"
          cy="22"
          r="10.9"
          fill="none"
          stroke="#f7dfd6"
          strokeOpacity="0.34"
          strokeWidth="0.9"
        />
        <path
          d="M22 27.8 C22 27.8 15.8 23.7 15.8 19.9 C15.8 17.8 17.4 16.3 19.4 16.3 C20.65 16.3 21.65 17 22 18.2 C22.35 17 23.35 16.3 24.6 16.3 C26.6 16.3 28.2 17.8 28.2 19.9 C28.2 23.7 22 27.8 22 27.8 Z"
          fill="#faf0e6"
          fillOpacity="0.94"
        />
      </svg>
    </span>
  );
}

function EnvelopeUnifiedBack({ phase }) {
  const flapBehind = phase === "rising" || phase === "open";
  return (
    <>
      {/* True 2-sided 3D hinged triangular flap fused seamlessly to the envelope crease */}
      <div
        className={`env-lid-flap phase-${phase}${flapBehind ? " is-behind" : ""}`}
        aria-hidden="true"
      >
        {/* Inside lining face (visible once flipped open upward behind the letter) */}
        <div className="env-lid-face env-lid-inside">
          <svg
            className="env-lid-svg"
            viewBox="0 0 612 146"
            preserveAspectRatio="none"
            fill="none"
          >
            <defs>
              <linearGradient
                id="env-lid-in-grad"
                x1="306"
                y1="6"
                x2="306"
                y2="146"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#f2c8d1" />
                <stop offset="56%" stopColor="#e6b4bf" />
                <stop offset="100%" stopColor="#d79eab" />
              </linearGradient>
            </defs>
            <path
              d="M2 146 L2 134 C2 117 18 103 42 92 L264 16 C288 7 324 7 348 16 L570 92 C594 103 610 117 610 134 L610 146 Z"
              fill="url(#env-lid-in-grad)"
              stroke="#c9939f"
              strokeWidth="1.2"
            />
            <path
              d="M8 144 L8 134 C8 120 23 107 46 97 L266 21 C288 12 324 12 346 21 L566 97 C589 107 604 120 604 134 L604 144"
              stroke="#fbe7ec"
              strokeOpacity="0.72"
              strokeWidth="1.35"
              fill="none"
            />
          </svg>
        </div>

        {/* Outside sealed face (visible while closed across the front of the envelope) */}
        <div className="env-lid-face env-lid-outside">
          <svg
            className="env-lid-svg"
            viewBox="0 0 612 146"
            preserveAspectRatio="none"
            fill="none"
          >
            <defs>
              <linearGradient
                id="env-lid-out-grad"
                x1="306"
                y1="0"
                x2="306"
                y2="142"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#f4cbd3" />
                <stop offset="55%" stopColor="#ebb9c4" />
                <stop offset="100%" stopColor="#e2aab7" />
              </linearGradient>
              <filter
                id="env-closed-shadow"
                x="-6%"
                y="-6%"
                width="112%"
                height="124%"
              >
                <feDropShadow
                  dx="0"
                  dy="4"
                  stdDeviation="4.5"
                  floodColor="#632333"
                  floodOpacity="0.16"
                />
              </filter>
            </defs>
            <g filter="url(#env-closed-shadow)">
              <path
                d="M2 0 L2 12 C2 29 18 43 42 54 L264 130 C288 139 324 139 348 130 L570 54 C594 43 610 29 610 12 L610 0 Z"
                fill="url(#env-lid-out-grad)"
                stroke="#c9939f"
                strokeWidth="1.2"
              />
              <path
                d="M8 2 L8 12 C8 26 23 39 46 49 L266 125 C288 134 324 134 346 125 L566 49 C589 39 604 26 604 12 L604 2"
                stroke="#fdebf0"
                strokeOpacity="0.76"
                strokeWidth="1.35"
                fill="none"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Seamless matte dusty-rose recessed interior envelope wall */}
      <div className="env-back-cavity" aria-hidden="true">
        <div className="env-back-grain" />
      </div>
    </>
  );
}

function EnvelopeFrontPocket({ ready, phase, onReplay }) {
  const isOpen = phase === "open";
  const isReleasing = phase === "unfolding";
  return (
    <>
      <div className="env-front-pocket" aria-hidden="true">
        <svg
          className="env-pocket-svg"
          viewBox="0 0 612 220"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient
              id="env-wing-l"
              x1="0"
              y1="0"
              x2="264"
              y2="220"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#f0c3cc" />
              <stop offset="100%" stopColor="#e2a9b6" />
            </linearGradient>
            <linearGradient
              id="env-wing-r"
              x1="612"
              y1="0"
              x2="348"
              y2="220"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#edbcc6" />
              <stop offset="100%" stopColor="#dfa5b2" />
            </linearGradient>
            <linearGradient
              id="env-bottom-flap"
              x1="306"
              y1="82"
              x2="306"
              y2="220"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#f6cdd5" />
              <stop offset="48%" stopColor="#edbdc7" />
              <stop offset="100%" stopColor="#e3adb9" />
            </linearGradient>
            <filter
              id="env-fold-shadow"
              x="-6%"
              y="-20%"
              width="112%"
              height="140%"
            >
              <feDropShadow
                dx="0"
                dy="-2.8"
                stdDeviation="4.8"
                floodColor="#682837"
                floodOpacity="0.16"
              />
            </filter>
          </defs>

          {/* Left & right diagonal folded envelope wings */}
          <path
            d="M0 0 L0 220 L278 220 L242 114 L0 0 Z"
            fill="url(#env-wing-l)"
          />
          <path
            d="M1 1 L242 114"
            stroke="#fdeaf0"
            strokeOpacity="0.82"
            strokeWidth="1.5"
          />

          <path
            d="M612 0 L612 220 L334 220 L370 114 L612 0 Z"
            fill="url(#env-wing-r)"
          />
          <path
            d="M611 1 L370 114"
            stroke="#fbe4ea"
            strokeOpacity="0.78"
            strokeWidth="1.5"
          />

          {/* Layered trapezoidal bottom flap with soft cotton fold shadow */}
          <g filter="url(#env-fold-shadow)">
            <path
              d="M0 220 L204 98 C218 90 232 86 250 86 H362 C380 86 394 90 408 98 L612 220 Z"
              fill="url(#env-bottom-flap)"
            />
            <path
              d="M2 219 L204 98 C218 90 232 86 250 86 H362 C380 86 394 90 408 98 L610 219"
              stroke="#feEFF3"
              strokeOpacity="0.86"
              strokeWidth="1.5"
              fill="none"
            />
          </g>

          {/* Subtle outer cotton cardstock edge */}
          <path
            d="M0.6 0 V219.4 H611.4 V0"
            stroke="#c9939f"
            strokeOpacity="0.72"
            strokeWidth="1.25"
            fill="none"
          />
        </svg>

        <div className="env-pocket-grain" />
      </div>

      {/* Single persistent wax heart seal anchored right on the seam where the top flap meets the pocket */}
      <div
        className={`env-pocket-emblem${isOpen ? " is-interactive" : ""}${isReleasing ? " is-releasing" : ""}`}
        aria-hidden="true"
        onClick={onReplay}
      >
        <EnvelopeWaxSeal className={ready ? "is-ready" : ""} />
        <span className="env-deboss-script">A Letter Closer</span>
      </div>
    </>
  );
}

function AuthSubmitIcon({ register }) {
  if (register) {
    return (
      <svg
        className="auth-submit-icon is-register"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        {/* Delicate stationery ink signature baseline */}
        <path
          className="auth-ink-line"
          pathLength="1"
          d="M3.4 19.6 C6 18.4 8.4 20.2 11.6 19.2 C13.8 18.5 16 19.5 18.4 19"
          stroke="#f2d5ae"
          strokeOpacity="0.88"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Handcrafted fountain pen nib */}
        <g className="auth-pen-nib">
          <path
            d="M16.2 3.4 L20.4 7.6 L11.4 16.6 L6.4 17.8 L7.6 12.8 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d="M13.6 6 L17.8 10.2"
            stroke="#f2d5ae"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M6.8 17.4 L11.1 13.1"
            stroke="#f2d5ae"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="11.5" cy="12.7" r="1" fill="currentColor" />
        </g>
      </svg>
    );
  }
  return (
    <svg
      className="auth-submit-icon is-signin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {/* Antique heart-bow keepsake key symbolizing unlocking your private letters */}
      <g className="auth-keepsake-key">
        <g transform="rotate(-42 12 12)">
          {/* Open heart-shaped key bow */}
          <path
            d="M12 11.2 C9.6 9.5 6.8 7.9 6.8 5.8 C6.8 4.3 8 3.2 9.4 3.2 C10.5 3.2 11.4 3.9 12 4.9 C12.6 3.9 13.5 3.2 14.6 3.2 C16 3.2 17.2 4.3 17.2 5.8 C17.2 7.9 14.4 9.5 12 11.2 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Warm champagne-gold collar ring */}
          <path
            d="M10.1 12.6 H13.9"
            stroke="#f2d5ae"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Slender key shaft & finely cut teeth */}
          <path
            d="M12 11.4 V21.2 M12 17.5 H15.8 M12 20.3 H14.9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21.8 12.23c0-.72-.06-1.42-.19-2.09H12v3.96h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.52Z"
        fill="#4285F4"
      />
      <path
        d="M12 22.2c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.66 0-4.91-1.8-5.71-4.21H2.88v2.64A10.2 10.2 0 0 0 12 22.2Z"
        fill="#34A853"
      />
      <path
        d="M6.29 13.95a6.13 6.13 0 0 1 0-3.9V7.41H2.88a10.2 10.2 0 0 0 0 9.18l3.41-2.64Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.84c1.5 0 2.84.51 3.9 1.53l2.92-2.92C17.05 2.8 14.75 1.8 12 1.8A10.2 10.2 0 0 0 2.88 7.41l3.41 2.64C7.09 7.64 9.34 5.84 12 5.84Z"
        fill="#EA4335"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.5-3.91 3.79-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.42-4.92 8.42-9.94Z"
        fill="#1877F2"
      />
    </svg>
  );
}

export function Auth({ register, target, complete }) {
  const toast = useToast();
  const { busy, run, error, clearError } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [focusedField, setFocusedField] = useState(null);
  const [passwordGroupFocused, setPasswordGroupFocused] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalDoc, setLegalDoc] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [openCycle, setOpenCycle] = useState(0);
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [phase, setPhase] = useState(() =>
    prefersReduced ? "open" : "sealed",
  );

  const emailRef = useRef(null);
  const passRef = useRef(null);
  const confirmRef = useRef(null);
  const termsRef = useRef(null);
  const legalReturnFocus = useRef(null);
  const keepPasswordOpen = useRef(false);

  const title = register ? "Create account" : "Sign in";
  const subtitle = register
    ? target === "self"
      ? "Create an account to keep your personal letters private and revisit them anytime."
      : target === "someone"
        ? "Create an account to write, save, and share your letters whenever you’re ready."
        : "Create an account to start writing, personalizing, and saving your letters."
    : target === "self"
      ? "Sign in to open your private letters and continue writing."
      : target === "someone"
        ? "Sign in to start writing and share your letters whenever you’re ready."
        : target?.startsWith("preview/")
          ? "Sign in with your email to open your sealed letter."
          : target === "letters"
            ? "Sign in to open your letters and pick up right where you left off."
            : "Sign in to start a new letter or pick up right where you left off.";
  const switchTarget = !register && target === "letters" ? "create" : target;
  const switchHref =
    switchTarget && switchTarget !== "create"
      ? "#" + (register ? "login/" : "register/") + switchTarget
      : "#" + (register ? "login" : "register");
  const strength = evaluatePassword(password);
  const passwordsMatch =
    confirmPassword.length > 0 && confirmPassword === password;
  const readyToSeal = register
    ? Boolean(email.trim()) &&
      !validateEmail(email) &&
      strength.allMet &&
      passwordsMatch &&
      acceptedTerms
    : Boolean(email.trim()) && !validateEmail(email) && password.length >= 8;

  // Reset field states cleanly when toggling between Sign in & Create account
  useEffect(() => {
    setPassword("");
    setConfirmPassword("");
    setFocusedField(null);
    setPasswordGroupFocused(false);
    setAcceptedTerms(false);
    setLegalDoc(null);
    setFieldErrors({});
    setSubmitted(false);
    clearError();
    setCapsLock(false);
  }, [register]);

  // Choreographed visible center-stage opening sequence on visit, reload, switch, or bfcache restore:
  // Wait for initial paint + fonts (capped fast) so frame 1 never drops on reload, then:
  // sealed (0..240ms) -> unfolding 3D flap (240..620ms) -> rising letter (620..1100ms) -> open
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setPhase("open");
      return;
    }
    setPhase("sealed");
    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let t1 = 0;
    let t2 = 0;
    let t3 = 0;

    const startSequence = () => {
      if (cancelled) return;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          if (cancelled) return;
          t1 = setTimeout(() => setPhase("unfolding"), 240);
          t2 = setTimeout(() => setPhase("rising"), 620);
          t3 = setTimeout(() => setPhase("open"), 1100);
        });
      });
    };

    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 120)),
      ]).then(startSequence);
    } else {
      startSequence();
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [register, openCycle]);

  useEffect(() => {
    function onPageShow(e) {
      if (e.persisted) setOpenCycle((c) => c + 1);
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  function validateField(field, vals) {
    const trimmed = vals.email.trim();
    if (field === "email") {
      return validateEmail(trimmed);
    }
    if (field === "password") {
      if (!vals.password)
        return register ? "Create a password." : "Enter your password.";
      return register ? validateNewPassword(vals.password) : null;
    }
    if (field === "confirmPassword" && register) {
      if (!vals.confirmPassword) return "Confirm your password.";
      if (vals.confirmPassword !== vals.password)
        return "Passwords do not match.";
    }
    if (field === "terms" && register) {
      if (!vals.acceptedTerms) {
        return "Please agree to the Terms of Service and Privacy Policy to continue.";
      }
    }
    return null;
  }

  function handleConsentChange(checked) {
    setAcceptedTerms(checked);
    setFieldErrors((prev) => {
      if (!submitted && !prev.terms) return prev;
      return {
        ...prev,
        terms: checked
          ? null
          : "Please agree to the Terms of Service and Privacy Policy to continue.",
      };
    });
  }

  function openLegal(e, doc) {
    // Allow modifier-clicks (Ctrl/Cmd/middle click) to open the standalone route in a new tab
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    legalReturnFocus.current = e.currentTarget;
    setLegalDoc(doc);
  }

  function closeLegal() {
    setLegalDoc(null);
    requestAnimationFrame(() => legalReturnFocus.current?.focus());
  }

  function handleFieldChange(field, nextValue) {
    const nextVals = {
      email: field === "email" ? nextValue : email,
      password: field === "password" ? nextValue : password,
      confirmPassword: field === "confirmPassword" ? nextValue : confirmPassword,
    };
    if (field === "email") setEmail(nextValue);
    else if (field === "password") setPassword(nextValue);
    else if (field === "confirmPassword") setConfirmPassword(nextValue);

    setFieldErrors((prev) => {
      if (
        !submitted &&
        !prev[field] &&
        !(field === "password" && prev.confirmPassword)
      ) {
        return prev;
      }
      const next = { ...prev };
      if (submitted || prev[field]) {
        next[field] = validateField(field, nextVals);
      }
      if (
        register &&
        field === "password" &&
        (submitted || prev.confirmPassword)
      ) {
        next.confirmPassword = validateField("confirmPassword", nextVals);
      }
      return next;
    });
  }

  function handleCapsCheck(e) {
    if (typeof e.getModifierState === "function") {
      setCapsLock(e.getModifierState("CapsLock"));
    }
  }

  function handleEmailBlur() {
    setFocusedField((f) => (f === "email" ? null : f));
    if (register && (submitted || email.trim().length > 0)) {
      const nextErr = validateField("email", {
        email,
        password,
        confirmPassword,
        acceptedTerms,
      });
      setFieldErrors((prev) =>
        prev.email === nextErr ? prev : { ...prev, email: nextErr },
      );
    }
  }

  const submit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    clearError();

    const vals = { email, password, confirmPassword, acceptedTerms };
    const nextErrors = {
      email: validateField("email", vals),
      password: validateField("password", vals),
      confirmPassword: register ? validateField("confirmPassword", vals) : null,
      terms: register ? validateField("terms", vals) : null,
    };

    if (
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword ||
      nextErrors.terms
    ) {
      setFieldErrors(nextErrors);
      if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passRef.current?.focus();
      else if (nextErrors.confirmPassword) confirmRef.current?.focus();
      else termsRef.current?.focus();
      return;
    }

    setFieldErrors({});
    const trimmedEmail = email.trim();

    run(async () => {
      const payload = register
        ? {
            email: trimmedEmail,
            password,
            confirmPassword,
            acceptedTerms: true,
            termsVersion: LEGAL_VERSION,
          }
        : { email: trimmedEmail, password };
      try {
        const { owner } = await api(register ? "register" : "login", payload);
        toast.success(
          register ? "Account created!" : "Signed in successfully.",
        );
        await complete(owner);
      } catch (err) {
        if (
          typeof err?.message === "string" &&
          /username/i.test(err.message)
        ) {
          const stale = new Error(
            "The running local server is using an older version. Stop the old terminal (Ctrl+C) and restart with npm run dev or npm start.",
          );
          stale.status = err.status || 400;
          throw stale;
        }
        if (!register && err.status === 401) {
          const generic = new Error("Incorrect email or password.");
          generic.status = 401;
          throw generic;
        }
        throw err;
      }
    });
  };

  function handleSocial(provider) {
    clearError();
    run(async () => {
      const res = await api("oauth", {
        provider,
        intent: register ? "register" : "login",
      });
      if (res.authorizeUrl) {
        window.location.assign(res.authorizeUrl);
      }
    });
  }

  const showEmailHint =
    register && focusedField === "email" && !fieldErrors.email;
  const showPasswordRules =
    register &&
    (passwordGroupFocused ||
      Boolean(fieldErrors.password) ||
      (password.length > 0 && !strength.allMet));

  const emailDescribedBy =
    [
      fieldErrors.email ? "email-error" : null,
      showEmailHint ? "email-hint" : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const passwordDescribedBy =
    [
      fieldErrors.password ? "password-error" : null,
      showPasswordRules ? "password-rules" : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="auth-wrap">
      <div
        key={`${register ? "reg" : "log"}-${openCycle}`}
        className={`auth-envelope-stage stage-${phase}`}
      >
        <EnvelopeUnifiedBack phase={phase} />

        <div className="auth-letter-slot">
          <div className="auth-letter-rise">
            <form className="auth auth-letter-card" onSubmit={submit} noValidate>
              <div className="auth-letter-body">
                <h1>{register ? "Create an account" : "Welcome back"}</h1>
                <p className="auth-sub">{subtitle}</p>

                <Alert
                  error={error}
                  onDismiss={clearError}
                  className="auth-form-alert"
                />

                <fieldset disabled={busy}>
                  <div
                    className={`auth-field${fieldErrors.email ? " is-invalid" : ""}`}
                  >
                    <div
                      className={`auth-control${focusedField === "email" ? " is-focused" : ""}${email ? " has-value" : ""}`}
                    >
                      <label htmlFor="email">Email</label>
                      <div className="auth-input-box">
                        <input
                          ref={emailRef}
                          id="email"
                          name="email"
                          type="email"
                          inputMode="email"
                          required
                          value={email}
                          onFocus={() => setFocusedField("email")}
                          onBlur={handleEmailBlur}
                          onChange={(e) =>
                            handleFieldChange("email", e.target.value)
                          }
                          autoComplete="email"
                          maxLength={AUTH_POLICY.emailMax}
                          placeholder={
                            register
                              ? "e.g., juandelacruz@example.com"
                              : "Enter your email"
                          }
                          autoCapitalize="none"
                          spellCheck="false"
                          aria-invalid={Boolean(fieldErrors.email) || undefined}
                          aria-describedby={emailDescribedBy}
                        />
                      </div>
                    </div>
                    {fieldErrors.email && (
                      <p id="email-error" className="field-error">
                        {fieldErrors.email}
                      </p>
                    )}
                    {register && (
                      <div
                        className={`field-reveal${showEmailHint ? " is-open" : ""}`}
                        aria-hidden={!showEmailHint || undefined}
                      >
                        <div className="field-reveal-inner">
                          <small id="email-hint" className="field-hint">
                            Use a valid email address you can remember for
                            signing in.
                          </small>
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    className={`auth-field${fieldErrors.password ? " is-invalid" : ""}`}
                  >
                    <div
                      className={`auth-control has-eye${focusedField === "password" ? " is-focused" : ""}${password ? " has-value" : ""}`}
                      onFocus={() => setPasswordGroupFocused(true)}
                      onBlur={(e) => {
                        if (keepPasswordOpen.current) {
                          keepPasswordOpen.current = false;
                          return;
                        }
                        if (!e.currentTarget.contains(e.relatedTarget)) {
                          setPasswordGroupFocused(false);
                        }
                      }}
                    >
                      <label htmlFor="password">Password</label>
                      <div className="auth-input-box password">
                        <input
                          ref={passRef}
                          id="password"
                          type={show ? "text" : "password"}
                          required
                          name="password"
                          value={password}
                          onFocus={() => setFocusedField("password")}
                          onBlur={() =>
                            setFocusedField((f) =>
                              f === "password" ? null : f,
                            )
                          }
                          onChange={(e) =>
                            handleFieldChange("password", e.target.value)
                          }
                          onKeyUp={handleCapsCheck}
                          onKeyDown={handleCapsCheck}
                          minLength={register ? AUTH_POLICY.passwordMin : 1}
                          maxLength={AUTH_POLICY.passwordMax}
                          placeholder={
                            register
                              ? "Create a password"
                              : "Enter your password"
                          }
                          autoComplete={
                            register ? "new-password" : "current-password"
                          }
                          aria-invalid={
                            Boolean(fieldErrors.password) || undefined
                          }
                          aria-describedby={passwordDescribedBy}
                        />
                        <button
                          type="button"
                          className="eye-btn"
                          aria-label={show ? "Hide password" : "Show password"}
                          aria-pressed={show}
                          onPointerDown={() => {
                            if (passwordGroupFocused) {
                              keepPasswordOpen.current = true;
                            }
                          }}
                          onMouseDown={(e) => {
                            if (document.activeElement === passRef.current) {
                              e.preventDefault();
                            }
                          }}
                          onClick={() => {
                            keepPasswordOpen.current = false;
                            setShow(!show);
                          }}
                        >
                          {show ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>
                    {fieldErrors.password && (
                      <p id="password-error" className="field-error">
                        {fieldErrors.password}
                      </p>
                    )}
                    {capsLock && (
                      <small className="caps-warning" role="status">
                        <TriangleAlert aria-hidden="true" /> Caps Lock is on
                      </small>
                    )}

                    {register && (
                      <div
                        className={`field-reveal${showPasswordRules ? " is-open" : ""}`}
                        aria-hidden={!showPasswordRules || undefined}
                      >
                        <div className="field-reveal-inner">
                          <div
                            id="password-rules"
                            className="pw-rules"
                            aria-live="polite"
                          >
                            {password.length > 0 && (
                              <div className="pw-meter">
                                <div
                                  className="pw-meter-track"
                                  aria-hidden="true"
                                >
                                  <span
                                    className={`pw-meter-fill level-${strength.score}`}
                                    style={{ width: `${strength.score * 25}%` }}
                                  />
                                </div>
                                <span
                                  className={`strength-badge level-${strength.score}`}
                                >
                                  {strength.label}
                                </span>
                              </div>
                            )}
                            <ul className="pw-checklist">
                              <li
                                className={strength.checks.length ? "met" : ""}
                              >
                                {strength.checks.length ? (
                                  <Check aria-hidden="true" />
                                ) : (
                                  <span className="pw-dash" aria-hidden="true">
                                    –
                                  </span>
                                )}
                                At least 8 characters
                              </li>
                              <li
                                className={strength.checks.caseMix ? "met" : ""}
                              >
                                {strength.checks.caseMix ? (
                                  <Check aria-hidden="true" />
                                ) : (
                                  <span className="pw-dash" aria-hidden="true">
                                    –
                                  </span>
                                )}
                                Upper &amp; lowercase
                              </li>
                              <li
                                className={strength.checks.number ? "met" : ""}
                              >
                                {strength.checks.number ? (
                                  <Check aria-hidden="true" />
                                ) : (
                                  <span className="pw-dash" aria-hidden="true">
                                    –
                                  </span>
                                )}
                                At least one number
                              </li>
                              <li
                                className={strength.checks.symbol ? "met" : ""}
                              >
                                {strength.checks.symbol ? (
                                  <Check aria-hidden="true" />
                                ) : (
                                  <span className="pw-dash" aria-hidden="true">
                                    –
                                  </span>
                                )}
                                Special character
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {register && (
                    <div
                      className={`auth-field${fieldErrors.confirmPassword ? " is-invalid" : ""}`}
                    >
                      <div
                        className={`auth-control has-eye${focusedField === "confirmPassword" ? " is-focused" : ""}${confirmPassword ? " has-value" : ""}`}
                      >
                        <label htmlFor="confirm-password">
                          Confirm password
                        </label>
                        <div className="auth-input-box password">
                          <input
                            ref={confirmRef}
                            id="confirm-password"
                            type={showConfirm ? "text" : "password"}
                            required
                            name="confirmPassword"
                            value={confirmPassword}
                            onFocus={() => setFocusedField("confirmPassword")}
                            onBlur={() =>
                              setFocusedField((f) =>
                                f === "confirmPassword" ? null : f,
                              )
                            }
                            onChange={(e) =>
                              handleFieldChange(
                                "confirmPassword",
                                e.target.value,
                              )
                            }
                            onKeyUp={handleCapsCheck}
                            onKeyDown={handleCapsCheck}
                            minLength={AUTH_POLICY.passwordMin}
                            maxLength={AUTH_POLICY.passwordMax}
                            placeholder="Re-enter your password"
                            autoComplete="new-password"
                            aria-invalid={
                              Boolean(fieldErrors.confirmPassword) || undefined
                            }
                            aria-describedby={
                              fieldErrors.confirmPassword
                                ? "confirm-password-error"
                                : undefined
                            }
                          />
                          <button
                            type="button"
                            className="eye-btn"
                            aria-label={
                              showConfirm
                                ? "Hide confirm password"
                                : "Show confirm password"
                            }
                            aria-pressed={showConfirm}
                            onMouseDown={(e) => {
                              if (
                                document.activeElement === confirmRef.current
                              ) {
                                e.preventDefault();
                              }
                            }}
                            onClick={() => setShowConfirm(!showConfirm)}
                          >
                            {showConfirm ? <EyeOff /> : <Eye />}
                          </button>
                        </div>
                      </div>
                      {fieldErrors.confirmPassword ? (
                        <p id="confirm-password-error" className="field-error">
                          {fieldErrors.confirmPassword}
                        </p>
                      ) : passwordsMatch ? (
                        <small className="field-feedback is-ok">
                          Passwords match.
                        </small>
                      ) : null}
                    </div>
                  )}

                  {register && (
                    <div
                      className={`consent-field${fieldErrors.terms ? " is-invalid" : ""}`}
                    >
                      <div className="consent-row">
                        <input
                          ref={termsRef}
                          id="accept-terms"
                          name="acceptedTerms"
                          type="checkbox"
                          required
                          checked={acceptedTerms}
                          aria-invalid={Boolean(fieldErrors.terms) || undefined}
                          aria-describedby={
                            fieldErrors.terms ? "accept-terms-error" : undefined
                          }
                          onChange={(e) =>
                            handleConsentChange(e.target.checked)
                          }
                        />
                        <label htmlFor="accept-terms" className="consent-label">
                          I agree to the{" "}
                          <a
                            href="#terms"
                            className="legal-inline-link"
                            onClick={(e) => openLegal(e, "terms")}
                          >
                            Terms of Service
                          </a>{" "}
                          and{" "}
                          <a
                            href="#privacy"
                            className="legal-inline-link"
                            onClick={(e) => openLegal(e, "privacy")}
                          >
                            Privacy Policy
                          </a>
                          .
                        </label>
                      </div>
                      {fieldErrors.terms && (
                        <p id="accept-terms-error" className="field-error">
                          {fieldErrors.terms}
                        </p>
                      )}
                    </div>
                  )}

                  <button
                    className="primary full auth-submit"
                    type="submit"
                  >
                    {busy ? (
                      <LoaderCircle aria-hidden="true" />
                    ) : (
                      <AuthSubmitIcon register={register} />
                    )}
                    <span>{busy ? "Please wait…" : title}</span>
                  </button>
                </fieldset>

                <div className="social-divider" aria-hidden="true">
                  <span>or continue with</span>
                </div>

                <div
                  className="social-row"
                  role="group"
                  aria-label="Third-party sign in"
                >
                  <button
                    type="button"
                    className="social-icon-btn social-google"
                    aria-label="Continue with Google"
                    title="Continue with Google"
                    disabled={busy}
                    onClick={() => handleSocial("google")}
                  >
                    <GoogleIcon />
                  </button>
                  <button
                    type="button"
                    className="social-icon-btn social-facebook"
                    aria-label="Continue with Facebook"
                    title="Continue with Facebook"
                    disabled={busy}
                    onClick={() => handleSocial("facebook")}
                  >
                    <FacebookIcon />
                  </button>
                </div>

                <div className="switch">
                  {register ? "Already have an account? " : "New here? "}
                  <a href={switchHref}>
                    {register ? "Sign in" : "Create account"}
                  </a>
                </div>
              </div>
            </form>
          </div>
        </div>

        <EnvelopeFrontPocket
          ready={readyToSeal}
          phase={phase}
          onReplay={() => {
            if (phase === "open") {
              setPhase("sealed");
              setOpenCycle((c) => c + 1);
            }
          }}
        />
      </div>

      <LegalModal
        doc={legalDoc}
        onSwitch={(nextDoc) => setLegalDoc(nextDoc)}
        onClose={closeLegal}
      />
    </div>
  );
}
