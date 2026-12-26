import { useEffect } from "react";

let lockCount = 0;
let savedState = null;

function isInsideScrollableDialogArea(target) {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.body) {
    if (node.tagName === "DIALOG") {
      return node.scrollHeight > node.clientHeight + 1;
    }
    const style = getComputedStyle(node);
    const scrollableY =
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 1;
    if (scrollableY && node.closest("dialog[open]")) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function handleTouchMove(e) {
  if (!isInsideScrollableDialogArea(e.target)) {
    e.preventDefault();
  }
}

function handleWheel(e) {
  if (!isInsideScrollableDialogArea(e.target)) {
    e.preventDefault();
  }
}

function lockScroll() {
  if (typeof window === "undefined") return;
  if (lockCount === 0) {
    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    savedState = {
      scrollY,
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      bodyPaddingRight: body.style.paddingRight,
    };

    html.classList.add("modal-open");
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";

    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    if (scrollbarWidth > 0) {
      const existing = parseFloat(getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${existing + scrollbarWidth}px`;
    }

    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("wheel", handleWheel, { passive: false });
  }
  lockCount += 1;
}

function unlockScroll() {
  if (typeof window === "undefined" || lockCount === 0) return;
  lockCount -= 1;
  if (lockCount === 0 && savedState) {
    const html = document.documentElement;
    const body = document.body;
    const { scrollY } = savedState;

    window.removeEventListener("touchmove", handleTouchMove);
    window.removeEventListener("wheel", handleWheel);

    html.classList.remove("modal-open");
    html.style.overflow = savedState.htmlOverflow;
    html.style.overscrollBehavior = savedState.htmlOverscroll;

    body.style.overflow = savedState.bodyOverflow;
    body.style.position = savedState.bodyPosition;
    body.style.top = savedState.bodyTop;
    body.style.left = savedState.bodyLeft;
    body.style.right = savedState.bodyRight;
    body.style.width = savedState.bodyWidth;
    body.style.paddingRight = savedState.bodyPaddingRight;

    savedState = null;
    window.scrollTo(0, scrollY);
  }
}

export function useModalScrollLock(active) {
  useEffect(() => {
    if (!active) return;
    lockScroll();
    return () => unlockScroll();
  }, [active]);
}
