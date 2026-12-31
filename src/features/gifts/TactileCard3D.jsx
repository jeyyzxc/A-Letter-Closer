import React, { useRef } from "react";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)
  );
}

/**
 * Reusable 3D tactile card / studio preview stage wrapper.
 * Drives GPU transform + directional specular sheen + soft ground shadow via CSS variables
 * (zero React re-renders during pointer move) and degrades cleanly under prefers-reduced-motion.
 */
export function TactileCard3D({
  children,
  variant = "card",
  idleMotion = "breathe",
  disabled = false,
  className = "",
}) {
  const hostRef = useRef(null);
  const maxTilt = variant === "stage" ? 9 : 6;

  function handlePointerMove(e) {
    if (disabled || prefersReducedMotion()) return;
    if (e.pointerType === "touch") return;
    const el = hostRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - ny) * maxTilt * 2;
    const ry = (nx - 0.5) * maxTilt * 2;
    el.style.setProperty("--t3d-rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--t3d-ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--t3d-sx", `${(nx * 100).toFixed(1)}%`);
    el.style.setProperty("--t3d-sy", `${(ny * 100).toFixed(1)}%`);
    el.style.setProperty("--t3d-sheen", variant === "stage" ? "0.24" : "0.18");
    el.style.setProperty("--t3d-shx", `${(-ry * 0.7).toFixed(1)}px`);
    el.style.setProperty("--t3d-shy", `${(rx * 0.55).toFixed(1)}px`);
  }

  function handlePointerLeave() {
    const el = hostRef.current;
    if (!el) return;
    el.style.setProperty("--t3d-rx", "0deg");
    el.style.setProperty("--t3d-ry", "0deg");
    el.style.setProperty("--t3d-sx", "50%");
    el.style.setProperty("--t3d-sy", "35%");
    el.style.setProperty("--t3d-sheen", "0");
    el.style.setProperty("--t3d-shx", "0px");
    el.style.setProperty("--t3d-shy", "0px");
  }

  return (
    <div
      ref={hostRef}
      className={[
        "tactile-3d",
        `is-${variant}`,
        idleMotion ? `idle-${idleMotion}` : "",
        disabled ? "is-disabled" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="tactile-3d-inner">
        <div className="tactile-3d-object">{children}</div>
        <span className="tactile-3d-sheen" aria-hidden="true" />
      </div>
      <span className="tactile-3d-shadow" aria-hidden="true" />
    </div>
  );
}
