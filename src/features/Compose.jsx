import React, { useState, useRef, useEffect } from "react";
import {
  Check,
  CloudCheck,
  CircleAlert,
  LoaderCircle,
  Lock,
  Link2,
  ArrowRight,
  PenLine,
  Copy,
  BookHeart,
  CalendarDays,
  Sparkles,
} from "lucide-react";
import { Schedule, TimeCapsule, showDate } from "./Schedule";
import { signMarks, signStyles } from "../../shared/catalog.mjs";
import { blankLetter, limits, unfinished } from "../../shared/model.mjs";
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
  CursiveSignature,
  Envelope,
  FountainPenArt,
  HandwrittenSignature,
  SignMark,
} from "../components/Art";

const routes = ["write", "style", "extras", "opening", "preview"];
const stages = ["Letter", "Stationery", "Gifts & media", "Opening", "Preview"];
function Progress({ step, saved, retry, navigate, ready = true }) {
  const Icon =
    saved === "Saved"
      ? CloudCheck
      : saved === "Unsaved"
        ? CircleAlert
        : LoaderCircle;
  return (
    <div className="trail">
      <nav aria-label="Letter progress">
        {stages.map((name, i) => (
          <button
            key={name}
            aria-label={"Go to " + name}
            disabled={i === step || (!ready && i > 0)}
            aria-current={i === step ? "step" : undefined}
            className={i < step ? "done" : ""}
            onClick={() => navigate(routes[i])}
          >
            <span>{i < step ? <Check /> : i + 1}</span>
            <b>{name}</b>
          </button>
        ))}
      </nav>
      {saved && (
        <div className="save-state">
          <span role="status">
            <Icon />
            {saved}
          </span>
          {saved === "Unsaved" && (
            <button className="text-link" onClick={retry}>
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

const activeSignStyles = signStyles.filter((style) => style !== "None");
const activeSignMarks = signMarks.filter((mark) => mark !== "None");

const GREETING_PREFIXES = ["Dear ", "Dearest ", "My dearest ", "Hey "];

function greetingPresets(self, toName) {
  if (self) {
    return [
      "Dear me,",
      "Dear future me,",
      "Note to self,",
      "Hey you,",
      "To who I’m becoming,",
    ];
  }
  const clean = toName.trim();
  const who = clean || "you";
  return [
    `Dear ${who},`,
    `Dearest ${who},`,
    `My dearest ${who},`,
    `Hey ${who},`,
    "To my favorite person,",
    "Thinking of you,",
  ];
}

function openingPresets(self) {
  if (self) {
    return [
      "Writing this down so I remember how today felt.",
      "A quiet reminder of how far I’ve already come.",
      "Take a slow breath before reading the rest of this.",
      "I hope things feel a little lighter when you read this.",
    ];
  }
  return [
    "I’ve been meaning to put this into words for a while.",
    "Just wanted to send a quiet note to brighten your day.",
    "Something happened today that reminded me of you right away.",
    "Thank you for always being someone I can count on.",
    "No big reason for this letter, I just wanted you to have it.",
  ];
}

function closingPresets(self) {
  if (self) {
    return [
      "With kindness,",
      "Rooting for you,",
      "Always,",
      "Love, me",
      "Keep going,",
    ];
  }
  return [
    "With love,",
    "Always yours,",
    "Warmly,",
    "Forever grateful,",
    "Yours truly,",
    "With all my heart,",
  ];
}

function syncGreetingWithRecipient(prevTo, nextTo, currentGreeting) {
  const cur = (currentGreeting || "").trim();
  const oldName = (prevTo || "").trim();
  const newName = (nextTo || "").trim();
  if (!cur) {
    return newName ? `Dear ${newName},` : "";
  }
  for (const prefix of GREETING_PREFIXES) {
    if (
      (oldName && cur === `${prefix}${oldName},`) ||
      cur === `${prefix}you,`
    ) {
      return newName ? `${prefix}${newName},` : "";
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
  mirror.style.width = `${elRect.width}px`;
  const isTextarea = inputEl.tagName === "TEXTAREA";
  mirror.style.whiteSpace = isTextarea ? "pre-wrap" : "pre";
  mirror.style.wordWrap = isTextarea ? "break-word" : "normal";
  mirror.style.overflowWrap = isTextarea ? "break-word" : "normal";

  const pos =
    typeof inputEl.selectionStart === "number"
      ? inputEl.selectionStart
      : inputEl.value.length;
  mirror.textContent = inputEl.value.slice(0, pos);
  const probe = document.createElement("span");
  probe.textContent = "\u200b";
  mirror.appendChild(probe);

  const lineH =
    probe.offsetHeight ||
    parseFloat(cs.lineHeight) ||
    parseFloat(cs.fontSize) * 1.3;
  const rawX =
    elRect.left - sheetRect.left + probe.offsetLeft - inputEl.scrollLeft;
  const rawY =
    elRect.top -
    sheetRect.top +
    probe.offsetTop -
    inputEl.scrollTop +
    lineH * 0.78;

  const padX = Math.min(26, sheetRect.width * 0.08);
  return {
    x: +Math.max(padX, Math.min(sheetRect.width - 18, rawX + 2)).toFixed(1),
    y: +Math.max(26, Math.min(sheetRect.height - 18, rawY)).toFixed(1),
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
      Math.min(sheetRect.width - 20, rect.right - sheetRect.left + 4),
    ).toFixed(1),
    y: +Math.max(
      34,
      Math.min(sheetRect.height - 20, rect.bottom - sheetRect.top - 8),
    ).toFixed(1),
  };
}

function PinSetter({ value = "", error = null, onChange, firstInputRef }) {
  const refs = [
    firstInputRef,
    useRef(null),
    useRef(null),
    useRef(null),
  ];
  const digits = [0, 1, 2, 3].map((i) => value[i] || "");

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
    if (idx + clean.length <= 3) refs[focusIdx].current?.focus();
  }

  function handleKeyDown(idx, e) {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      const next = [...digits];
      next[idx - 1] = "";
      commit(next);
      refs[idx - 1].current?.focus();
    } else if (e.key === "ArrowLeft" && idx > 0) {
      refs[idx - 1].current?.focus();
    } else if (e.key === "ArrowRight" && idx < 3) {
      refs[idx + 1].current?.focus();
    }
  }

  function handlePaste(e) {
    const pasted = (e.clipboardData?.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    refs[Math.min(3, pasted.length)].current?.focus();
  }

  return (
    <div className={`ps-pin-setter${error ? " is-invalid" : ""}`}>
      <span className="ps-pin-setter-label">Set a 4-digit unlock PIN</span>
      <div
        className="ps-pin-boxes"
        role="group"
        aria-label="Set 4-digit PIN"
        onPaste={handlePaste}
      >
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={refs[i]}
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
      {error && (
        <p id="letter-ps-pin-error" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function Editor({ d, change, submit, headerExtra = null }) {
  const self = d.kind === "self";
  const count = d.message.match(/\S+/gu)?.length || 0;
  const [fieldErrors, setFieldErrors] = useState({});
  const [presetTab, setPresetTab] = useState("Greetings");
  const [psOpen, setPsOpen] = useState(false);

  const sheetRef = useRef(null);
  const toRef = useRef(null);
  const senderRef = useRef(null);
  const greetingRef = useRef(null);
  const message = useRef(null);
  const signatureRef = useRef(null);
  const psRef = useRef(null);
  const psPinFirstRef = useRef(null);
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

  const greetings = greetingPresets(self, d.to);
  const openings = openingPresets(self);
  const closings = closingPresets(self);
  const hasHandSign = Array.isArray(d.handSign) && d.handSign.length > 0;
  const hasMark = Boolean(d.signMark && d.signMark !== "None");
  const hasPS = Boolean(d.ps && d.ps.trim());
  const psMode = d.psMode === "pin" ? "pin" : "scratch";
  const psPin = d.psPin || "";
  const activeStyle =
    d.signStyle && d.signStyle !== "None" ? d.signStyle : "None";
  const senderTrim = (d.sender || "").trim();
  const signTextTrim = (d.signText || "").trim();
  const effectiveSignText = signTextTrim || senderTrim;
  const cursiveText = activeStyle !== "None" ? effectiveSignText : "";
  const specimenLabel = effectiveSignText || "Your Name";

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

  const stepPen = (now) => {
    const p = penPhysRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reduced) {
      p.curX = p.targetX;
      p.curY = p.targetY;
      p.strokeEnergy = 0;
      p.curRot = p.mode === "idle" ? 11 : 2.5;
      p.curOpacity = p.mode === "idle" ? 0.66 : 1;
      applyPenDOM(p, 0, p.mode === "poised" ? -2.5 : 0, p.curRot, p.curOpacity);
      rafRef.current = 0;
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
    const box = message.current;
    const sheet = sheetRef.current;
    function syncLayout() {
      if (box) {
        box.style.height = "auto";
        box.style.height = Math.max(266, box.scrollHeight + 2) + "px";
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
        const target =
          signPreviewRef.current?.querySelector(".cursive-sig-ink") ||
          signPreviewRef.current;
        const coords = measureElementTipInSheet(target, sheetRef.current);
        if (coords) setPenTarget(coords, penPhysRef.current.mode);
      } else {
        setPenTarget(restCoords(), "idle", !penPhysRef.current.ready);
      }
    }
    syncLayout();
    window.addEventListener("resize", syncLayout);
    let ro;
    if (sheet && typeof ResizeObserver === "function") {
      ro = new ResizeObserver(syncLayout);
      ro.observe(sheet);
    }
    return () => {
      window.removeEventListener("resize", syncLayout);
      ro?.disconnect();
    };
  }, [d.message, d.greeting, d.signature, cursiveText, d.ps, psOpen, psMode]);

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

  function handleRecipientChange(nextTo) {
    clearErr("to", nextTo.trim());
    const nextFields = { to: nextTo };
    const syncedGreeting = syncGreetingWithRecipient(d.to, nextTo, d.greeting);
    if (syncedGreeting !== null) {
      nextFields.greeting = syncedGreeting;
    }
    change(nextFields);
  }

  function handleSenderChange(nextSender) {
    const prevTrim = (d.sender || "").trim();
    const nextTrim = nextSender.trim();
    const nextFields = { sender: nextSender };
    if (!prevTrim && nextTrim && !(d.signature || "").trim()) {
      nextFields.signature = self ? "With kindness," : "With love,";
    } else if (
      prevTrim &&
      !nextTrim &&
      ((!self && d.signature === "With love,") ||
        (self && d.signature === "With kindness,"))
    ) {
      nextFields.signature = "";
    }
    change(nextFields);
  }

  function applyOpeningPreset(phrase) {
    const current = d.message || "";
    const trimmedStart = current.trimStart();
    let nextMessage;
    const matchedPrev = openings.find((op) => trimmedStart.startsWith(op));
    if (!current.trim()) {
      nextMessage = phrase + " ";
    } else if (matchedPrev) {
      const rest = trimmedStart.slice(matchedPrev.length).trimStart();
      nextMessage = rest ? `${phrase} ${rest}` : `${phrase} `;
    } else {
      nextMessage = `${phrase}\n\n${trimmedStart}`;
    }
    clearErr("message", nextMessage.trim());
    change({ message: nextMessage });
    requestAnimationFrame(() => {
      const el = message.current;
      if (el) {
        const pos = phrase.length + 1;
        el.focus();
        el.setSelectionRange?.(
          Math.min(pos, nextMessage.length),
          Math.min(pos, nextMessage.length),
        );
        trackFieldPen(el, true);
      }
    });
  }

  const activeOpening = openings.find((op) =>
    (d.message || "").trimStart().startsWith(op),
  );

  const penFieldHandlers = (ref) => ({
    onFocus: (e) => trackFieldPen(e.currentTarget, false),
    onClick: (e) => trackFieldPen(e.currentTarget, false),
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
    onBlur: parkPenLater,
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const nextErrors = {};
        if (!self && !d.to.trim())
          nextErrors.to = "Add the recipient’s name.";
        if (!d.message.trim())
          nextErrors.message = "Write your message before continuing.";
        if (hasPS && psMode === "pin" && !/^\d{4}$/.test(psPin))
          nextErrors.psPin = "Enter a 4-digit PIN for your hidden P.S.";
        if (nextErrors.to || nextErrors.message || nextErrors.psPin) {
          setFieldErrors(nextErrors);
          if (nextErrors.to) toRef.current?.focus();
          else if (nextErrors.message) message.current?.focus();
          else {
            setPsOpen(true);
            requestAnimationFrame(() => psPinFirstRef.current?.focus());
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
              <label htmlFor={self ? undefined : "letter-to"}>To</label>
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
                  {...penFieldHandlers(toRef)}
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
              <label htmlFor="letter-sender">From</label>
              <input
                ref={senderRef}
                id="letter-sender"
                name="sender"
                dir="auto"
                maxLength={limits.sender}
                placeholder="Your name"
                value={d.sender}
                autoComplete="off"
                {...penFieldHandlers(senderRef)}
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
              Greeting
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
              {...penFieldHandlers(greetingRef)}
              onChange={(e) => {
                const el = e.currentTarget;
                change({ greeting: el.value });
                requestAnimationFrame(() => trackFieldPen(el, true));
              }}
            />
          </div>

          {/* Uninterrupted fine-ruled cotton-paper letter body */}
          <div
            className={`letter-prose-block${fieldErrors.message ? " is-invalid" : ""}`}
          >
            <label htmlFor="letter-message" className="sr-only">
              Message
            </label>
            <textarea
              ref={message}
              id="letter-message"
              name="message"
              className="letter-prose-input"
              dir="auto"
              maxLength={limits.message}
              placeholder="Begin your letter…"
              required
              value={d.message}
              autoComplete="off"
              aria-invalid={Boolean(fieldErrors.message) || undefined}
              aria-describedby={
                fieldErrors.message ? "letter-message-error" : undefined
              }
              {...penFieldHandlers(message)}
              onChange={(e) => {
                const el = e.currentTarget;
                clearErr("message", el.value.trim());
                change({ message: el.value });
                requestAnimationFrame(() => trackFieldPen(el, true));
              }}
            />
            {fieldErrors.message && (
              <p id="letter-message-error" className="field-error">
                {fieldErrors.message}
              </p>
            )}
          </div>

          {/* Closing + Live Reactive Signature Slot + Designated Emblem Seal Slot */}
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
                  placeholder={self ? "With kindness," : "With love,"}
                  value={d.signature}
                  autoComplete="off"
                  {...penFieldHandlers(signatureRef)}
                  onChange={(e) => {
                    const el = e.currentTarget;
                    change({ signature: el.value });
                    requestAnimationFrame(() => trackFieldPen(el, true));
                  }}
                />

                {(cursiveText || hasHandSign || senderTrim) && (
                  <div ref={signPreviewRef} className="letter-signoff-live">
                    {cursiveText ? (
                      <div className="letter-cursive-row" key={activeStyle}>
                        <CursiveSignature
                          text={cursiveText}
                          styleName={activeStyle}
                          className="editor-cursive-preview"
                        />
                      </div>
                    ) : (
                      hasHandSign && (
                        <HandwrittenSignature
                          strokes={d.handSign}
                          className="editor-hand-preview"
                        />
                      )
                    )}
                    {senderTrim && (
                      <div className="letter-signoff-name">
                        <span>{senderTrim}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {hasMark && (
                <div className="letter-emblem-slot" aria-label="Selected personal mark">
                  <SignMark
                    type={d.signMark}
                    className="letter-signoff-mark"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Rebuilt Dual-Mode Hidden P.S. directly at the foot of the letter sheet */}
          <div className="letter-ps-section">
            {!psOpen ? (
              <div className="letter-ps-bar">
                <div className="letter-ps-bar-copy">
                  <span className="letter-ps-tag">Hidden P.S.</span>
                  {hasPS ? (
                    <>
                      <span className="letter-ps-snippet">{d.ps.trim()}</span>
                      <span className="letter-ps-mode-note">
                        {psMode === "pin"
                          ? `PIN: ${psPin || "not set"}`
                          : "Scratch to reveal"}
                      </span>
                    </>
                  ) : (
                    <span className="letter-ps-empty">
                      Add a secret postscript unlocked by scratch-off or 4-digit PIN.
                    </span>
                  )}
                </div>
                <div className="letter-ps-bar-actions">
                  {hasPS && (
                    <button
                      type="button"
                      className="tray-link"
                      onClick={() => {
                        clearErr("psPin", true);
                        change({ ps: "", psPin: "" });
                      }}
                    >
                      Remove
                    </button>
                  )}
                  <button
                    type="button"
                    className="letter-ps-toggle"
                    onClick={() => {
                      setPsOpen(true);
                      requestAnimationFrame(() => psRef.current?.focus());
                    }}
                  >
                    {hasPS ? "Edit P.S." : "Add hidden P.S."}
                  </button>
                </div>
              </div>
            ) : (
              <div className="letter-ps-editor-card">
                <div className="letter-ps-editor-head">
                  <span className="letter-ps-tag">Hidden P.S.</span>
                  <div
                    className="ps-mode-switch"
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
                      <Sparkles aria-hidden="true" />
                      Scratch to reveal
                    </button>
                    <button
                      type="button"
                      aria-pressed={psMode === "pin"}
                      onClick={() => change({ psMode: "pin" })}
                    >
                      <Lock aria-hidden="true" />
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
                  className="letter-ps-textarea"
                  rows={2}
                  dir="auto"
                  maxLength={limits.ps}
                  placeholder="P.S. Look inside the little envelope tucked in your journal…"
                  value={d.ps || ""}
                  {...penFieldHandlers(psRef)}
                  onChange={(e) => {
                    const el = e.currentTarget;
                    change({ ps: el.value });
                    requestAnimationFrame(() => trackFieldPen(el, true));
                  }}
                />

                {psMode === "pin" && (
                  <PinSetter
                    value={psPin}
                    error={fieldErrors.psPin}
                    firstInputRef={psPinFirstRef}
                    onChange={(nextPin) => {
                      if (/^\d{4}$/.test(nextPin)) clearErr("psPin", true);
                      change({ psPin: nextPin });
                    }}
                  />
                )}

                <div className="letter-ps-editor-foot">
                  <small>
                    {(d.ps || "").length} / {limits.ps}
                  </small>
                  <div className="letter-ps-bar-actions">
                    {hasPS && (
                      <button
                        type="button"
                        className="tray-link"
                        onClick={() => {
                          clearErr("psPin", true);
                          change({ ps: "", psPin: "" });
                          setPsOpen(false);
                        }}
                      >
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      className="letter-ps-toggle"
                      onClick={() => setPsOpen(false)}
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Quiet Linen Desk Companion (Quick Phrases, Signature Styles, Personal Marks) */}
        <section
          className="desk-tray"
          aria-label="Quick phrases, signature, and personal mark"
        >
          {/* 1. Ready-Made Quick Phrases organized by category */}
          <div className="tray-section">
            <div className="tray-section-head">
              <h2>Quick Phrases</h2>
            </div>
            <div
              className="preset-tabs"
              role="tablist"
              aria-label="Quick phrase categories"
            >
              {["Greetings", "Openings", "Closings"].map((tabName) => (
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

            {presetTab === "Greetings" && (
              <div
                className="preset-list"
                role="group"
                aria-label="Greeting presets"
              >
                {greetings.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    className={`preset-btn${d.greeting.trim() === phrase ? " is-selected" : ""}`}
                    onClick={() => {
                      change({ greeting: phrase });
                      requestAnimationFrame(() => {
                        const el = greetingRef.current;
                        if (el) {
                          el.setSelectionRange?.(phrase.length, phrase.length);
                          trackFieldPen(el, true);
                        }
                      });
                    }}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            )}

            {presetTab === "Openings" && (
              <div
                className="preset-list is-stacked"
                role="group"
                aria-label="Opening presets"
              >
                {openings.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    className={`preset-btn${activeOpening === phrase ? " is-selected" : ""}`}
                    onClick={() => applyOpeningPreset(phrase)}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            )}

            {presetTab === "Closings" && (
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
                    onClick={() => {
                      change({ signature: phrase });
                      requestAnimationFrame(() => {
                        const el = signatureRef.current;
                        if (el) {
                          el.setSelectionRange?.(phrase.length, phrase.length);
                          trackFieldPen(el, true);
                        }
                      });
                    }}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Authentic Natural E-Signature Generator */}
          <div className="tray-section">
            <div className="tray-section-head">
              <h2>Signature</h2>
              {activeStyle !== "None" && (
                <button
                  type="button"
                  className="tray-link"
                  onClick={() => change({ signStyle: "None" })}
                >
                  Plain text
                </button>
              )}
            </div>

            <div className="tray-field">
              <label htmlFor="letter-sign-text">
                Name or initials to sign
              </label>
              <input
                id="letter-sign-text"
                name="signText"
                dir="auto"
                maxLength={limits.signText}
                placeholder={senderTrim || "e.g., Clara, C. M., or nickname"}
                value={d.signText || ""}
                autoComplete="off"
                onFocus={() => {
                  if (cursiveText) trackSignaturePen(false);
                }}
                onBlur={parkPenLater}
                onChange={(e) => {
                  const val = e.target.value;
                  const next = { signText: val };
                  if (val.trim() && activeStyle === "None") {
                    next.signStyle = "Classic";
                  }
                  change(next);
                  if (val.trim() || senderTrim) trackSignaturePen(true);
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
                      if (nextStyle !== "None" && effectiveSignText) {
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

          {/* 3. Rebuilt Chibi-Shaded Personal Marks */}
          <div className="tray-section">
            <div className="tray-section-head">
              <h2>Personal mark</h2>
              {hasMark && (
                <button
                  type="button"
                  className="tray-link"
                  onClick={() => change({ signMark: "None" })}
                >
                  Remove
                </button>
              )}
            </div>
            <div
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
          </div>
        </section>
      </div>

      <div className="bar">
        <div className="count">
          {count} {count === 1 ? "word" : "words"}
          {d.message.length > 11000 && (
            <small>
              {" "}
              · {limits.message - d.message.length} characters left
            </small>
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
  const [confirming, setConfirming] = useState(false);
  const [date, setDate] = useState(null);
  const [dateError, setDateError] = useState(null);
  const dateRef = useRef(null);
  const opensAt = date ? new Date(date).getTime() : undefined;
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const { busy, run, error, clearError } = useAction({
    onSystemError: (msg) => toast.error(msg),
  });
  const self = letter.kind === "self",
    draft = letter.status === "draft";
  const link = letter.token
    ? location.origin + location.pathname + "#read/" + letter.token
    : null;
  const input = useRef();
  function finish() {
    setConfirming(false);
    run(async () => {
      const saved = await api("finish", {
        id: letter.id,
        updated: letter.updated,
        confirmShare: !self,
        opensAt,
      });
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
  async function copy() {
    setCopied(false);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Link copied to clipboard.");
    } catch {
      input.current.select();
      throw new Error(
        "Clipboard unavailable. Copy the selected link manually.",
      );
    }
  }
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied]);
  if (letter.sealed) return <TimeCapsule letter={letter} />;
  function submit(e) {
    e.preventDefault();
    clearError();
    if (self && date !== null) {
      const parsed = date ? new Date(date).getTime() : NaN;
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
      <div className="display preview">
        <div className="finished">
          <Paper letter={letter} />
          <Keepsakes d={letter} />
        </div>
        <div className="delivery">
          <Envelope d={letter} />
          <TestOpening d={letter} />
          <h2>{self ? "For myself" : "For " + letter.to}</h2>
          <p>
            {self ? (
              <>
                <Lock /> Only you can read this letter in My Letters.
              </>
            ) : (
              <>
                <Link2 /> Anyone with the link can read this letter and access
                its attachments. You can revoke it in My Letters.
              </>
            )}
          </p>
          <Alert error={error} onDismiss={clearError} />
          {draft ? (
            <form onSubmit={submit} noValidate>
              <fieldset disabled={busy}>
                {self && (
                  <Schedule
                    value={date}
                    error={dateError}
                    inputRef={dateRef}
                    change={(val) => {
                      setDate(val);
                      if (dateError) setDateError(null);
                    }}
                  />
                )}
                <button className="primary full">
                  {date !== null ? (
                    <CalendarDays />
                  ) : self ? (
                    <Lock />
                  ) : (
                    <Link2 />
                  )}
                  {date !== null
                    ? "Seal for later"
                    : self
                      ? "Save privately"
                      : "Create shareable link"}
                </button>
                <div className="row edit-actions">
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => go("write/" + letter.id)}
                  >
                    <PenLine />
                    Edit letter
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => go("style/" + letter.id)}
                  >
                    Personalize
                  </button>
                </div>
              </fieldset>
            </form>
          ) : (
            <>
              {link && (
                <>
                  <input
                    className="link-input"
                    ref={input}
                    aria-label="Share link"
                    value={link}
                    readOnly
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    className="primary full"
                    aria-live="polite"
                    onClick={() => run(copy)}
                    disabled={busy}
                  >
                    {copied ? <Check /> : <Copy />}
                    {copied ? "Copied!" : "Copy link"}
                  </button>
                  {["localhost", "127.0.0.1"].includes(location.hostname) && (
                    <small>
                      Local preview links open on this computer only.
                    </small>
                  )}
                </>
              )}
              <a
                className={self ? "button primary" : "text-link"}
                href="#letters"
              >
                <BookHeart />
                My Letters
              </a>
            </>
          )}
        </div>
      </div>
      {confirming && self && (
        <Confirm
          title="Seal your letter?"
          confirm="Seal letter"
          cancel={() => setConfirming(false)}
          accept={finish}
        >
          You won’t be able to read this letter until {showDate(opensAt)}. Only
          you can open it.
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
          media without signing in. You can revoke access in My Letters. Nothing
          will be sent automatically.
        </Confirm>
      )}
    </>
  );
}

export function Compose({ page, initial }) {
  const [d, setData] = useState(initial);
  const [save, setSave] = useState({ status: "Saved", error: null });
  const [write] = useState(() =>
    draftWriter(initial, (status, error) => setSave({ status, error })),
  );
  const [transferBusy, uploading] = useState(false);
  async function transfer(file, remove, rights) {
    uploading(true);
    try {
      await flush();
      if (hasUnsaved()) throw Error("Retry the draft save first.");
      await trackTransfer(async () => {
        const version = write.revision();
        const result = file
          ? await uploadMedia(file, d.id, version, rights)
          : await api("detach", {
              id: d.id,
              key: remove.key,
              updated: version,
            });
        write.advance(result.updated);
        setData((prev) => ({ ...prev, ...result }));
      });
    } finally {
      uploading(false);
    }
  }
  const [leaving, setLeaving] = useState(false);
  function change(fields) {
    const value = { ...d, ...fields };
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
    <div className={"workspace " + (page === "write" ? "writing" : "")}>
      <fieldset disabled={leaving || transferBusy}>
        <Progress
          step={step}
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
