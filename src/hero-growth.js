import { createJewelryTransition } from "./jewelry-transition.js";

const art = document.querySelector(".hero-art");
const pattern = art.querySelector(".first-pattern");
const silver = art.querySelector(".hero-silver");
const introduction = art.closest(".introduction");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 768px)");

const parts = [...pattern.querySelectorAll("[data-growth]")].map((element) => {
  const [start, end] = element.dataset.growth.split(" ").map(Number);
  return { element, start, end };
});

// One design unit is one pixel at the original 1280px width.
let growthDistance = 1050;
const settleDistance = 60;
let unit = 1;
let growthStart = 0;
let frame = 0;
let previousDistance;

const clamp = (value) => Math.min(1, Math.max(0, value));
const jewelry = createJewelryTransition(pattern, scheduleGrowth);

function renderGrowth() {
  frame = 0;
  if (reducedMotion.matches) return;

  const scroll = Math.max(0, window.scrollY) / unit;
  jewelry.render(scroll, growthStart / unit + growthDistance);
  const distance = clamp((window.scrollY - growthStart) / (unit * growthDistance));
  // The mask stays unchanged before the trigger and after the full reveal.
  if (distance === previousDistance) return;
  previousDistance = distance;

  const settled = clamp(distance * growthDistance / settleDistance);
  const amplitude = 1 - settled * settled * (3 - 2 * settled);
  art.style.setProperty("--float-amplitude", amplitude);

  for (const { element, start, end } of parts) {
    const revealed = clamp((distance - start) / (end - start));
    element.style.setProperty("--revealed", revealed);
  }
}

function scheduleGrowth() {
  if (!frame && !reducedMotion.matches) {
    frame = requestAnimationFrame(renderGrowth);
  }
}

function measureGrowth() {
  const silverBox = silver.getBoundingClientRect();
  // Subtract the shared translation so the floating cycle cannot move the trigger.
  const centerInScene = art.offsetTop + silverBox.top - art.getBoundingClientRect().top + silverBox.height / 2;
  const centerOnPage = introduction.getBoundingClientRect().top + window.scrollY + centerInScene;
  growthStart = Math.max(0, centerOnPage - window.innerHeight * 0.45);
  unit = pattern.getBoundingClientRect().width / pattern.viewBox.baseVal.width || 1;
  growthDistance = mobile.matches ? Math.max(1050, 360 / unit) : 1050;
  jewelry.measure(unit);
  scheduleGrowth();
}

new ResizeObserver(measureGrowth).observe(silver);
window.addEventListener("scroll", scheduleGrowth, { passive: true });
window.addEventListener("resize", measureGrowth);
window.addEventListener("pageshow", measureGrowth);
reducedMotion.addEventListener("change", () => {
  previousDistance = undefined;
  scheduleGrowth();
});
measureGrowth();
