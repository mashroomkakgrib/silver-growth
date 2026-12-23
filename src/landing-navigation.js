const navigation = document.querySelector(".landing-nav");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const scrollKeys = new Set([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);
let frame = 0;

function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
}

function destination(section) {
  const root = document.documentElement;
  const end = root.scrollHeight - root.clientHeight;
  const leadIn = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  return Math.max(0, Math.min(section.getBoundingClientRect().top + window.scrollY - leadIn, end));
}

function arrive(section, anchor) {
  window.scrollTo({ top: destination(section), behavior: "instant" });
  if (location.hash !== anchor) history.pushState(null, "", anchor);
  section.focus({ preventScroll: true });
}

navigation.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const anchor = link.hash;
  const section = document.getElementById(anchor.slice(1));
  if (!section) return;
  event.preventDefault();
  stop();

  const from = window.scrollY;
  const distance = Math.abs(destination(section) - from);
  if (motion.matches || distance < 1) {
    arrive(section, anchor);
    return;
  }

  const duration = Math.min(1100, 440 + Math.sqrt(distance) * 7);
  const start = performance.now();
  let latestScroll = from;
  function tick(now) {
    // Wheel/touch are handled before their default scroll. This also covers
    // a scrollbar dragged outside the document's pointer event area.
    if (Math.abs(window.scrollY - latestScroll) > 2) {
      stop();
      return;
    }

    const time = Math.min(1, (now - start) / duration);
    if (time === 1) {
      stop();
      arrive(section, anchor);
      return;
    }

    const eased = time * time * time * (10 + time * (-15 + 6 * time));
    window.scrollTo({ top: from + (destination(section) - from) * eased, behavior: "instant" });
    latestScroll = window.scrollY;
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
});

for (const type of ["wheel", "touchstart", "pointerdown"]) {
  window.addEventListener(type, stop, { passive: true, capture: true });
}
window.addEventListener("keydown", (event) => {
  if (scrollKeys.has(event.key)) stop();
});
window.addEventListener("popstate", stop);
motion.addEventListener("change", stop);
