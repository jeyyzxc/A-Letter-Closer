import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { X } from "lucide-react";

const ToastContext = createContext({
  success: () => {},
  error: () => {},
  dismiss: () => {},
  isVisible: () => false,
});

const DEFAULT_DURATION_MS = 2000;
const EXIT_DURATION_MS = 190;
const MAX_VISIBLE_TOASTS = 3;
const SWIPE_DISMISS_PX = 84;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function inferMotif(type, message) {
  if (type === "error") return "undelivered";
  const text = message.toLowerCase();
  if (text.includes("copied") || text.includes("shareable") || text.includes("link ready")) {
    return "postmark";
  }
  if (text.includes("signed in") || text.includes("drafts") || text.includes("revoked")) {
    return "opened";
  }
  if (text.includes("signed out") || text.includes("deleted")) {
    return "cleared";
  }
  return "sealed";
}

function StationeryMotif({ motif }) {
  if (motif === "undelivered") {
    return (
      <svg
        className="toast-motif-svg"
        viewBox="0 0 36 28"
        fill="none"
        aria-hidden="true"
      >
        {/* Cream envelope that could not be delivered */}
        <rect
          x="2.2"
          y="4.4"
          width="26.4"
          height="18.2"
          rx="2"
          fill="#fff6f2"
          stroke="#4d1421"
          strokeWidth="1.2"
        />
        <path
          d="M2.9 5.4 L15.4 14.6 L27.9 5.4"
          stroke="#b85b6d"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Crisp warm-gold/crimson postal return badge */}
        <circle
          cx="27.6"
          cy="19.6"
          r="5.6"
          fill="#fff5ee"
          stroke="#7e1d32"
          strokeWidth="1.35"
        />
        <path
          d="M25.6 17.6 L29.6 21.6 M29.6 17.6 L25.6 21.6"
          stroke="#8e1f35"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (motif === "opened") {
    return (
      <svg
        className="toast-motif-svg"
        viewBox="0 0 36 28"
        fill="none"
        aria-hidden="true"
      >
        {/* Opened blush-lined envelope */}
        <path
          d="M4.2 11.4 L18 3.2 L31.8 11.4 V23.6 C31.8 24.4 31.1 25 30.3 25 H5.7 C4.9 25 4.2 24.4 4.2 23.6 Z"
          fill="#eebfc7"
          stroke="#2f101a"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        {/* Cream letter sheet rising gently from inside */}
        <rect
          x="8.6"
          y="6"
          width="18.8"
          height="13.8"
          rx="1.3"
          fill="#fffbf5"
          stroke="#5f2737"
          strokeWidth="1.05"
        />
        <line
          x1="12"
          y1="10.2"
          x2="22"
          y2="10.2"
          stroke="#8d3f52"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <line
          x1="12"
          y1="13.5"
          x2="23.8"
          y2="13.5"
          stroke="#c8a99e"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* Front warm ivory envelope pocket */}
        <path
          d="M4.2 11.6 L15.2 19.2 C16.8 20.3 19.2 20.3 20.8 19.2 L31.8 11.6 V23.6 C31.8 24.4 31.1 25 30.3 25 H5.7 C4.9 25 4.2 24.4 4.2 23.6 Z"
          fill="#faf0e2"
          stroke="#2f101a"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (motif === "postmark") {
    return (
      <svg
        className="toast-motif-svg"
        viewBox="0 0 36 28"
        fill="none"
        aria-hidden="true"
      >
        {/* Postage stamp card */}
        <rect
          x="2.8"
          y="3.4"
          width="18.4"
          height="21.2"
          rx="1.8"
          fill="#fffbf5"
          stroke="#2f101a"
          strokeWidth="1.15"
        />
        <rect
          x="5.3"
          y="5.9"
          width="13.4"
          height="16.2"
          rx="1"
          fill="#f6e3da"
          stroke="#cca599"
          strokeWidth="0.95"
        />
        {/* Pressed burgundy heart inside stamp */}
        <path
          d="M12 16.9 C12 16.9 8.5 14.7 8.5 12.6 C8.5 11.55 9.35 10.8 10.3 10.8 C11.05 10.8 11.65 11.2 12 11.85 C12.35 11.2 12.95 10.8 13.7 10.8 C14.65 10.8 15.5 11.55 15.5 12.6 C15.5 14.7 12 16.9 12 16.9 Z"
          fill="#8d2438"
        />
        {/* Crisp cream wavy postal cancellation lines */}
        <path
          d="M21.4 9.2 C23.8 7.8 26.2 10.6 28.6 9.2 C30.4 8.2 32 9 33.4 9.7"
          stroke="#f1d5c8"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M21.4 13.8 C23.8 12.4 26.2 15.2 28.6 13.8 C30.4 12.8 32 13.6 33.4 14.3"
          stroke="#f1d5c8"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M21.4 18.4 C23.8 17 26.2 19.8 28.6 18.4 C30.4 17.4 32 18.2 33.4 18.9"
          stroke="#f1d5c8"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (motif === "cleared") {
    return (
      <svg
        className="toast-motif-svg"
        viewBox="0 0 36 28"
        fill="none"
        aria-hidden="true"
      >
        {/* Soft blush sheet tucked quietly behind */}
        <rect
          x="5.6"
          y="4.8"
          width="18.6"
          height="18.8"
          rx="1.6"
          transform="rotate(-5 14.9 14.2)"
          fill="#eebfc7"
          stroke="#2f101a"
          strokeWidth="1.05"
        />
        {/* Clean folded ivory stationery note */}
        <path
          d="M10.4 3.8 H24.4 L29 8.4 V22.8 C29 23.5 28.4 24.1 27.7 24.1 H10.4 C9.7 24.1 9.1 23.5 9.1 22.8 V5.1 C9.1 4.4 9.7 3.8 10.4 3.8 Z"
          fill="#fffbf5"
          stroke="#2f101a"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M24.2 4 V8.5 H28.8"
          stroke="#7b4252"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <line
          x1="13"
          y1="13"
          x2="24.8"
          y2="13"
          stroke="#c5a49a"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <line
          x1="13"
          y1="16.8"
          x2="21.4"
          y2="16.8"
          stroke="#c5a49a"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Default "sealed": classic cream cotton envelope closed with a burgundy heart wax seal
  return (
    <svg
      className="toast-motif-svg"
      viewBox="0 0 36 28"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2.8"
        y="4.6"
        width="30.4"
        height="19"
        rx="2"
        fill="#fffaf2"
        stroke="#2f101a"
        strokeWidth="1.2"
      />
      <path
        d="M3.5 22.7 L13.4 14.5 M32.5 22.7 L22.6 14.5"
        stroke="#d5b8ac"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <path
        d="M3.5 5.5 L18 15.8 L32.5 5.5"
        fill="#f5e6d8"
        stroke="#5d2938"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Pressed burgundy heart wax seal */}
      <circle
        cx="18"
        cy="15.4"
        r="4.5"
        fill="#9a253b"
        stroke="#571221"
        strokeWidth="0.75"
      />
      <path
        d="M18 17.5 C18 17.5 15.7 16.05 15.7 14.75 C15.7 14.05 16.25 13.5 16.92 13.5 C17.4 13.5 17.78 13.78 18 14.22 C18.22 13.78 18.6 13.5 19.08 13.5 C19.75 13.5 20.3 14.05 20.3 14.75 C20.3 16.05 18 17.5 18 17.5 Z"
        fill="#fff7f0"
      />
    </svg>
  );
}

function ToastItem({ item, onPause, onResume, onDismiss }) {
  const isError = item.type === "error";
  const ActionIcon = item.action?.icon;
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const pointerStart = useRef(null);
  const card = useRef(null);

  function dismiss() {
    if (card.current?.contains(document.activeElement)) {
      item.returnFocus?.current?.focus({ preventScroll: true });
    }
    onDismiss(item.id);
  }

  function resumeIfIdle() {
    const el = card.current;
    if (!el || el.contains(document.activeElement) || pointerStart.current?.active) return;
    if (window.matchMedia("(hover: hover)").matches && el.matches(":hover")) return;
    onResume(item.id);
  }

  function handlePointerDown(e) {
    if (e.button > 0 || e.target.closest("button")) return;
    pointerStart.current = { x: e.clientX, y: e.clientY, active: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMove(e) {
    const start = pointerStart.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.active) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        pointerStart.current = null;
        return;
      }
      start.active = true;
      setDragging(true);
      onPause(item.id);
    }
    setDragX(dx);
  }

  function finishDrag(e) {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start?.active) return;
    const dx = e.clientX - start.x;
    setDragging(false);
    if (Math.abs(dx) >= SWIPE_DISMISS_PX) {
      dismiss();
    } else {
      setDragX(0);
      resumeIfIdle();
    }
  }

  const dragStyle =
    dragging || dragX !== 0
      ? {
          transform: `translate3d(${dragX}px, 0, 0)`,
          opacity: Math.max(0.24, 1 - Math.abs(dragX) / 185),
        }
      : undefined;

  return (
    <div
      ref={card}
      className={[
        "toast-card",
        `toast-${item.type}`,
        item.stationery ? "toast-stationery" : "",
        item.paused || dragging ? "is-paused" : "",
        item.leaving ? "is-leaving" : "",
        dragging ? "is-dragging" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      inert={item.leaving}
      style={dragStyle}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onPause(item.id);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") resumeIfIdle();
      }}
      onFocus={() => onPause(item.id)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) resumeIfIdle();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") dismiss();
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={() => {
        pointerStart.current = null;
        if (dragging) {
          setDragging(false);
          setDragX(0);
          resumeIfIdle();
        }
      }}
    >
      <span className="toast-icon" aria-hidden="true">
        <StationeryMotif motif={item.motif} />
      </span>
      <span className="toast-rule" aria-hidden="true" />
      <span className="toast-text">
        <span className="toast-title">{item.message}</span>
        {item.detail && <span className="toast-detail">{item.detail}</span>}
      </span>
      {item.action && (
        <button
          type="button"
          className="toast-action"
          aria-description={item.action.description}
          autoFocus={item.action.autoFocus}
          onClick={() => {
            item.action.onClick?.();
            dismiss();
          }}
        >
          {ActionIcon && <ActionIcon aria-hidden="true" />}
          <span>{item.action.label}</span>
        </button>
      )}
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss notification"
        onClick={dismiss}
      >
        <X aria-hidden="true" />
      </button>
      {item.stationery && item.action && (
        <span
          aria-hidden="true"
          className="toast-time"
          style={{ animationDuration: `${item.duration}ms` }}
        />
      )}
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const exitTimers = useRef(new Map());
  const meta = useRef(new Map());
  const nextId = useRef(1);

  const clearItemTimers = useCallback((id) => {
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
    const e = exitTimers.current.get(id);
    if (e) {
      clearTimeout(e);
      exitTimers.current.delete(id);
    }
  }, []);

  const removeNow = useCallback(
    (id) => {
      clearItemTimers(id);
      meta.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearItemTimers],
  );

  const dismiss = useCallback(
    (id) => {
      const t = timers.current.get(id);
      if (t) {
        clearTimeout(t);
        timers.current.delete(id);
      }
      if (prefersReducedMotion()) {
        removeNow(id);
        return;
      }
      setToasts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, leaving: true } : item)),
      );
      if (!exitTimers.current.has(id)) {
        const et = setTimeout(() => removeNow(id), EXIT_DURATION_MS);
        exitTimers.current.set(id, et);
      }
    },
    [removeNow],
  );

  const schedule = useCallback(
    (id, waitMs) => {
      const existing = timers.current.get(id);
      if (existing) clearTimeout(existing);
      const safeWait = Math.max(350, waitMs);
      meta.current.set(id, { remaining: safeWait, startedAt: Date.now() });
      const timer = setTimeout(() => {
        timers.current.delete(id);
        dismiss(id);
      }, safeWait);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  const pause = useCallback((id) => {
    const timer = timers.current.get(id);
    if (!timer) return;
    clearTimeout(timer);
    timers.current.delete(id);
    const info = meta.current.get(id);
    if (info) {
      const elapsed = Date.now() - info.startedAt;
      meta.current.set(id, {
        remaining: Math.max(500, info.remaining - elapsed),
        startedAt: Date.now(),
      });
    }
    setToasts((prev) =>
      prev.map((item) =>
        item.id === id && !item.paused ? { ...item, paused: true } : item,
      ),
    );
  }, []);

  const resume = useCallback(
    (id) => {
      const info = meta.current.get(id);
      setToasts((prev) => {
        const target = prev.find((item) => item.id === id);
        if (!target || target.leaving) return prev;
        schedule(id, info?.remaining ?? target.duration);
        return prev.map((item) =>
          item.id === id && item.paused ? { ...item, paused: false } : item,
        );
      });
    },
    [schedule],
  );

  const push = useCallback(
    (type, message, options = DEFAULT_DURATION_MS) => {
      const clean = String(message || "").trim();
      if (!clean) return;
      const opts = typeof options === "number" ? { duration: options } : options;
      const action = opts?.action;
      const duration = opts?.duration ?? (action ? 6000 : DEFAULT_DURATION_MS);
      const motif = inferMotif(type, clean);
      const id = nextId.current++;

      setToasts((prev) => {
        const duplicate = prev.find(
          (item) =>
            !item.leaving &&
            item.type === type &&
            item.message === clean &&
            !action &&
            !item.action,
        );
        if (duplicate) {
          schedule(duplicate.id, duration);
          return prev.map((item) =>
            item.id === duplicate.id ? { ...item, paused: false } : item,
          );
        }
        schedule(id, duration);
        // A reset and its restoration occupy the same notification slot.
        const remaining = opts?.stationery
          ? prev.filter((item) => {
              if (!item.stationery) return true;
              clearItemTimers(item.id);
              meta.current.delete(item.id);
              return false;
            })
          : prev;
        const updated = [
          ...remaining,
          {
            id,
            type,
            motif,
            message: clean,
            action,
            stationery: opts?.stationery,
            detail: opts?.detail,
            returnFocus: opts?.returnFocus,
            duration,
            paused: false,
            leaving: false,
          },
        ];
        if (updated.length > MAX_VISIBLE_TOASTS) {
          const evicted = updated.shift();
          if (evicted) {
            clearItemTimers(evicted.id);
            meta.current.delete(evicted.id);
          }
        }
        return updated;
      });
      return id;
    },
    [schedule, clearItemTimers],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    const activeExits = exitTimers.current;
    const activeMeta = meta.current;
    return () => {
      for (const timer of activeTimers.values()) clearTimeout(timer);
      for (const timer of activeExits.values()) clearTimeout(timer);
      activeTimers.clear();
      activeExits.clear();
      activeMeta.clear();
    };
  }, []);

  const value = useMemo(
    () => ({
      success: (message, duration) => push("success", message, duration),
      error: (message, duration) => push("error", message, duration),
      dismiss,
      isVisible: (id) => toasts.some((item) => item.id === id && !item.leaving),
    }),
    [push, dismiss, toasts],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          className="toast-viewport"
          aria-label="Notifications"
          role="region"
        >
          {toasts.map((item) => (
            <ToastItem
              key={item.id}
              item={item}
              onPause={pause}
              onResume={resume}
              onDismiss={dismiss}
            />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
