const root = document.documentElement;
const motion = matchMedia("(prefers-reduced-motion: reduce)");

const hero = document.querySelector(".introduction");

export function prepareHero() {
  const image = (selector) => document.querySelector(selector)?.decode?.();
  return Promise.allSettled([
    document.fonts.load('1em "Wolgast Two"', "Серебряная поросль"),
    document.fonts.load("1em Constantine", "Живое украшение"),
    image(".hero-silver"),
    image(".site-grain img"),
    image(".title-ornament"),
  ]);
}

export function playHeroIntro() {
  if (!root.classList.contains("intro-pending")) return;
  if (location.hash || window.scrollY > 1 || motion.matches) {
    root.classList.remove("intro-pending");
    return;
  }

  const tagline = hero.querySelector(".hero-tagline");
  const events = new AbortController();
  const { signal } = events;

  function finish() {
    root.classList.remove("intro-pending", "intro-playing");
    events.abort();
  }

  window.addEventListener("pageshow", () => {
    if (window.scrollY > 1 || location.hash) finish();
  }, { signal });
  window.addEventListener("scroll", () => {
    if (window.scrollY > hero.getBoundingClientRect().width * 0.1) finish();
  }, { signal, passive: true });
  motion.addEventListener("change", finish, { signal });
  tagline.addEventListener("animationend", (event) => {
    if (event.animationName === "title-appear") finish();
  }, { signal });

  root.classList.replace("intro-pending", "intro-playing");
}
