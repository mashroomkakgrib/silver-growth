import patternUrl from "../images/forloading.png?url";
import { playHeroIntro, prepareHero } from "./hero-intro.js";

const root = document.documentElement;
const overlay = document.querySelector(".loader");
const landing = document.querySelector(".landing-frame");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const reloading = performance.getEntriesByType("navigation")[0]?.type === "reload";

const growthDuration = 2250;
const holdDuration = 200;
const fadeDuration = 700;
const maxWait = 6500;

async function grow(signal) {
  const image = new Image();
  image.src = patternUrl;
  const [pattern] = await Promise.allSettled([
    image.decode(),
    overlay.querySelector(".loader-glow").decode(),
    document.querySelector(".site-grain img").decode(),
  ]);
  if (signal.aborted || pattern.status === "rejected") return;

  const parts = [...overlay.querySelectorAll("[data-loader-growth]")].map((path) => {
    const [start, end] = path.dataset.loaderGrowth.split(" ").map(Number);
    return { path, start, end };
  });
  const startTime = performance.now();
  await new Promise((resolve) => {
    let frame;
    function tick(now) {
      const progress = Math.min(1, (now - startTime) / growthDuration);
      for (const part of parts) {
        const reveal = Math.min(1, Math.max(0, (progress - part.start) / (part.end - part.start)));
        part.path.style.setProperty("--revealed", reveal);
      }
      if (progress === 1) resolve();
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    signal.addEventListener("abort", () => {
      cancelAnimationFrame(frame);
      resolve();
    }, { once: true });
  });
  if (signal.aborted) return;

  overlay.querySelector(".loader-silver").removeAttribute("mask");
  await new Promise((resolve) => setTimeout(resolve, holdDuration));
}

async function showLoader() {
  const lifetime = new AbortController();
  const decoration = new AbortController();
  const { signal } = lifetime;
  let deadline;
  let fade;
  const skipForPosition = () => {
    if (location.hash) dismiss();
    else if (window.scrollY > 1) {
      if (reloading) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      else dismiss();
    }
  };

  function dismiss() {
    clearTimeout(deadline);
    decoration.abort();
    lifetime.abort();
    fade?.cancel();
    root.classList.remove("loader-active", "loader-revealing", "intro-pending");
    landing.inert = false;
  }

  window.addEventListener("pageshow", skipForPosition, { signal });
  window.addEventListener("scroll", skipForPosition, { signal, passive: true });
  window.addEventListener("hashchange", skipForPosition, { signal });
  window.addEventListener("pagehide", dismiss, { signal });
  motion.addEventListener("change", () => {
    if (motion.matches) {
      decoration.abort();
      if (fade) dismiss();
    }
  }, { signal });
  skipForPosition();
  if (signal.aborted) return;

  landing.inert = true;
  const deadlineReached = new Promise((resolve) => { deadline = setTimeout(resolve, maxWait); });
  try {
    await Promise.race([
      Promise.all([prepareHero(), motion.matches ? undefined : grow(decoration.signal)]),
      deadlineReached,
    ]);
    if (signal.aborted) return;
    decoration.abort();
    if (!motion.matches) {
      root.classList.add("loader-revealing");
      playHeroIntro();
      fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: fadeDuration,
        easing: "ease-in-out",
        fill: "forwards",
      });
      await fade.finished;
    }
  } finally {
    dismiss();
  }
}

if (root.classList.contains("loader-active")) {
  showLoader().catch(() => {
    // The finally block restores the page if an animation is interrupted.
  });
}
