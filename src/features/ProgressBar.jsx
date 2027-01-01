import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  CircleAlert,
  CloudCheck,
  Eye,
  Gift,
  LoaderCircle,
  MailOpen,
  PenLine,
  Stamp,
} from "lucide-react";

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

export function Progress({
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
        (lastProgress.id === "__create__" &&
          draftId &&
          draftId !== "__create__"));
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
