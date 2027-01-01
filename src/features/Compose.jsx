import React, { useState, useRef, useEffect } from "react";
import { flushSync } from "react-dom";
import {
  Check,
  ChevronDown,
  Clock3,
  CloudCheck,
  CircleAlert,
  LoaderCircle,
  Lock,
  Link2,
  ArrowRight,
  PenLine,
  Pencil,
  Undo2,
  Type,
  X,
  Trash2,
  Copy,
  BookHeart,
  CalendarDays,
  Stamp,
  Gift,
  MailOpen,
  Eye,
  QrCode,
  Download,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import {
  CalendarReminderActions,
  Schedule,
  TimeCapsule,
  showDate,
  useLiveCountdown,
} from "./Schedule";
import {
  formatCountdown,
  formatSealedDateTime,
  parseLocalDateTime,
} from "../utils/calendarReminder";
import { signMarks, signStyles } from "../../shared/catalog.mjs";
import {
  blankLetter,
  counterTone,
  limits,
  MIN_MESSAGE_CHARS,
  sanitizeMultiLine,
  sanitizeSingleLine,
  truncateCodeUnits,
  unfinished,
} from "../../shared/model.mjs";
import {
  api,
  go,
  draftWriter,
  flush,
  hasUnsaved,
  trackTransfer,
  uploadMedia,
} from "../api/client";
import { Alert, Confirm, useAction } from "../components/ui";
import { useToast } from "../components/Toast";
import { Paper, Stationery } from "./Stationery";
import { Extras, Keepsakes } from "./Extras";
import { Opening, TestOpening } from "./Opening";
import {
  DEFAULT_QR_CARD,
  QrKeepsakeCard,
  QrPersonalizationModal,
  buildQrFilename,
  downloadQrKeepsakePng,
  renderQrKeepsakeBlob,
} from "./media/QrKeepsakeCard";
import { normalizeQrCard } from "../../shared/gifts.mjs";
import {
  CursiveSignature,
  Envelope,
  FountainPenArt,
  HandwrittenSignature,
  SignMark,
} from "../components/Art";

const routes = ["write", "style", "extras", "opening", "preview"];
const stages = [
  { name: "Letter", route: "write", icon: PenLine },
  { name: "Stationery", shortName: "Style", route: "style", icon: Stamp },
  { name: "Gifts & media", shortName: "Gifts", route: "extras", icon: Gift },
  { name: "Opening", route: "opening", icon: MailOpen },
  { name: "Preview", route: "preview", icon: Eye },
];

// Preserves the last validated step across route remounts so the connecting string
// animates smoothly forward or backward only after a real transition succeeds.
let lastProgress = { id: null, step: 0, ts: 0 };

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );
}

function Progress({
  step,
  draftId = null,
  saved,
  retry,
  navigate,
  ready = true,
}) {
  const [motion] = useState(() => {
    const recent = Date.now() - lastProgress.ts < 8000;
    const sameFlow =
      recent &&
      lastProgress.id !== null &&
      (lastProgress.id === draftId ||
        (lastProgress.id === "__create__" && draftId && draftId !== "__create__"));
    const fromStep =
      sameFlow && !prefersReducedMotion() && lastProgress.step !== step
        ? lastProgress.step
        : step;
    return { fromStep, dir: step > fromStep ? 1 : step < fromStep ? -1 : 0 };
  });

  const [visualStep, setVisualStep] = useState(motion.fromStep);
  const [animDir, setAnimDir] = useState(motion.dir);
  const [animOrigin, setAnimOrigin] = useState(motion.fromStep);
  const prevPropStepRef = useRef(step);

  useEffect(() => {
    if (draftId) {
      lastProgress = { id: draftId, step, ts: Date.now() };
    }
  }, [draftId, step]);

  // Animate on mount after a validated route change (two rAFs guarantee the
  // starting scaleX state paints before transitioning to the target step).
  useEffect(() => {
    if (motion.fromStep === step) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setVisualStep(step);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [motion.fromStep, step]);

  // Also support in-place step changes if Progress stays mounted.
  useEffect(() => {
    const prev = prevPropStepRef.current;
    if (prev === step) return;
    prevPropStepRef.current = step;
    if (prefersReducedMotion()) {
      setAnimDir(0);
      setAnimOrigin(step);
      setVisualStep(step);
      return;
    }
    setAnimOrigin(prev);
    setAnimDir(step > prev ? 1 : -1);
    setVisualStep(step);
  }, [step]);

  const SaveIcon =
    saved === "Saved"
      ? CloudCheck
      : saved === "Unsaved"
        ? CircleAlert
        : LoaderCircle;

  return (
    <div className="trail">
      <nav className="stepper-nav" aria-label="Letter progress">
        <ol className="stepper-list">
          {stages.map((stage, i) => {
            const done = i < step;
            const active = i === step;
            const locked = !ready && i > 0;
            const drawn = i < visualStep;
            const StepIcon = stage.icon;

            // Gentle sequential stagger when spanning multiple segments at once
            let delayMs = 0;
            if (animDir > 0 && i >= animOrigin && i < step) {
              delayMs = (i - animOrigin) * 120;
            } else if (animDir < 0 && i >= step && i < animOrigin) {
              delayMs = (animOrigin - 1 - i) * 90;
            }
            const arriving =
              animDir > 0 && active && visualStep === step && animOrigin < step;

            return (
              <li
                key={stage.name}
                className={[
                  "stepper-item",
                  done ? "is-done" : "",
                  active ? "is-active" : "",
                  !done && !active ? "is-upcoming" : "",
                  locked ? "is-locked" : "",
                  arriving ? "is-arriving" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={active ? "step" : undefined}
              >
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label={"Go to " + stage.name}
                  disabled={active || locked}
                  onClick={() => navigate(stage.route)}
                >
                  <span className="stepper-node" aria-hidden="true">
                    {done ? (
                      <Check
                        className="stepper-icon is-check"
                        strokeWidth={2.35}
                      />
                    ) : (
                      <StepIcon
                        className="stepper-icon"
                        strokeWidth={active ? 1.95 : 1.65}
                      />
                    )}
                  </span>
                  <span className="stepper-label">
                    {stage.shortName && (
                      <span className="stepper-short">{stage.shortName}</span>
                    )}
                    <span className={stage.shortName ? "stepper-full" : undefined}>
                      {stage.name}
                    </span>
                  </span>
                </button>
                {i < stages.length - 1 && (
                  <span className="stepper-rail" aria-hidden="true">
                    <span className="stepper-rail-track" />
                    <span
                      className={`stepper-rail-fill${drawn ? " is-drawn" : ""}${animDir < 0 ? " is-retracting" : ""}`}
                      style={
                        delayMs
                          ? { transitionDelay: `${delayMs}ms` }
                          : undefined
                      }
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      {saved && (
        <div className="save-state">
          <span role="status">
            <SaveIcon />
            {saved}
          </span>
          {saved === "Unsaved" && (
            <button type="button" className="text-link" onClick={retry}>
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}
const letterDate = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});
const numFmt = new Intl.NumberFormat("en-US");

function InlineCounter({
  len,
  max,
  show,
  className = "field-meter",
  suffix = "",
}) {
  const tone = show ? counterTone(len, max) : null;
  if (!tone) return null;
  return (
    <span
      className={`${className} is-${tone}`}
      aria-live={tone === "limit" ? "polite" : undefined}
    >
      {numFmt.format(len)} / {numFmt.format(max)}
      {suffix}
    </span>
  );
}

function preventSingleLineEnter(e) {
  if (e.key === "Enter") e.preventDefault();
}

function handleCleanPaste(
  e,
  currentVal,
  max,
  singleLine,
  applyValue,
  afterCursor,
) {
  const raw = e.clipboardData?.getData("text/plain");
  if (typeof raw !== "string") return;
  e.preventDefault();
  const el = e.currentTarget;
  const start =
    typeof el.selectionStart === "number"
      ? el.selectionStart
      : currentVal.length;
  const end =
    typeof el.selectionEnd === "number" ? el.selectionEnd : currentVal.length;
  const before = currentVal.slice(0, start);
  const after = currentVal.slice(end);
  const cleaned = singleLine
    ? sanitizeSingleLine(raw, max)
    : sanitizeMultiLine(raw, max);
  const budget = Math.max(0, max - before.length - after.length);
  const inserted = truncateCodeUnits(cleaned, budget);
  const next = before + inserted + after;
  const nextCaret = before.length + inserted.length;
  applyValue(next, el);
  requestAnimationFrame(() => {
    if (document.activeElement === el) {
      el.setSelectionRange?.(nextCaret, nextCaret);
    }
    afterCursor?.(el);
  });
}

const activeSignStyles = signStyles.filter((style) => style !== "None");
const activeSignMarks = signMarks.filter((mark) => mark !== "None");

const SALUTATION_PREFIXES = ["Dear ", "Dearest ", "My dear ", "Hi ", "For "];

function salutationPresets(self, toName) {
  if (self) {
    return [
      "Dear me,",
      "Dear future me,",
      "A note to myself,",
      "Hey you,",
      "For later,",
    ];
  }
  const clean = toName.trim();
  const who = clean || "you";
  return [
    `Dear ${who},`,
    `Dearest ${who},`,
    `My dear ${who},`,
    `Hi ${who},`,
    `For ${who},`,
    "To my favorite person,",
  ];
}

function bodyPresets(self) {
  if (self) {
    return [
      "I want to remember how today felt before it slips past.",
      "Take a quiet minute to breathe and look back at how far you have come.",
      "Things do not have to be figured out all at once.",
      "Writing this so I do not forget what mattered right now.",
    ];
  }
  return [
    "I kept thinking about you today and wanted to write.",
    "It has been a while, and I just wanted to check in on you.",
    "I never say this enough, so I wanted to put it down on paper.",
    "Something small happened earlier that made me smile and think of you.",
    "Thank you for being steady and kind when it matters most.",
  ];
}

function closingPresets(self) {
  if (self) {
    return [
      "Be gentle with yourself,",
      "With kindness,",
      "Rooting for you,",
      "Keep going,",
      "Always,",
    ];
  }
  return [
    "Warmly,",
    "With love,",
    "Always yours,",
    "Yours truly,",
    "Thinking of you,",
    "Take good care,",
  ];
}

function syncGreetingWithRecipient(prevTo, nextTo, currentGreeting) {
  const cur = (currentGreeting || "").trim();
  const oldName = (prevTo || "").trim();
  const newName = (nextTo || "").trim();
  if (!cur) {
    return newName ? truncateCodeUnits(`Dear ${newName},`, limits.greeting) : "";
  }
  for (const prefix of SALUTATION_PREFIXES) {
    if (
      (oldName && cur === truncateCodeUnits(`${prefix}${oldName},`, limits.greeting)) ||
      cur === `${prefix}you,`
    ) {
      return newName
        ? truncateCodeUnits(`${prefix}${newName},`, limits.greeting)
        : "";
    }
  }
  return null;
}

const MIRROR_STYLES = [
  "boxSizing",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "fontVariant",
  "letterSpacing",
  "wordSpacing",
  "textTransform",
  "lineHeight",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "textAlign",
  "textIndent",
  "direction",
  "tabSize",
];

function measureCaretInSheet(inputEl, sheetEl, mirrorRef) {
  if (!inputEl || !sheetEl) return null;
  const sheetRect = sheetEl.getBoundingClientRect();
  const elRect = inputEl.getBoundingClientRect();
  if (!sheetRect.width || !elRect.width) return null;

  let mirror = mirrorRef.current;
  if (!mirror) {
    mirror = document.createElement("div");
    mirror.setAttribute("aria-hidden", "true");
    mirror.style.position = "fixed";
    mirror.style.top = "-9999px";
    mirror.style.left = "-9999px";
    mirror.style.visibility = "hidden";
    mirror.style.pointerEvents = "none";
    mirror.style.overflow = "hidden";
    document.body.appendChild(mirror);
    mirrorRef.current = mirror;
  }

  const cs = getComputedStyle(inputEl);
  for (const prop of MIRROR_STYLES) mirror.style[prop] = cs[prop];
  // Use clientWidth (content + padding, excluding any vertical scrollbar or borders)
  // so line wrapping inside the mirror matches scrollable <textarea> fields pixel-for-pixel.
  mirror.style.boxSizing = "border-box";
  mirror.style.width = `${inputEl.clientWidth}px`;
  mirror.style.borderTopWidth = "0px";
  mirror.style.borderRightWidth = "0px";
  mirror.style.borderBottomWidth = "0px";
  mirror.style.borderLeftWidth = "0px";
  const isTextarea = inputEl.tagName === "TEXTAREA";
  mirror.style.whiteSpace = isTextarea ? "pre-wrap" : "pre";
  mirror.style.wordWrap = isTextarea ? "break-word" : "normal";
  mirror.style.overflowWrap = isTextarea ? "break-word" : "normal";

  const pos =
    document.activeElement === inputEl &&
    typeof inputEl.selectionStart === "number"
      ? inputEl.selectionStart
      : inputEl.value.length;
  mirror.textContent = inputEl.value.slice(0, pos);
  const probe = document.createElement("span");
  probe.textContent = "\u200b";
  mirror.appendChild(probe);

  const borderL = parseFloat(cs.borderLeftWidth) || 0;
  const borderT = parseFloat(cs.borderTopWidth) || 0;
  const lineH =
    probe.offsetHeight ||
    parseFloat(cs.lineHeight) ||
    parseFloat(cs.fontSize) * 1.3;
  const rawX =
    elRect.left -
    sheetRect.left +
    borderL +
    probe.offsetLeft -
    inputEl.scrollLeft;
  const rawY =
    elRect.top -
    sheetRect.top +
    borderT +
    probe.offsetTop -
    inputEl.scrollTop +
    lineH * 0.96;

  const padX = Math.min(26, sheetRect.width * 0.08);
  const minY = Math.max(28, elRect.top - sheetRect.top + 12);
  const maxY = Math.min(sheetRect.height - 16, elRect.bottom - sheetRect.top + 6);
  return {
    x: +Math.max(padX, Math.min(sheetRect.width - 14, rawX + 12)).toFixed(1),
    y: +Math.max(minY, Math.min(maxY, rawY)).toFixed(1),
  };
}

function measureElementTipInSheet(targetEl, sheetEl) {
  if (!targetEl || !sheetEl) return null;
  const sheetRect = sheetEl.getBoundingClientRect();
  const rect = targetEl.getBoundingClientRect();
  if (!sheetRect.width || !rect.width) return null;
  return {
    x: +Math.max(
      26,
      Math.min(sheetRect.width - 14, rect.right - sheetRect.left + 14),
    ).toFixed(1),
    y: +Math.max(
      34,
      Math.min(sheetRect.height - 16, rect.bottom - sheetRect.top - 2),
    ).toFixed(1),
  };
}

function PinSetter({ value = "", error = null, onChange, pinRefs }) {
  const digits = [0, 1, 2, 3].map((i) => value[i] || "");
  const count = digits.filter(Boolean).length;

  function commit(nextArr) {
    onChange(nextArr.join(""));
  }

  function handleDigit(idx, raw) {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[idx] = "";
      commit(next);
      return;
    }
    const next = [...digits];
    for (let k = 0; k < clean.length && idx + k < 4; k++) {
      next[idx + k] = clean[k];
    }
    commit(next);
    const focusIdx = Math.min(3, idx + clean.length);
    if (idx + clean.length <= 3)
      pinRefs[focusIdx].current?.focus({ preventScroll: true });
  }

  function handleKeyDown(idx, e) {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      const next = [...digits];
      next[idx - 1] = "";
      commit(next);
      pinRefs[idx - 1].current?.focus({ preventScroll: true });
    } else if (e.key === "ArrowLeft" && idx > 0) {
      pinRefs[idx - 1].current?.focus({ preventScroll: true });
    } else if (e.key === "ArrowRight" && idx < 3) {
      pinRefs[idx + 1].current?.focus({ preventScroll: true });
    }
  }

  function handlePaste(e) {
    const pasted = (e.clipboardData?.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    pinRefs[Math.min(3, pasted.length)].current?.focus({ preventScroll: true });
  }

  return (
    <div className={`ps-pin-setter${error ? " is-invalid" : ""}`}>
      <span className="ps-pin-setter-label">4-digit PIN</span>
      <div
        className="ps-pin-boxes"
        role="group"
        aria-label="Set 4-digit PIN"
        onPaste={handlePaste}
      >
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={pinRefs[i]}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            autoComplete="off"
            className="ps-pin-digit"
            aria-label={`Set PIN digit ${i + 1}`}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "letter-ps-pin-error" : undefined}
            value={digit}
            onChange={(e) => handleDigit(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
          />
        ))}
      </div>
      <span
        className={`ps-pin-progress${count === 4 ? " is-complete" : ""}`}
        aria-live="polite"
      >
        {count === 4 ? "PIN ready" : `${count} / 4 digits`}
      </span>
      {error && (
        <p id="letter-ps-pin-error" className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TrayHeader({
  title,
  controls,
  expanded,
  onToggle,
  icon: Icon,
  label,
  description,
  feedback,
  tone,
  onAction,
}) {
  const toggle = useRef(null);
  const [acted, setActed] = useState(false);
  const available = Boolean(onAction);

  useEffect(() => {
    if (!acted) return;
    if (available) {
      setActed(false);
      return;
    }
    const timer = setTimeout(() => setActed(false), 1600);
    return () => clearTimeout(timer);
  }, [acted, available]);

  function apply(event) {
    // The action disappears after use. Keep keyboard focus in the section.
    if (event.currentTarget.matches(":focus-visible")) {
      toggle.current?.focus({ preventScroll: true });
    }
    onAction();
    setActed(true);
  }

  return (
    <div className="tray-section-head">
      <h2 className="tray-heading">
        <button
          ref={toggle}
          type="button"
          className="tray-section-toggle"
          aria-expanded={expanded}
          aria-controls={expanded ? controls : undefined}
          onClick={onToggle}
        >
          <span>{title}</span>
          <ChevronDown
            className={`tray-chevron${expanded ? " is-open" : ""}`}
            aria-hidden="true"
          />
        </button>
      </h2>
      {available && (
        <button
          type="button"
          className={`tray-action${tone ? ` is-${tone}` : ""}`}
          aria-description={description}
          onClick={apply}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </button>
      )}
      <span className="tray-result" role="status">
        {acted && !available && (
          <>
            <Check aria-hidden="true" />
            {feedback}
          </>
        )}
      </span>
    </div>
  );
}

function Editor({ d, change, submit, headerExtra = null }) {
  const self = d.kind === "self";
  // Bottom-left counter tracks strictly the Main Letter Body characters (never P.S., To, From, Salutation, Closing, Signature, or placeholders)
  const bodyValue = d.message || "";
  const bodyTone = counterTone(bodyValue.length, limits.message);
  const trimmedBodyLen = bodyValue.trim().length;
  const charsNeeded = Math.max(0, MIN_MESSAGE_CHARS - trimmedBodyLen);
  const isBodyShort = trimmedBodyLen > 0 && charsNeeded > 0;
  const [fieldErrors, setFieldErrors] = useState({});
  const [focusedField, setFocusedField] = useState(null);
  const showMinHint =
    isBodyShort || (focusedField === "message" && trimmedBodyLen === 0);
  const [presetTab, setPresetTab] = useState("Salutation");
  const [ghostBody, setGhostBody] = useState("");
  const [phraseUndo, setPhraseUndo] = useState(null);
  const [openTools, setOpenTools] = useState({
    phrases: true,
    signature: true,
    marks: true,
  });
  const [psOpen, setPsOpen] = useState(() =>
    Boolean(
      (d.ps || "").trim() &&
        d.psMode === "pin" &&
        !/^\d{4}$/.test(d.psPin || ""),
    ),
  );

  const sheetRef = useRef(null);
  const toRef = useRef(null);
  const senderRef = useRef(null);
  const greetingRef = useRef(null);
  const message = useRef(null);
  const ghostRef = useRef(null);
  const signatureRef = useRef(null);
  const inlineSignRef = useRef(null);
  const signTextRef = useRef(null);
  const psRef = useRef(null);
  const psPinRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const phraseInsertingRef = useRef(false);
  const signPreviewRef = useRef(null);
  const mirrorRef = useRef(null);

  // Lightweight rAF physics pen refs (zero React re-renders during 60fps glide)
  const penLayerRef = useRef(null);
  const penBodyRef = useRef(null);
  const penDotRef = useRef(null);
  const activeFieldRef = useRef(null);
  const blurTimerRef = useRef(null);
  const rafRef = useRef(0);
  const penPhysRef = useRef({
    ready: false,
    mode: "idle", // "idle" | "poised" | "writing"
    curX: 0,
    curY: 0,
    targetX: 0,
    targetY: 0,
    curRot: 11,
    curLift: 0,
    curOpacity: 0,
    phase: 0,
    strokeEnergy: 0,
    writingUntil: 0,
    carriageStart: 0,
    carriageUntil: 0,
    lastFrame: 0,
  });

  const salutations = salutationPresets(self, d.to);
  const bodyLines = bodyPresets(self);
  const closings = closingPresets(self);
  const hasHandSign = Array.isArray(d.handSign) && d.handSign.length > 0;
  const hasMark = Boolean(d.signMark && d.signMark !== "None");
  const hasPS = Boolean(d.ps && d.ps.trim());
  const psMode = d.psMode === "pin" ? "pin" : "scratch";
  const psPin = d.psPin || "";
  const activeStyle =
    d.signStyle && d.signStyle !== "None" ? d.signStyle : "None";
  const activeStyleSlug =
    activeStyle !== "None"
      ? activeStyle.toLowerCase().replace(/\s+/g, "-")
      : "plain";
  // Signature pulls exclusively from the Signature input field (never from From)
  const signTextTrim = (d.signText || "").trim();
  const specimenLabel = signTextTrim || "Signature";
  const ghostSep = d.message && !/\s$/.test(d.message) ? " " : "";

  const restCoords = () => {
    const sheet = sheetRef.current;
    if (!sheet) return { x: 420, y: 520 };
    const w = sheet.clientWidth;
    const h = sheet.clientHeight;
    return {
      x: Math.max(42, Math.round(w - Math.min(92, Math.max(70, w * 0.16)))),
      y: Math.max(120, Math.round(h - 16)),
    };
  };

  const applyPenDOM = (p, dx = 0, dy = 0, rot = p.curRot, opacity = p.curOpacity) => {
    const layer = penLayerRef.current;
    const body = penBodyRef.current;
    const dot = penDotRef.current;
    if (!layer || !body) return;
    const xStr = `${p.curX.toFixed(1)}px`;
    const yStr = `${p.curY.toFixed(1)}px`;
    layer.style.transform = `translate3d(${xStr}, ${yStr}, 0)`;
    layer.style.opacity = String(opacity);
    layer.style.setProperty("--pen-x", xStr);
    layer.style.setProperty("--pen-y", yStr);
    layer.dataset.penX = p.curX.toFixed(1);
    layer.dataset.penY = p.curY.toFixed(1);
    layer.dataset.penMode = p.mode;
    body.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    if (dot) {
      const showDot = p.mode === "writing" && p.strokeEnergy > 0.15;
      dot.style.opacity = showDot ? (0.72 * p.strokeEnergy).toFixed(2) : "0";
      dot.style.transform = showDot ? "scale(1)" : "scale(0.4)";
    }
  };

  const isReducedMotion = () =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

  const parkStaticReducedPen = () => {
    const coords = restCoords();
    const p = penPhysRef.current;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (!coords) return;
    p.curX = coords.x;
    p.curY = coords.y;
    p.targetX = coords.x;
    p.targetY = coords.y;
    p.ready = true;
    p.mode = "static-reduced";
    p.strokeEnergy = 0;
    p.curRot = 11;
    p.curOpacity = 0.48;
    applyPenDOM(p, 0, 0, 11, 0.48);
    if (penLayerRef.current) {
      penLayerRef.current.dataset.penTargetX = coords.x.toFixed(1);
      penLayerRef.current.dataset.penTargetY = coords.y.toFixed(1);
      penLayerRef.current.dataset.penMode = "static-reduced";
    }
  };

  const stepPen = (now) => {
    const p = penPhysRef.current;
    if (isReducedMotion()) {
      parkStaticReducedPen();
      return;
    }

    const dt = p.lastFrame ? Math.min(0.05, (now - p.lastFrame) / 1000) : 0.016;
    p.lastFrame = now;

    if (p.mode === "writing" && now >= p.writingUntil) {
      p.mode = "poised";
    }

    const posRate = p.mode === "writing" ? 24 : p.mode === "poised" ? 13 : 8.5;
    const posAlpha = 1 - Math.exp(-posRate * dt);
    p.curX += (p.targetX - p.curX) * posAlpha;
    p.curY += (p.targetY - p.curY) * posAlpha;

    const targetEnergy = p.mode === "writing" ? 1 : 0;
    p.strokeEnergy += (targetEnergy - p.strokeEnergy) * (1 - Math.exp(-14 * dt));
    if (p.strokeEnergy > 0.005) {
      p.phase += dt * 16.5;
    }

    let carriageLift = 0;
    let carriageTilt = 0;
    if (now < p.carriageUntil && p.carriageUntil > p.carriageStart) {
      const progress =
        (now - p.carriageStart) / (p.carriageUntil - p.carriageStart);
      const arc = Math.sin(Math.max(0, Math.min(1, progress)) * Math.PI);
      carriageLift = -6.5 * arc;
      carriageTilt = 6.5 * arc;
    }

    const targetLift = p.mode === "poised" ? -3 : 0;
    p.curLift += (targetLift - p.curLift) * (1 - Math.exp(-11 * dt));

    const nibDx = Math.cos(p.phase * 0.82) * 0.95 * p.strokeEnergy;
    const nibDy =
      Math.sin(p.phase) * 1.9 * p.strokeEnergy + p.curLift + carriageLift;

    const baseRot = p.mode === "idle" ? 11 : p.mode === "poised" ? 4.2 : -1.4;
    const targetRot =
      baseRot + Math.sin(p.phase * 0.88) * 3.1 * p.strokeEnergy + carriageTilt;
    p.curRot += (targetRot - p.curRot) * (1 - Math.exp(-15 * dt));

    const targetOpacity = p.mode === "idle" ? 0.68 : 1;
    p.curOpacity += (targetOpacity - p.curOpacity) * (1 - Math.exp(-9 * dt));

    applyPenDOM(p, nibDx, nibDy, p.curRot, p.curOpacity);

    const settled =
      Math.abs(p.targetX - p.curX) < 0.12 &&
      Math.abs(p.targetY - p.curY) < 0.12 &&
      Math.abs(targetRot - p.curRot) < 0.08 &&
      Math.abs(targetLift - p.curLift) < 0.08 &&
      Math.abs(targetOpacity - p.curOpacity) < 0.01 &&
      p.strokeEnergy < 0.01 &&
      now >= p.writingUntil &&
      now >= p.carriageUntil;

    if (!settled) {
      rafRef.current = requestAnimationFrame(stepPen);
    } else {
      p.curX = p.targetX;
      p.curY = p.targetY;
      p.curRot = targetRot;
      p.curLift = targetLift;
      p.curOpacity = targetOpacity;
      p.strokeEnergy = 0;
      p.lastFrame = 0;
      applyPenDOM(p, 0, p.curLift, p.curRot, p.curOpacity);
      rafRef.current = 0;
    }
  };

  const kickPenLoop = () => {
    if (!rafRef.current) {
      penPhysRef.current.lastFrame = 0;
      rafRef.current = requestAnimationFrame(stepPen);
    }
  };

  const setPenTarget = (coords, mode = "poised", immediate = false) => {
    if (isReducedMotion()) {
      parkStaticReducedPen();
      return;
    }
    if (!coords) return;
    const p = penPhysRef.current;
    const now = performance.now();
    const isLineWrap =
      mode === "writing" &&
      p.ready &&
      coords.y - p.targetY > 14 &&
      p.targetX - coords.x > 30;

    if (!p.ready || immediate) {
      p.curX = coords.x;
      p.curY = coords.y;
      p.ready = true;
      p.curOpacity = mode === "idle" ? 0.68 : 1;
      p.curRot = mode === "idle" ? 11 : 4;
    }

    p.targetX = coords.x;
    p.targetY = coords.y;
    p.mode = mode;

    if (mode === "writing") {
      p.writingUntil = now + 290;
      p.strokeEnergy = Math.min(1, p.strokeEnergy + 0.55);
      if (isLineWrap) {
        p.carriageStart = now;
        p.carriageUntil = now + 185;
      }
    }

    // Also update dataset immediately so synchronous observers see latest target
    if (penLayerRef.current) {
      penLayerRef.current.dataset.penTargetX = coords.x.toFixed(1);
      penLayerRef.current.dataset.penTargetY = coords.y.toFixed(1);
      penLayerRef.current.dataset.penMode = mode;
    }
    kickPenLoop();
  };

  const trackFieldPen = (el, isWriting = false) => {
    if (!el || !sheetRef.current) return;
    clearTimeout(blurTimerRef.current);
    activeFieldRef.current = el;
    const coords = measureCaretInSheet(el, sheetRef.current, mirrorRef);
    if (coords) setPenTarget(coords, isWriting ? "writing" : "poised");
  };

  const trackSignaturePen = (isWriting = true) => {
    clearTimeout(blurTimerRef.current);
    activeFieldRef.current = "signature-preview";
    requestAnimationFrame(() => {
      if (inlineSignRef.current) {
        const coords = measureCaretInSheet(
          inlineSignRef.current,
          sheetRef.current,
          mirrorRef,
        );
        if (coords) {
          setPenTarget(coords, isWriting ? "writing" : "poised");
          return;
        }
      }
      const target =
        signPreviewRef.current?.querySelector(".cursive-sig-ink") ||
        signPreviewRef.current;
      const coords = measureElementTipInSheet(target, sheetRef.current);
      if (coords) setPenTarget(coords, isWriting ? "writing" : "poised");
    });
  };

  const parkPenLater = () => {
    clearTimeout(blurTimerRef.current);
    blurTimerRef.current = setTimeout(() => {
      const active = document.activeElement;
      const sheetInputs = [
        toRef.current,
        senderRef.current,
        greetingRef.current,
        message.current,
        signatureRef.current,
        inlineSignRef.current,
        psRef.current,
      ];
      if (
        sheetInputs.includes(active) ||
        active?.id === "letter-sign-text"
      ) {
        return;
      }
      activeFieldRef.current = null;
      setPenTarget(restCoords(), "idle");
    }, 140);
  };

  useEffect(() => {
    if (presetTab !== "Letter Body") setGhostBody("");
  }, [presetTab]);

  // Pure GPU pen-coordinate sync — NEVER mutates textarea heights or scroll position.
  // Letter body auto-grow is handled natively by CSS Grid (.letter-prose-sizer), eliminating height collapse jumps.
  useEffect(() => {
    const sheet = sheetRef.current;
    function syncPen() {
      if (isReducedMotion()) {
        parkStaticReducedPen();
        return;
      }
      if (
        activeFieldRef.current &&
        activeFieldRef.current !== "signature-preview"
      ) {
        const coords = measureCaretInSheet(
          activeFieldRef.current,
          sheetRef.current,
          mirrorRef,
        );
        if (coords) setPenTarget(coords, penPhysRef.current.mode);
      } else if (activeFieldRef.current === "signature-preview") {
        if (inlineSignRef.current) {
          const coords = measureCaretInSheet(
            inlineSignRef.current,
            sheetRef.current,
            mirrorRef,
          );
          if (coords) {
            setPenTarget(coords, penPhysRef.current.mode);
            return;
          }
        }
        const target =
          signPreviewRef.current?.querySelector(".cursive-sig-ink") ||
          signPreviewRef.current;
        const coords = measureElementTipInSheet(target, sheetRef.current);
        if (coords) setPenTarget(coords, penPhysRef.current.mode);
      } else {
        setPenTarget(restCoords(), "idle", !penPhysRef.current.ready);
      }
    }
    syncPen();
    window.addEventListener("resize", syncPen);
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    mq?.addEventListener?.("change", syncPen);
    let ro;
    if (sheet && typeof ResizeObserver === "function") {
      ro = new ResizeObserver(syncPen);
      ro.observe(sheet);
    }
    return () => {
      window.removeEventListener("resize", syncPen);
      mq?.removeEventListener?.("change", syncPen);
      ro?.disconnect();
    };
  }, [
    d.message,
    ghostBody,
    d.greeting,
    d.signature,
    signTextTrim,
    activeStyle,
    d.ps,
    psOpen,
    psMode,
  ]);

  useEffect(() => {
    return () => {
      clearTimeout(blurTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (mirrorRef.current) {
        mirrorRef.current.remove();
        mirrorRef.current = null;
      }
    };
  }, []);

  function clearErr(key, val) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({
        ...prev,
        [key]: val ? null : prev[key],
      }));
    }
  }

  function handleRecipientChange(rawTo) {
    const nextTo = sanitizeSingleLine(rawTo, limits.to);
    clearErr("to", nextTo.trim());
    const nextFields = { to: nextTo };
    const syncedGreeting = syncGreetingWithRecipient(d.to, nextTo, d.greeting);
    if (syncedGreeting !== null) {
      nextFields.greeting = syncedGreeting;
    }
    change(nextFields);
  }

  function handleSenderChange(rawSender) {
    change({ sender: sanitizeSingleLine(rawSender, limits.sender) });
  }

  function clearPhraseUndoFor(fieldKey) {
    if (phraseInsertingRef.current) return;
    setPhraseUndo((cur) => (cur && cur.field === fieldKey ? null : cur));
  }

  function handleBodyChange(rawMessage) {
    const nextMessage = sanitizeMultiLine(rawMessage, limits.message);
    if (ghostBody) setGhostBody("");
    clearPhraseUndoFor("message");
    const trimmedLen = nextMessage.trim().length;
    if (trimmedLen >= MIN_MESSAGE_CHARS) {
      clearErr("message", true);
    } else if (fieldErrors.message && trimmedLen > 0) {
      const remaining = MIN_MESSAGE_CHARS - trimmedLen;
      setFieldErrors((prev) =>
        prev.message
          ? {
              ...prev,
              message: `Your letter is a little short — write at least ${MIN_MESSAGE_CHARS} characters (${remaining} more ${remaining === 1 ? "character" : "characters"} to go).`,
            }
          : prev,
      );
    }
    change({ message: nextMessage });
  }

  function handlePsChange(rawPs) {
    const nextPs = sanitizeMultiLine(rawPs, limits.ps);
    clearErr("ps", nextPs.length === 0 || Boolean(nextPs.trim()));
    change({ ps: nextPs });
  }

  function focusFirstEmptyPin(pinValue = psPin) {
    const firstEmpty = [0, 1, 2, 3].find((i) => !pinValue[i]);
    const targetRef = psPinRefs[firstEmpty === undefined ? 0 : firstEmpty];
    targetRef?.current?.focus({ preventScroll: true });
  }

  function insertPresetValue(fieldKey, el, prevValue, nextValue, start, end, insertText) {
    if (nextValue === prevValue) return;
    const prevCaret =
      typeof el?.selectionEnd === "number" ? el.selectionEnd : prevValue.length;
    setPhraseUndo({
      field: fieldKey,
      prevValue,
      nextValue,
      prevCaret,
    });
    if (fieldKey === "message") {
      clearErr("message", nextValue.trim().length >= MIN_MESSAGE_CHARS);
    }

    // Attempt native browser insertText first so Chromium/Firefox/WebKit also push onto native undo history
    let usedNative = false;
    if (el && typeof document.execCommand === "function") {
      try {
        phraseInsertingRef.current = true;
        el.focus({ preventScroll: true });
        el.setSelectionRange?.(start, end);
        const ok = document.execCommand("insertText", false, insertText);
        if (ok && el.value === nextValue) {
          usedNative = true;
        }
      } catch {
        usedNative = false;
      } finally {
        phraseInsertingRef.current = false;
      }
    }

    if (!usedNative) {
      change({ [fieldKey]: nextValue });
    }

    requestAnimationFrame(() => {
      if (el) {
        el.focus({ preventScroll: true });
        const caret = nextValue.length;
        el.setSelectionRange?.(caret, caret);
        trackFieldPen(el, true);
      }
    });
  }

  function applySalutationPreset(phrase) {
    const prev = d.greeting || "";
    const next = sanitizeSingleLine(phrase, limits.greeting);
    insertPresetValue(
      "greeting",
      greetingRef.current,
      prev,
      next,
      0,
      prev.length,
      next,
    );
  }

  function applyClosingPreset(phrase) {
    const prev = d.signature || "";
    const next = sanitizeSingleLine(phrase, limits.signature);
    insertPresetValue(
      "signature",
      signatureRef.current,
      prev,
      next,
      0,
      prev.length,
      next,
    );
  }

  function applyBodyPreset(phrase) {
    setGhostBody("");
    const current = d.message || "";
    let insertion = "";
    let nextMessage;
    if (!current.trim()) {
      insertion = phrase + " ";
      nextMessage = insertion;
    } else if (current.trimEnd().endsWith(phrase)) {
      nextMessage = current;
    } else {
      const sep = /\s$/.test(current) ? "" : " ";
      insertion = `${sep}${phrase} `;
      nextMessage = `${current}${insertion}`;
    }
    nextMessage = sanitizeMultiLine(nextMessage, limits.message);
    if (nextMessage === current) return;
    const actualInsert = nextMessage.slice(current.length);
    insertPresetValue(
      "message",
      message.current,
      current,
      nextMessage,
      current.length,
      current.length,
      actualInsert,
    );
  }

  function undoQuickPhrase() {
    if (!phraseUndo) return;
    const { field, prevValue, prevCaret } = phraseUndo;
    const targetMap = {
      greeting: greetingRef.current,
      message: message.current,
      signature: signatureRef.current,
    };
    const el = targetMap[field];
    setPhraseUndo(null);
    if (field === "message") {
      clearErr("message", prevValue.trim().length >= MIN_MESSAGE_CHARS);
    }
    change({ [field]: prevValue });
    requestAnimationFrame(() => {
      if (el) {
        el.focus({ preventScroll: true });
        const pos = Math.min(prevValue.length, prevCaret ?? prevValue.length);
        el.setSelectionRange?.(pos, pos);
        trackFieldPen(el, false);
      }
    });
  }

  function handleFormKeyDown(e) {
    if (
      (e.ctrlKey || e.metaKey) &&
      !e.shiftKey &&
      !e.altKey &&
      e.key.toLowerCase() === "z" &&
      phraseUndo &&
      (d[phraseUndo.field] || "") === phraseUndo.nextValue
    ) {
      e.preventDefault();
      undoQuickPhrase();
    }
  }

  function handleDonePs() {
    const raw = d.ps || "";
    const trimmed = raw.trim();
    if (raw.length > 0 && !trimmed) {
      clearErr("ps", true);
      change({ ps: "" });
    }
    const needsCompletePin =
      psMode === "pin" && (trimmed.length > 0 || psPin.length > 0);
    if (needsCompletePin && !/^\d{4}$/.test(psPin)) {
      setFieldErrors((prev) => ({
        ...prev,
        psPin: "Enter all 4 digits to lock your P.S.",
      }));
      focusFirstEmptyPin(psPin);
      return;
    }
    clearErr("psPin", true);
    setPsOpen(false);
  }

  function toggleToolSection(key) {
    setOpenTools((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function openPsInline() {
    flushSync(() => setPsOpen(true));
    const el = psRef.current;
    if (el) {
      el.focus({ preventScroll: true });
      const len = el.value.length;
      el.setSelectionRange?.(len, len);
      trackFieldPen(el, false);
    }
  }

  const activeBodyPreset = bodyLines.find((op) =>
    (d.message || "").includes(op),
  );

  const penFieldHandlers = (fieldKey = null, autoPresetTab = null) => ({
    onFocus: (e) => {
      if (fieldKey) setFocusedField(fieldKey);
      if (autoPresetTab) setPresetTab(autoPresetTab);
      trackFieldPen(e.currentTarget, false);
    },
    onClick: (e) => {
      if (fieldKey) setFocusedField(fieldKey);
      if (autoPresetTab) setPresetTab(autoPresetTab);
      trackFieldPen(e.currentTarget, false);
    },
    onKeyUp: (e) => {
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
        ].includes(e.key)
      ) {
        trackFieldPen(e.currentTarget, false);
      }
    },
    onBlur: () => {
      if (fieldKey) {
        setFocusedField((cur) => (cur === fieldKey ? null : cur));
      }
      parkPenLater();
    },
  });

  return (
    <form
      noValidate
      onKeyDown={handleFormKeyDown}
      onSubmit={(e) => {
        e.preventDefault();
        const nextErrors = {};
        const trimmedTo = (d.to || "").trim();
        const trimmedMsg = (d.message || "").trim();
        const rawPs = d.ps || "";
        if (!self && !trimmedTo)
          nextErrors.to = "Add the recipient’s name.";
        else if (!self && (d.to || "").length > limits.to)
          nextErrors.to = `Keep the recipient’s name within ${limits.to} characters.`;

        if (!trimmedMsg)
          nextErrors.message = "Write your message before continuing.";
        else if (trimmedMsg.length < MIN_MESSAGE_CHARS) {
          const remaining = MIN_MESSAGE_CHARS - trimmedMsg.length;
          nextErrors.message = `Your letter is a little short — write at least ${MIN_MESSAGE_CHARS} characters (${remaining} more ${remaining === 1 ? "character" : "characters"} to go).`;
        } else if ((d.message || "").length > limits.message)
          nextErrors.message = `Keep your letter within ${numFmt.format(limits.message)} characters.`;

        if (rawPs.length > 0 && !rawPs.trim())
          nextErrors.ps =
            "Write a note for your P.S., or clear it to leave it blank.";
        else if (rawPs.length > limits.ps)
          nextErrors.ps = `Keep your P.S. within ${limits.ps} characters.`;

        if (hasPS && psMode === "pin" && !/^\d{4}$/.test(psPin))
          nextErrors.psPin = "Enter all 4 digits to lock your P.S.";

        if (
          nextErrors.to ||
          nextErrors.message ||
          nextErrors.ps ||
          nextErrors.psPin
        ) {
          setFieldErrors(nextErrors);
          if (nextErrors.to) toRef.current?.focus();
          else if (nextErrors.message) message.current?.focus();
          else if (nextErrors.ps) {
            flushSync(() => setPsOpen(true));
            psRef.current?.focus();
          } else {
            flushSync(() => setPsOpen(true));
            focusFirstEmptyPin(psPin);
          }
          return;
        }
        setFieldErrors({});
        submit();
      }}
    >
      <h1>{self ? "A letter to myself" : "Write a letter"}</h1>
      {headerExtra}

      <div className="letter-desk">
        {/* Left: Physical folded cotton letter sheet with delicate global rAF fountain pen */}
        <section
          ref={sheetRef}
          className="sheet editor letter-folio"
          aria-label="Letter sheet"
        >
          <span className="letter-fold-crease" aria-hidden="true" />

          {/* Delicate rAF-interpolated fountain pen tracking ALL editable letter fields */}
          <div
            ref={penLayerRef}
            className="writing-pen-layer"
            aria-hidden="true"
          >
            <span ref={penDotRef} className="writing-pen-inkdot" />
            <div ref={penBodyRef} className="writing-pen-body">
              <FountainPenArt />
            </div>
          </div>

          {/* Date cleanly positioned ABOVE To and From */}
          <div className="letter-date-bar">
            <time className="letter-date-line">
              {letterDate.format(new Date())}
            </time>
          </div>

          <div className="letter-correspondence">
            <div
              className={`letter-meta-field${fieldErrors.to ? " is-invalid" : ""}`}
            >
              <div className="letter-meta-head">
                <label htmlFor={self ? undefined : "letter-to"}>To</label>
                {!self && (
                  <InlineCounter
                    len={(d.to || "").length}
                    max={limits.to}
                    show={focusedField === "to"}
                  />
                )}
              </div>
              {self ? (
                <div className="letter-meta-locked">
                  <Lock aria-hidden="true" />
                  <span>Myself</span>
                </div>
              ) : (
                <input
                  ref={toRef}
                  id="letter-to"
                  name="to"
                  dir="auto"
                  maxLength={limits.to}
                  placeholder="Recipient name"
                  required
                  value={d.to}
                  autoComplete="off"
                  aria-invalid={Boolean(fieldErrors.to) || undefined}
                  aria-describedby={
                    fieldErrors.to ? "letter-to-error" : undefined
                  }
                  {...penFieldHandlers("to")}
                  onKeyDown={preventSingleLineEnter}
                  onPaste={(e) =>
                    handleCleanPaste(
                      e,
                      d.to || "",
                      limits.to,
                      true,
                      handleRecipientChange,
                      (el) => trackFieldPen(el, true),
                    )
                  }
                  onChange={(e) => {
                    const el = e.currentTarget;
                    handleRecipientChange(el.value);
                    requestAnimationFrame(() => trackFieldPen(el, true));
                  }}
                />
              )}
              {fieldErrors.to && (
                <p id="letter-to-error" className="field-error">
                  {fieldErrors.to}
                </p>
              )}
            </div>

            <div className="letter-meta-field">
              <div className="letter-meta-head">
                <label htmlFor="letter-sender">From</label>
                <InlineCounter
                  len={(d.sender || "").length}
                  max={limits.sender}
                  show={focusedField === "sender"}
                />
              </div>
              <input
                ref={senderRef}
                id="letter-sender"
                name="sender"
                dir="auto"
                maxLength={limits.sender}
                placeholder="Your name"
                value={d.sender}
                autoComplete="off"
                {...penFieldHandlers("sender")}
                onKeyDown={preventSingleLineEnter}
                onPaste={(e) =>
                  handleCleanPaste(
                    e,
                    d.sender || "",
                    limits.sender,
                    true,
                    handleSenderChange,
                    (el) => trackFieldPen(el, true),
                  )
                }
                onChange={(e) => {
                  const el = e.currentTarget;
                  handleSenderChange(el.value);
                  requestAnimationFrame(() => trackFieldPen(el, true));
                }}
              />
            </div>
          </div>

          {/* Pure on-paper salutation reactively bound to Recipient Name */}
          <div className="letter-line-block">
            <label htmlFor="letter-greeting" className="sr-only">
              Salutation
            </label>
            <input
              ref={greetingRef}
              id="letter-greeting"
              name="greeting"
              className="letter-salutation-input"
              dir="auto"
              maxLength={limits.greeting}
              placeholder={"Dear " + (d.to.trim() || "…") + ","}
              value={d.greeting}
              autoComplete="off"
              {...penFieldHandlers("greeting", "Salutation")}
              onKeyDown={preventSingleLineEnter}
              onPaste={(e) =>
                handleCleanPaste(
                  e,
                  d.greeting || "",
                  limits.greeting,
                  true,
                  (val) => change({ greeting: val }),
                  (el) => trackFieldPen(el, true),
                )
              }
              onChange={(e) => {
                const el = e.currentTarget;
                clearPhraseUndoFor("greeting");
                change({
                  greeting: sanitizeSingleLine(el.value, limits.greeting),
                });
                requestAnimationFrame(() => trackFieldPen(el, true));
              }}
            />
            {focusedField === "greeting" &&
              counterTone((d.greeting || "").length, limits.greeting) && (
                <div className="letter-inline-meter-row">
                  <InlineCounter
                    len={(d.greeting || "").length}
                    max={limits.greeting}
                    show
                  />
                </div>
              )}
          </div>

          {/* Uninterrupted fine-ruled cotton-paper letter body with live ghost phrase overlay */}
          <div
            className={`letter-prose-block${fieldErrors.message ? " is-invalid" : ""}`}
          >
            <label htmlFor="letter-message" className="sr-only">
              Letter body
            </label>
            <div className="letter-prose-stack">
              <div className="letter-prose-sizer" aria-hidden="true">
                {d.message}
                {ghostBody ? `${ghostSep}${ghostBody}` : ""}
                {"\u200b"}
              </div>
              <textarea
                ref={message}
                id="letter-message"
                name="message"
                className="letter-prose-input"
                dir="auto"
                rows={7}
                maxLength={limits.message}
                placeholder={ghostBody ? "" : "Begin your letter…"}
                required
                value={d.message}
                autoComplete="off"
                aria-invalid={Boolean(fieldErrors.message) || undefined}
                aria-describedby={
                  fieldErrors.message
                    ? "letter-message-error"
                    : showMinHint
                      ? "letter-message-hint"
                      : undefined
                }
                {...penFieldHandlers("message", "Letter Body")}
                onPaste={(e) =>
                  handleCleanPaste(
                    e,
                    d.message || "",
                    limits.message,
                    false,
                    handleBodyChange,
                    (el) => trackFieldPen(el, true),
                  )
                }
                onChange={(e) => {
                  const el = e.currentTarget;
                  handleBodyChange(el.value);
                  requestAnimationFrame(() => trackFieldPen(el, true));
                }}
              />
              {ghostBody && (
                <div
                  ref={ghostRef}
                  className="letter-ghost-overlay"
                  aria-hidden="true"
                >
                  {d.message ? (
                    <>
                      <span className="letter-ghost-spacer">{d.message}</span>
                      <span className="letter-ghost-text">
                        {ghostSep}
                        {ghostBody}
                      </span>
                    </>
                  ) : (
                    <span className="letter-ghost-text">{ghostBody}</span>
                  )}
                </div>
              )}
            </div>
            {fieldErrors.message && (
              <p id="letter-message-error" className="field-error">
                {fieldErrors.message}
              </p>
            )}
          </div>

          {/* Closing + Inline Click-to-Type Signature (or Emblem Fallback) + Designated Emblem Slot */}
          <div className="letter-closing-block">
            <div className="letter-signoff-area">
              <div className="letter-signoff-main">
                <label htmlFor="letter-signature" className="sr-only">
                  Closing
                </label>
                <input
                  ref={signatureRef}
                  id="letter-signature"
                  name="signature"
                  className="letter-closing-input"
                  dir="auto"
                  maxLength={limits.signature}
                  placeholder={self ? "With kindness," : "Warmly,"}
                  value={d.signature}
                  autoComplete="off"
                  {...penFieldHandlers("signature", "Closing")}
                  onKeyDown={preventSingleLineEnter}
                  onPaste={(e) =>
                    handleCleanPaste(
                      e,
                      d.signature || "",
                      limits.signature,
                      true,
                      (val) => change({ signature: val }),
                      (el) => trackFieldPen(el, true),
                    )
                  }
                  onChange={(e) => {
                    const el = e.currentTarget;
                    clearPhraseUndoFor("signature");
                    change({
                      signature: sanitizeSingleLine(el.value, limits.signature),
                    });
                    requestAnimationFrame(() => trackFieldPen(el, true));
                  }}
                />
                {focusedField === "signature" &&
                  counterTone(
                    (d.signature || "").length,
                    limits.signature,
                  ) && (
                    <div className="letter-inline-meter-row">
                      <InlineCounter
                        len={(d.signature || "").length}
                        max={limits.signature}
                        show
                      />
                    </div>
                  )}

                <div
                  ref={signPreviewRef}
                  className="letter-signoff-live"
                  onClick={(e) => {
                    if (e.target !== inlineSignRef.current) {
                      inlineSignRef.current?.focus({ preventScroll: true });
                    }
                  }}
                >
                  {!signTextTrim && hasHandSign && (
                    <HandwrittenSignature
                      strokes={d.handSign}
                      className="editor-hand-preview"
                    />
                  )}
                  <div className="letter-inline-sign-wrap">
                    <label htmlFor="letter-inline-sign" className="sr-only">
                      Signature on letter
                    </label>
                    <input
                      ref={inlineSignRef}
                      id="letter-inline-sign"
                      name="inlineSign"
                      dir="auto"
                      maxLength={limits.signText}
                      placeholder="Your signature"
                      value={d.signText || ""}
                      autoComplete="off"
                      className={[
                        "editor-inline-sign",
                        activeStyle !== "None"
                          ? `sig-${activeStyleSlug}`
                          : "editor-plain-sign",
                        signTextTrim && activeStyle !== "None"
                          ? "editor-cursive-preview"
                          : "",
                        !signTextTrim ? "is-empty" : "",
                        signTextTrim.length > 36
                          ? "is-xlong"
                          : signTextTrim.length > 26
                            ? "is-long"
                            : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      {...penFieldHandlers("inlineSign")}
                      onKeyDown={preventSingleLineEnter}
                      onPaste={(e) =>
                        handleCleanPaste(
                          e,
                          d.signText || "",
                          limits.signText,
                          true,
                          (val) => change({ signText: val }),
                          (el) => trackFieldPen(el, true),
                        )
                      }
                      onChange={(e) => {
                        const el = e.currentTarget;
                        change({
                          signText: sanitizeSingleLine(
                            el.value,
                            limits.signText,
                          ),
                        });
                        requestAnimationFrame(() => trackFieldPen(el, true));
                      }}
                    />
                  </div>
                  {focusedField === "inlineSign" &&
                    counterTone(
                      (d.signText || "").length,
                      limits.signText,
                    ) && (
                      <div className="letter-inline-meter-row is-sig-meter">
                        <InlineCounter
                          len={(d.signText || "").length}
                          max={limits.signText}
                          show
                        />
                      </div>
                    )}
                </div>
              </div>

              {hasMark && (
                <div className="letter-emblem-slot">
                  <SignMark
                    type={d.signMark}
                    className="letter-signoff-mark"
                    labelled
                  />
                </div>
              )}
            </div>
          </div>

          {/* Narrower, Paper-Blended Hidden P.S. with Direct Click-to-Type & Minimal Icon Actions */}
          <div className="letter-ps-section">
            {!psOpen ? (
              <div className="letter-ps-bar">
                <button
                  type="button"
                  className={`letter-ps-inline-trigger${hasPS ? " has-ps" : ""}`}
                  aria-label={
                    hasPS ? "Edit hidden postscript" : "Add hidden postscript"
                  }
                  onClick={openPsInline}
                >
                  <span className="ps-serif-mark">P.S.</span>
                  {hasPS ? (
                    <>
                      <span className="letter-ps-snippet">{d.ps.trim()}</span>
                      <span className="letter-ps-unlock-label">
                        {psMode === "pin" ? "4-digit PIN" : "Scratch"}
                      </span>
                    </>
                  ) : (
                    <span className="letter-ps-empty">
                      Add a hidden postscript…
                    </span>
                  )}
                </button>
                {!hasPS && (
                  <span className="letter-ps-limit-hint">
                    0 / {numFmt.format(limits.ps)} characters
                  </span>
                )}
                {hasPS && (
                  <div className="letter-ps-icon-actions">
                    <button
                      type="button"
                      className="ps-icon-btn"
                      aria-label="Edit hidden P.S."
                      title="Edit"
                      data-tip="Edit"
                      onClick={openPsInline}
                    >
                      <Pencil aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="ps-icon-btn is-danger"
                      aria-label="Remove hidden P.S."
                      title="Remove"
                      data-tip="Remove"
                      onClick={() => {
                        clearErr("psPin", true);
                        change({ ps: "", psPin: "" });
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="letter-ps-editor-card">
                <div className="letter-ps-editor-head">
                  <span className="ps-serif-mark">P.S.</span>
                  <div
                    className="ps-mode-links"
                    role="group"
                    aria-label="Hidden P.S. unlock method"
                  >
                    <button
                      type="button"
                      aria-pressed={psMode === "scratch"}
                      onClick={() => {
                        clearErr("psPin", true);
                        change({ psMode: "scratch" });
                      }}
                    >
                      Scratch to reveal
                    </button>
                    <span className="ps-mode-sep" aria-hidden="true">/</span>
                    <button
                      type="button"
                      aria-pressed={psMode === "pin"}
                      onClick={() => {
                        change({ psMode: "pin" });
                        if (psPin.length < 4) {
                          requestAnimationFrame(() => focusFirstEmptyPin(psPin));
                        }
                      }}
                    >
                      4-digit PIN
                    </button>
                  </div>
                </div>

                <label htmlFor="letter-ps" className="sr-only">
                  Hidden postscript
                </label>
                <textarea
                  ref={psRef}
                  id="letter-ps"
                  name="ps"
                  className={`letter-ps-textarea${fieldErrors.ps ? " is-invalid" : ""}`}
                  rows={3}
                  dir="auto"
                  maxLength={limits.ps}
                  placeholder="Write a quiet note for the end of your letter…"
                  value={d.ps || ""}
                  aria-invalid={Boolean(fieldErrors.ps) || undefined}
                  aria-describedby={
                    fieldErrors.ps ? "letter-ps-error" : undefined
                  }
                  {...penFieldHandlers("ps")}
                  onScroll={(e) => trackFieldPen(e.currentTarget, false)}
                  onPaste={(e) =>
                    handleCleanPaste(
                      e,
                      d.ps || "",
                      limits.ps,
                      false,
                      handlePsChange,
                      (el) => trackFieldPen(el, true),
                    )
                  }
                  onChange={(e) => {
                    const el = e.currentTarget;
                    handlePsChange(el.value);
                    requestAnimationFrame(() => trackFieldPen(el, true));
                  }}
                />
                {fieldErrors.ps && (
                  <p id="letter-ps-error" className="field-error">
                    {fieldErrors.ps}
                  </p>
                )}

                {psMode === "pin" && (
                  <PinSetter
                    value={psPin}
                    error={fieldErrors.psPin}
                    pinRefs={psPinRefs}
                    onChange={(nextPin) => {
                      if (/^\d{4}$/.test(nextPin)) clearErr("psPin", true);
                      change({ psPin: nextPin });
                    }}
                  />
                )}

                <div className="letter-ps-editor-foot">
                  <div className="letter-ps-meter-slot">
                    {(() => {
                      const psLen = (d.ps || "").length;
                      const psTone = counterTone(psLen, limits.ps);
                      return (
                        <span
                          className={`field-meter${psTone ? ` is-${psTone}` : " is-muted"}`}
                          aria-live={psTone === "limit" ? "polite" : undefined}
                        >
                          {numFmt.format(psLen)} / {numFmt.format(limits.ps)}{" "}
                          characters
                        </span>
                      );
                    })()}
                  </div>
                  <div className="letter-ps-icon-actions">
                    {(hasPS || (d.ps || "").length > 0) && (
                      <button
                        type="button"
                        className="ps-icon-btn is-danger"
                        aria-label="Remove hidden P.S."
                        title="Remove hidden P.S."
                        data-tip="Remove"
                        onClick={() => {
                          clearErr("ps", true);
                          clearErr("psPin", true);
                          change({ ps: "", psPin: "" });
                          setPsOpen(false);
                        }}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="ps-icon-btn is-confirm"
                      aria-label="Done editing hidden P.S."
                      title="Done editing hidden P.S."
                      data-tip="Done"
                      onClick={handleDonePs}
                    >
                      <Check aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Quiet Linen Desk Companion (Context-Aware Quick Phrases, Signature, 16 Emblems) */}
        <section
          className="desk-tray"
          aria-label="Quick phrases, signature, and personal mark"
        >
          {/* 1. Context-Aware Quick Phrases (Salutation / Letter Body / Closing) */}
          <div id="tray-phrases" className="tray-section">
            <TrayHeader
              title="Quick Phrases"
              controls="tray-phrases-body"
              expanded={openTools.phrases}
              onToggle={() => toggleToolSection("phrases")}
              icon={Undo2}
              label="Undo"
              description="Restore the text from before the last quick phrase."
              feedback="Undone"
              onAction={phraseUndo ? undoQuickPhrase : null}
            />

            {openTools.phrases && (
              <div id="tray-phrases-body">
                <div
                  className="preset-tabs"
                  role="tablist"
                  aria-label="Quick phrase categories"
                >
                  {["Salutation", "Letter Body", "Closing"].map((tabName) => (
                    <button
                      key={tabName}
                      type="button"
                      role="tab"
                      aria-selected={presetTab === tabName}
                      className={presetTab === tabName ? "is-active" : undefined}
                      onClick={() => setPresetTab(tabName)}
                    >
                      {tabName}
                    </button>
                  ))}
                </div>

                <div className="preset-panel" key={presetTab}>
                  {presetTab === "Salutation" && (
                    <div
                      className="preset-list"
                      role="group"
                      aria-label="Salutation presets"
                    >
                      {salutations.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          className={`preset-btn${d.greeting.trim() === phrase ? " is-selected" : ""}`}
                          onClick={() => applySalutationPreset(phrase)}
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  )}

                  {presetTab === "Letter Body" && (
                    <div
                      className="preset-list is-stacked"
                      role="group"
                      aria-label="Letter body presets"
                      onMouseLeave={() => setGhostBody("")}
                    >
                      {bodyLines.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          className={`preset-btn${activeBodyPreset === phrase ? " is-selected" : ""}`}
                          onMouseEnter={() => setGhostBody(phrase)}
                          onMouseLeave={() =>
                            setGhostBody((cur) => (cur === phrase ? "" : cur))
                          }
                          onFocus={() => setGhostBody(phrase)}
                          onBlur={() =>
                            setGhostBody((cur) => (cur === phrase ? "" : cur))
                          }
                          onClick={() => applyBodyPreset(phrase)}
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  )}

                  {presetTab === "Closing" && (
                    <div
                      className="preset-list"
                      role="group"
                      aria-label="Closing presets"
                    >
                      {closings.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          className={`preset-btn${d.signature.trim() === phrase ? " is-selected" : ""}`}
                          onClick={() => applyClosingPreset(phrase)}
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. Authentic Natural E-Signature Generator (exclusively bound to Signature field) */}
          <div id="tray-signature" className="tray-section">
            <TrayHeader
              title="Signature"
              controls="tray-signature-body"
              expanded={openTools.signature}
              onToggle={() => toggleToolSection("signature")}
              icon={Type}
              label="Plain text"
              description="Keep your signature and remove its handwriting style."
              feedback="Style cleared"
              onAction={
                activeStyle !== "None" ? () => change({ signStyle: "None" }) : null
              }
            />

            {openTools.signature && (
              <div id="tray-signature-body">
                <div className="tray-field">
                  <div className="tray-field-head">
                    <label htmlFor="letter-sign-text">
                      Name or initials
                    </label>
                    <InlineCounter
                      len={(d.signText || "").length}
                      max={limits.signText}
                      show={focusedField === "signText"}
                    />
                  </div>
                  <input
                    ref={signTextRef}
                    id="letter-sign-text"
                    name="signText"
                    dir="auto"
                    maxLength={limits.signText}
                    placeholder="e.g., Juan or J.D.C."
                    value={d.signText || ""}
                    autoComplete="off"
                    onFocus={() => {
                      setFocusedField("signText");
                      if (signTextTrim) trackSignaturePen(false);
                    }}
                    onBlur={() => {
                      setFocusedField((cur) => (cur === "signText" ? null : cur));
                      parkPenLater();
                    }}
                    onKeyDown={preventSingleLineEnter}
                    onPaste={(e) =>
                      handleCleanPaste(
                        e,
                        d.signText || "",
                        limits.signText,
                        true,
                        (val) => {
                          const next = { signText: val };
                          if (val.trim() && activeStyle === "None") {
                            next.signStyle = "Classic";
                          }
                          change(next);
                        },
                        () => {
                          trackSignaturePen(true);
                        },
                      )
                    }
                    onChange={(e) => {
                      const val = sanitizeSingleLine(
                        e.target.value,
                        limits.signText,
                      );
                      const next = { signText: val };
                      if (val.trim() && activeStyle === "None") {
                        next.signStyle = "Classic";
                      }
                      change(next);
                      if (val.trim()) trackSignaturePen(true);
                    }}
                  />
                </div>

                <div
                  className="sig-style-grid"
                  role="group"
                  aria-label="Signature style"
                >
                  {activeSignStyles.map((styleName) => {
                    const selected = activeStyle === styleName;
                    const slug = styleName.toLowerCase().replace(/\s+/g, "-");
                    return (
                      <button
                        key={styleName}
                        type="button"
                        className={`sig-style-card sig-card-${slug}`}
                        aria-pressed={selected}
                        onClick={() => {
                          const nextStyle = selected ? "None" : styleName;
                          change({ signStyle: nextStyle });
                          if (nextStyle !== "None" && signTextTrim) {
                            trackSignaturePen(true);
                          }
                        }}
                      >
                        <span
                          className={`sig-style-preview sig-${slug}`}
                          aria-hidden="true"
                        >
                          {specimenLabel}
                        </span>
                        <span className="sig-style-name">{styleName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. Rebuilt 16 Chibi-Shaded Personal Marks (4x4 grid) */}
          <div id="tray-marks" className="tray-section">
            <TrayHeader
              title="Personal mark"
              controls="tray-marks-body"
              expanded={openTools.marks}
              onToggle={() => toggleToolSection("marks")}
              icon={X}
              label="Remove"
              description="Remove the selected personal mark from your letter."
              feedback="Removed"
              tone="remove"
              onAction={hasMark ? () => change({ signMark: "None" }) : null}
            />
            {openTools.marks && (
              <div
                id="tray-marks-body"
                className="sign-mark-grid"
                role="group"
                aria-label="Personal mark"
              >
                {activeSignMarks.map((mark) => {
                  const selected = (d.signMark || "None") === mark;
                  return (
                    <button
                      key={mark}
                      type="button"
                      className="sign-mark-btn"
                      aria-pressed={selected}
                      onClick={() =>
                        change({ signMark: selected ? "None" : mark })
                      }
                    >
                      <SignMark type={mark} />
                      <span>{mark}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="bar editor-action-bar">
        <div className="editor-bar-meta">
          <div
            className={`count body-char-meter${bodyTone ? ` is-${bodyTone}` : ""}`}
            aria-live={bodyTone === "limit" ? "polite" : undefined}
          >
            {numFmt.format(bodyValue.length)} / {numFmt.format(limits.message)}{" "}
            characters
          </div>
          {showMinHint && (
            <span
              id="letter-message-hint"
              className={`body-min-hint${isBodyShort ? " is-short" : ""}`}
              role="status"
              aria-live="polite"
            >
              {isBodyShort
                ? `Write ${charsNeeded} more ${charsNeeded === 1 ? "character" : "characters"} to continue`
                : `Minimum ${MIN_MESSAGE_CHARS} characters`}
            </span>
          )}
        </div>
        <button className="primary">
          Continue <ArrowRight />
        </button>
      </div>
    </form>
  );
}

function Preview({ initial }) {
  const [letter, setLetter] = useState(initial);
  const letterRef = useRef(initial);
  letterRef.current = letter;
  const [confirming, setConfirming] = useState(false);
  const [date, setDate] = useState(null);
  const [dateError, setDateError] = useState(null);
  const dateRef = useRef(null);
  const parsedOpenDate = date ? parseLocalDateTime(date) : null;
  const openAtIso = parsedOpenDate ? parsedOpenDate.toISOString() : undefined;
  const opensAt = parsedOpenDate ? parsedOpenDate.getTime() : undefined;
  const [copied, setCopied] = useState(false);
  const [qrFeedback, setQrFeedback] = useState("");
  const [deliveryTab, setDeliveryTab] = useState("link"); // "link" | "qr"
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrBusy, setQrBusy] = useState(false);
  const openPreviewRef = useRef(null);
  const qrTimerRef = useRef(null);
  const qrDirtyRef = useRef(false);
  const qrSaveChainRef = useRef(Promise.resolve());
  const toast = useToast();
  const { busy, run, error, clearError } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });
  const self = letter.kind === "self",
    draft = letter.status === "draft";
  const qrConfig = normalizeQrCard(letter.qrCard || DEFAULT_QR_CARD);
  const link = letter.token
    ? location.origin + location.pathname + "#read/" + letter.token
    : null;
  const qrPreviewValue =
    link || `${location.origin}${location.pathname}#read/preview-${letter.id}`;
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const input = useRef();

  function persistQrNow(nextQr) {
    qrDirtyRef.current = false;
    qrSaveChainRef.current = qrSaveChainRef.current
      .catch(() => {})
      .then(async () => {
        const cur = letterRef.current;
        if (!cur || cur.sealed) return;
        const payloadQr = normalizeQrCard(nextQr);
        if (cur.status === "draft") {
          const res = await api("save", { ...cur, qrCard: payloadQr });
          const nextLetter = {
            ...letterRef.current,
            qrCard: payloadQr,
            updated: res.updated,
          };
          letterRef.current = nextLetter;
          setLetter(nextLetter);
        } else if (cur.status === "shared") {
          const res = await api("save-qr", {
            id: cur.id,
            updated: cur.updated,
            qrCard: payloadQr,
          });
          const nextLetter = {
            ...letterRef.current,
            qrCard: normalizeQrCard(res.qrCard || payloadQr),
            updated: res.updated,
          };
          letterRef.current = nextLetter;
          setLetter(nextLetter);
        }
      });
    return qrSaveChainRef.current;
  }

  async function flushQrSave() {
    clearTimeout(qrTimerRef.current);
    if (qrDirtyRef.current) {
      await persistQrNow(letterRef.current.qrCard);
    } else {
      await qrSaveChainRef.current.catch(() => {});
    }
  }

  function handleQrChange(nextQr) {
    const clean = normalizeQrCard(nextQr);
    const nextLetter = { ...letterRef.current, qrCard: clean };
    letterRef.current = nextLetter;
    setLetter(nextLetter);
    qrDirtyRef.current = true;
    clearTimeout(qrTimerRef.current);
    qrTimerRef.current = setTimeout(() => {
      persistQrNow(letterRef.current.qrCard).catch(() => {});
    }, 260);
  }

  useEffect(
    () => () => {
      clearTimeout(qrTimerRef.current);
    },
    [],
  );

  function finish() {
    setConfirming(false);
    run(async () => {
      await flushQrSave();
      const cur = letterRef.current;
      const saved = await api("finish", {
        id: cur.id,
        updated: cur.updated,
        confirmShare: !self,
        openAt: openAtIso,
        opensAt,
      });
      letterRef.current = saved;
      setLetter(saved);
      toast.success(
        opensAt
          ? "Letter sealed for later."
          : self
            ? "Private letter saved."
            : "Shareable link created.",
      );
      document.getElementById("result-title")?.focus();
    });
  }

  /**
   * Seamlessly guarantees a live shareable link exists before downloading or sharing
   * a QR keepsake card, without forcing the sender through an awkward extra step.
   */
  async function ensureShareLink() {
    await flushQrSave();
    const cur = letterRef.current;
    if (cur.token) {
      return location.origin + location.pathname + "#read/" + cur.token;
    }
    const saved = await api("finish", {
      id: cur.id,
      updated: cur.updated,
      confirmShare: true,
    });
    letterRef.current = saved;
    setLetter(saved);
    return location.origin + location.pathname + "#read/" + saved.token;
  }

  async function copy(targetLink = link) {
    setCopied(false);
    try {
      await navigator.clipboard.writeText(targetLink);
      setCopied(true);
      toast.success("Link copied to clipboard.");
    } catch {
      input.current?.select();
      throw new Error(
        "Clipboard unavailable. Copy the selected link manually.",
      );
    }
  }

  async function handleShareLink() {
    if (!link) return;
    if (canNativeShare) {
      try {
        await navigator.share({
          title: letter.to ? `A letter for ${letter.to}` : "A Letter Closer",
          url: link,
        });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    await copy(link);
  }

  async function handleDownloadQr() {
    if (qrBusy || busy) return;
    setQrBusy(true);
    clearError();
    try {
      const wasDraft = !letterRef.current.token;
      const liveUrl = await ensureShareLink();
      const cur = letterRef.current;
      await downloadQrKeepsakePng({
        url: liveUrl,
        recipient: cur.to,
        config: cur.qrCard,
        letter: cur,
      });
      toast.success(
        wasDraft ? "Shareable link created & QR saved." : "QR card downloaded.",
      );
    } catch (err) {
      toast.error(err?.message || "Could not create QR code. Please try again.");
    } finally {
      setQrBusy(false);
    }
  }

  async function handleShareQr() {
    if (qrBusy || busy) return;
    setQrBusy(true);
    clearError();
    setQrFeedback("");
    try {
      const liveUrl = await ensureShareLink();
      const cur = letterRef.current;
      const blob = await renderQrKeepsakeBlob({
        url: liveUrl,
        recipient: cur.to,
        config: cur.qrCard,
        letter: cur,
      });
      const filename = buildQrFilename(cur.to);
      const isMobileShare =
        typeof navigator !== "undefined" &&
        (Boolean(navigator.userAgentData?.mobile) ||
          /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "") ||
          Boolean(window.matchMedia?.("(pointer: coarse)")?.matches));

      // 1. Mobile devices & touch tablets: native OS Web Share API with PNG file
      if (isMobileShare && canNativeShare) {
        try {
          const file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title: cur.to ? `A letter for ${cur.to}` : "A Letter Closer",
              files: [file],
              url: liveUrl,
            });
            setQrFeedback("Shared");
            return;
          }
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }

      // 2. Desktop browsers: copy high-res PNG QR card directly to clipboard for instant paste
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.clipboard?.write === "function" &&
        typeof window.ClipboardItem === "function"
      ) {
        try {
          await navigator.clipboard.write([
            new window.ClipboardItem({ "image/png": blob }),
          ]);
          setQrFeedback("QR card copied");
          toast.success("QR card copied to clipboard.");
          return;
        } catch {
          // Fall through gracefully to native share or clipboard link copy
        }
      }

      // 3. Fallback: Web Share API (file or URL) when available
      if (canNativeShare) {
        try {
          await navigator.share({
            title: cur.to ? `A letter for ${cur.to}` : "A Letter Closer",
            url: liveUrl,
          });
          setQrFeedback("Shared");
          return;
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }

      // 4. Universal fallback: copy live shareable link to clipboard
      await navigator.clipboard.writeText(liveUrl);
      setQrFeedback("Link copied");
      toast.success("Link copied to clipboard.");
    } catch (err) {
      toast.error(err?.message || "Could not share QR. Please try again.");
    } finally {
      setQrBusy(false);
    }
  }

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied]);
  useEffect(() => {
    if (!qrFeedback) return;
    const timer = setTimeout(() => setQrFeedback(""), 3000);
    return () => clearTimeout(timer);
  }, [qrFeedback]);
  const sealedOpenMs = letter.sealed
    ? letter.openAt
      ? Date.parse(letter.openAt)
      : Number(letter.opensAt || 0)
    : 0;
  const sealedNow = useLiveCountdown(sealedOpenMs || undefined);
  const sealedReady = Boolean(letter.sealed && sealedOpenMs > 0 && sealedNow >= sealedOpenMs);

  if (sealedReady) return <TimeCapsule letter={letter} />;

  if (letter.sealed) {
    const sealedLabel = formatSealedDateTime(sealedOpenMs);
    const countdownText = formatCountdown(sealedOpenMs, sealedNow);
    return (
      <>
        <h1 id="result-title" tabIndex={-1}>
          Sealed for your future self
        </h1>
        <div className="display preview step5-layout">
          <div className="finished step5-preview-col">
            <div className="step5-sealed-stage">
              <div className="step5-sealed-envelope" aria-hidden="true">
                <Envelope d={letter} />
              </div>
              <p className="step5-sealed-countdown" role="status" aria-live="off">
                <Clock3 aria-hidden="true" />
                <span>{countdownText}</span>
              </p>
            </div>
          </div>

          <div
            className="delivery step5-delivery-card is-sealed-capsule"
            role="region"
            aria-label="Time capsule reminder"
          >
            <div className="step5-env-head is-compact">
              <h2 className="step5-recipient-title tc-sealed-heading">
                Sealed until {sealedLabel}
              </h2>
            </div>

            <div className="step5-self-panel">
              <CalendarReminderActions
                openAt={letter.openAt || new Date(sealedOpenMs).toISOString()}
                token={letter.token}
                title="For myself"
              />
              <a
                className="stationery-button is-quiet full tc-letters-link"
                href="#letters"
              >
                <BookHeart aria-hidden="true" />
                <span>My Letters</span>
              </a>
            </div>
          </div>
        </div>
      </>
    );
  }
  function submit(e) {
    e.preventDefault();
    clearError();
    if (self && date !== null) {
      const parsed = parsedOpenDate ? parsedOpenDate.getTime() : NaN;
      if (!date || Number.isNaN(parsed) || parsed <= Date.now()) {
        setDateError("Choose a future date and time.");
        dateRef.current?.focus();
        return;
      }
      setDateError(null);
    }
    if (self && date === null) finish();
    else setConfirming(true);
  }
  return (
    <>
      {draft && (
        <Progress
          step={4}
          draftId={letter.id}
          saved="Saved"
          navigate={(p) => go(p + "/" + letter.id)}
        />
      )}
      <h1 id="result-title" tabIndex={-1}>
        {draft
          ? "Preview your letter"
          : self
            ? "Saved privately"
            : "Your shared letter"}
      </h1>
      <div className="display preview step5-layout">
        {/* Left Column: Authentic Letter Sheet & Compact Keepsakes Showcase */}
        <div className="finished step5-preview-col">
          <div className="step5-paper-wrap">
            <Paper letter={letter} preview />
          </div>
          <Keepsakes d={letter} compact />
        </div>

        {/* Right Column: Sticky Editorial Delivery Studio Card */}
        <div
          className="delivery step5-delivery-card"
          role="region"
          aria-label="Letter delivery"
        >
          <div className="step5-env-head">
            <button
              type="button"
              className="step5-env-trigger"
              aria-label="Preview letter opening"
              onClick={() => openPreviewRef.current?.()}
            >
              <Envelope d={letter} />
            </button>
            <h2 className="step5-recipient-title" dir="auto">
              {self ? "For myself" : `For ${letter.to}`}
            </h2>
            <TestOpening
              d={letter}
              label="Test opening"
              openRef={openPreviewRef}
            />
          </div>

          <Alert error={error} onDismiss={clearError} />

          {self ? (
            <div className="step5-self-panel">
              {draft ? (
                <form onSubmit={submit} noValidate>
                  <fieldset disabled={busy}>
                    <Schedule
                      value={date}
                      error={dateError}
                      inputRef={dateRef}
                      change={(val) => {
                        setDate(val);
                        if (dateError) setDateError(null);
                      }}
                    />
                    <button
                      className="primary full step5-primary-btn"
                      disabled={
                        busy ||
                        (date !== null &&
                          (!opensAt || Number.isNaN(opensAt) || opensAt <= Date.now()))
                      }
                    >
                      {date !== null ? <CalendarDays /> : <Lock />}
                      {date !== null ? "Seal for later" : "Save to My Letters"}
                    </button>
                  </fieldset>
                </form>
              ) : (
                <a className="button primary full step5-primary-btn" href="#letters">
                  <BookHeart />
                  My Letters
                </a>
              )}
              <p className="step5-privacy-note">
                {date !== null
                  ? "Stays sealed in My Letters until this date."
                  : "Private in My Letters."}
              </p>
            </div>
          ) : (
            <div className="step5-delivery-body">
              {/* Segmented Delivery Method Switcher: Link | QR Code */}
              <div
                className="step5-delivery-tabs"
                role="tablist"
                aria-label="Delivery method"
              >
                <span
                  className={`step5-delivery-thumb${deliveryTab === "qr" ? " is-right" : ""}`}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveryTab === "link"}
                  className="step5-delivery-tab"
                  onClick={() => setDeliveryTab("link")}
                >
                  <Link2 aria-hidden="true" />
                  <span>Link</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={deliveryTab === "qr"}
                  className="step5-delivery-tab"
                  onClick={() => setDeliveryTab("qr")}
                >
                  <QrCode aria-hidden="true" />
                  <span>QR Code</span>
                </button>
              </div>

              {deliveryTab === "link" ? (
                <div className="step5-tab-panel" role="tabpanel">
                  {draft ? (
                    <form onSubmit={submit} noValidate>
                      <fieldset disabled={busy}>
                        <button className="primary full step5-primary-btn">
                          <Link2 aria-hidden="true" />
                          Create shareable link
                        </button>
                      </fieldset>
                    </form>
                  ) : (
                    link && (
                      <div className="step5-link-ready">
                        <div className="step5-link-row">
                          <input
                            className="step5-link-field"
                            ref={input}
                            aria-label="Share link"
                            value={link}
                            readOnly
                            onFocus={(e) => e.target.select()}
                          />
                          <button
                            type="button"
                            className="primary step5-copy-btn"
                            aria-live="polite"
                            onClick={() => run(() => copy(link))}
                            disabled={busy}
                          >
                            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                            <span>{copied ? "Copied!" : "Copy link"}</span>
                          </button>
                          {canNativeShare && (
                            <button
                              type="button"
                              className="step5-share-icon-btn"
                              aria-label="Share via device"
                              title="Share"
                              onClick={() => run(handleShareLink)}
                              disabled={busy}
                            >
                              <Share2 aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        {["localhost", "127.0.0.1"].includes(
                          location.hostname,
                        ) && (
                          <small className="step5-local-note">
                            Local preview links open on this computer only.
                          </small>
                        )}
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="step5-tab-panel is-qr" role="tabpanel">
                  <button
                    type="button"
                    className="step5-qr-card-hit"
                    aria-label="Customize QR keepsake card"
                    onClick={() => setQrModalOpen(true)}
                  >
                    <QrKeepsakeCard
                      value={qrPreviewValue}
                      recipient={letter.to}
                      config={qrConfig}
                      letter={letter}
                      compact
                    />
                  </button>
                  <button
                    type="button"
                    className="step5-customize-qr-btn"
                    onClick={() => setQrModalOpen(true)}
                  >
                    <SlidersHorizontal aria-hidden="true" />
                    <span>Customize QR</span>
                  </button>
                  <div className="step5-qr-actions">
                    <button
                      type="button"
                      className="primary step5-qr-primary"
                      disabled={qrBusy || busy}
                      onClick={handleDownloadQr}
                    >
                      <Download aria-hidden="true" />
                      <span>{qrBusy ? "Preparing…" : "Download QR"}</span>
                    </button>
                    <button
                      type="button"
                      className="step5-qr-secondary"
                      aria-live="polite"
                      disabled={qrBusy || busy}
                      onClick={handleShareQr}
                    >
                      {qrFeedback ? (
                        <Check aria-hidden="true" />
                      ) : (
                        <Share2 aria-hidden="true" />
                      )}
                      <span>{qrFeedback || "Share"}</span>
                    </button>
                  </div>
                </div>
              )}

              <p className="step5-privacy-note">
                Anyone with this link or QR can open your letter. Manage access
                anytime in{" "}
                <a className="step5-inline-link" href="#letters">
                  My Letters
                </a>
                .
              </p>
            </div>
          )}
        </div>
      </div>
      <QrPersonalizationModal
        open={qrModalOpen}
        value={qrPreviewValue}
        recipient={letter.to}
        letter={letter}
        config={qrConfig}
        onChange={handleQrChange}
        onClose={() => {
          setQrModalOpen(false);
          flushQrSave().catch(() => {});
        }}
      />
      {confirming && self && (
        <Confirm
          title="Seal your letter?"
          confirm="Seal letter"
          cancel={() => setConfirming(false)}
          accept={finish}
        >
          You won’t be able to read this letter until {showDate(opensAt)}. After
          sealing, you can add a calendar reminder with the direct link to open
          it.
        </Confirm>
      )}
      {confirming && !self && (
        <Confirm
          title="Create a shareable link?"
          confirm="Create link"
          cancel={() => setConfirming(false)}
          accept={finish}
        >
          Anyone with this link can read your letter and access its gifts and
          media.{" "}
          {letter.psMode === "pin" && letter.ps?.trim() && "Only the P.S. requires a PIN. "}
          You can revoke access anytime in My Letters. Nothing will be sent automatically.
        </Confirm>
      )}
    </>
  );
}

export function Compose({ page, initial }) {
  const [d, setData] = useState(initial);
  const dRef = useRef(initial);
  dRef.current = d;
  const [save, setSave] = useState({ status: "Saved", error: null });
  const [write] = useState(() =>
    draftWriter(initial, (status, error) => setSave({ status, error })),
  );
  const [transferBusy, uploading] = useState(false);
  async function transfer(
    file,
    remove,
    rights,
    purpose = "",
    { batch = false, nonBlocking = false } = {},
  ) {
    if (!nonBlocking) uploading(true);
    let outcome = null;
    try {
      if (!batch) {
        await flush();
        if (hasUnsaved()) throw Error("Retry the draft save first.");
      }
      await trackTransfer(async () => {
        const version = write.revision();
        const result = file
          ? await uploadMedia(file, dRef.current.id, version, rights, purpose, {
              batch,
            })
          : await api("detach", {
              id: dRef.current.id,
              key: remove.key,
              updated: version,
            });
        write.advance(result.updated);
        const merged = {
          ...dRef.current,
          assets: result.assets ?? dRef.current.assets,
          updated: Math.max(dRef.current.updated || 0, result.updated || 0),
        };
        dRef.current = merged;
        setData(merged);
        outcome = result;
      });
      return outcome;
    } finally {
      if (!nonBlocking) uploading(false);
    }
  }
  const [leaving, setLeaving] = useState(false);
  function change(fields) {
    const value = { ...dRef.current, ...fields };
    dRef.current = value;
    setData(value);
    write(value);
  }
  async function next(page) {
    setLeaving(true);
    await flush();
    if (hasUnsaved()) {
      setLeaving(false);
      document
        .querySelector(".save-state")
        ?.scrollIntoView({ block: "center" });
    } else go(page + "/" + d.id);
  }
  if (page === "preview" || initial.status !== "draft")
    return (
      <div className="workspace">
        <Preview initial={initial} />
      </div>
    );
  const step = routes.indexOf(page);
  const props = {
    d,
    change,
    back: () => next(routes[step - 1]),
    next: () => next(routes[step + 1]),
  };
  return (
    <div
      className={
        "workspace " +
        (page === "write"
          ? "writing"
          : page === "style"
            ? "is-stationery"
            : page === "extras"
              ? "is-extras"
              : "")
      }
    >
      <fieldset disabled={leaving || transferBusy}>
        <Progress
          step={step}
          draftId={d.id}
          saved={transferBusy ? "Saving…" : save.status}
          retry={() => change({})}
          navigate={next}
          ready={!unfinished(d)}
        />
        <Alert
          error={save.error}
          autoDismissMs={save.error?.status === 409 ? 0 : 3000}
          onDismiss={() => setSave((s) => ({ ...s, error: null }))}
        />
        {save.error?.status === 409 && (
          <p className="conflict">
            Copy your unsaved text before{" "}
            <button className="text-link" onClick={() => location.reload()}>
              reloading the letter
            </button>
            .
          </p>
        )}
        {page === "write" && <Editor {...props} submit={props.next} />}
        {page === "style" && <Stationery {...props} />}
        {page === "extras" && (
          <Extras {...props} transfer={transfer} busy={transferBusy} />
        )}
        {page === "opening" && <Opening {...props} />}
      </fieldset>
    </div>
  );
}

export function CreateLetter({ onStart }) {
  const [draft, setDraft] = useState(() => ({
    ...blankLetter("someone"),
    pinned: [],
  }));
  const toast = useToast();
  const { run, error, clearError, busy } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });

  function switchKind(nextKind) {
    setDraft((prev) => {
      if (prev.kind === nextKind) return prev;
      if (nextKind === "self") {
        return {
          ...prev,
          kind: "self",
          to: "Myself",
          greeting: prev.greeting.trim() ? prev.greeting : "Dear me,",
        };
      }
      return {
        ...prev,
        kind: "someone",
        to: prev.to === "Myself" ? "" : prev.to,
        greeting: prev.greeting === "Dear me," ? "" : prev.greeting,
      };
    });
  }

  function submitDraft(targetStep = "style") {
    run(() => onStart(draft, targetStep));
  }

  return (
    <div className="workspace writing">
      <fieldset disabled={busy}>
        <Progress
          step={0}
          draftId="__create__"
          saved={busy ? "Saving…" : null}
          retry={() => {}}
          navigate={(target) => {
            if (target !== "write") submitDraft(target);
          }}
          ready={!unfinished(draft)}
        />
        <Alert error={error} onDismiss={clearError} />
        <Editor
          d={draft}
          change={(fields) => setDraft((prev) => ({ ...prev, ...fields }))}
          submit={() => submitDraft("style")}
          headerExtra={
            <div className="kind-switch-wrap">
              <div
                className="kind-switch"
                role="group"
                aria-label="Who is this letter for"
              >
                <button
                  type="button"
                  className={draft.kind === "someone" ? "is-active" : ""}
                  aria-pressed={draft.kind === "someone"}
                  onClick={() => switchKind("someone")}
                >
                  Write to someone
                </button>
                <button
                  type="button"
                  className={draft.kind === "self" ? "is-active" : ""}
                  aria-pressed={draft.kind === "self"}
                  onClick={() => switchKind("self")}
                >
                  Write to myself
                </button>
              </div>
            </div>
          }
        />
      </fieldset>
    </div>
  );
}
