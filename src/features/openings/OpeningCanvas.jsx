import React, { useEffect, useRef } from "react";
import { createThemeScene, renderThemeFrame } from "./openingThemes";

function isReducedMotion() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)
  );
}

/**
 * High-DPI 60fps HTML5 Canvas renderer shared by:
 * - Step 4 Opening Gallery Cards (`mode="poster"`): renders a vivid static art frame at rest
 *   and animates live on hover/focus (zero idle background CPU!).
 * - Full-Screen Cinematic Opening Overlay (`mode="fullscreen"`): plays the choreographed
 *   opening sequence smoothly over `duration` ms, honoring `prefers-reduced-motion`.
 */
export function OpeningCanvas({
  themeId,
  mode = "poster",
  active = false,
  duration = 2100,
  className = "",
}) {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const dimsRef = useRef({ w: 0, h: 0, theme: "" });
  const startRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function syncSize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width || (mode === "fullscreen" ? window.innerWidth : 240)));
      const h = Math.max(120, Math.round(rect.height || (mode === "fullscreen" ? window.innerHeight : 180)));
      if (
        dimsRef.current.w !== w ||
        dimsRef.current.h !== h ||
        dimsRef.current.theme !== themeId
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        dimsRef.current = { w, h, theme: themeId };
        sceneRef.current = createThemeScene(themeId, w, h, mode);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    }

    const { w, h } = syncSize();
    const quiet = isReducedMotion();

    // Paint an immediate crisp poster/opening frame right away
    renderThemeFrame(
      ctx,
      themeId,
      sceneRef.current,
      w,
      h,
      mode === "poster" ? 1.4 : 0.45,
      mode === "fullscreen" ? (quiet ? 0.5 : 0.06) : 0.5,
      mode,
    );

    if (!active || quiet) {
      return undefined;
    }

    let rafId = 0;
    startRef.current = performance.now();

    function tick(now) {
      const { w: cw, h: ch } = syncSize();
      const elapsedMs = now - startRef.current;
      const elapsedSec = (mode === "poster" ? 1.4 : 0) + elapsedMs / 1000;
      const progress =
        mode === "fullscreen"
          ? Math.min(1, elapsedMs / Math.max(600, duration))
          : 0.5;

      renderThemeFrame(
        ctx,
        themeId,
        sceneRef.current,
        cw,
        ch,
        elapsedSec,
        progress,
        mode,
      );

      if (mode === "poster" || progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [themeId, mode, active, duration]);

  return (
    <canvas
      ref={canvasRef}
      className={`opening-canvas is-${mode} ${className}`.trim()}
      aria-hidden="true"
    />
  );
}
