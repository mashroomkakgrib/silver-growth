const essence = document.querySelector(".essence");
const pattern = essence.querySelector(".essence-pattern");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 768px)");

const parts = [...essence.querySelectorAll("[data-essence-growth]")].map((element) => {
  const [start, end] = element.dataset.essenceGrowth.split(" ").map(Number);
  return { element, start, end, isCopy: element.classList.contains("essence-copy"), previous: -1 };
});

const clamp = (value) => Math.min(1, Math.max(0, value));
const growthDistance = 1720;
const approachLine = 0.62;
let frame = 0;
let growthStart = 0;
let growthRange = 1;
let previousProgress = -1;

function renderGrowth() {
  frame = 0;
  if (reducedMotion.matches) return;

  const progress = clamp((window.scrollY - growthStart) / growthRange);
  if (progress === previousProgress) return;
  previousProgress = progress;

  for (const part of parts) {
    const reveal = clamp((progress - part.start) / (part.end - part.start));
    if (reveal === part.previous) continue;

    part.previous = reveal;
    // Text settles gently. The path fronts track scroll without any easing lag.
    const visible = part.isCopy ? reveal * reveal * (3 - 2 * reveal) : reveal;
    part.element.style.setProperty("--essence-reveal", visible);
  }

  essence.classList.toggle("is-growing", progress < 1);
}

function scheduleGrowth() {
  if (!frame && !reducedMotion.matches) {
    frame = requestAnimationFrame(renderGrowth);
  }
}

function measureGrowth() {
  if (reducedMotion.matches) return;

  const viewport = document.documentElement.clientHeight;
  const image = pattern.getBoundingClientRect();
  const section = essence.getBoundingClientRect();
  const unit = section.width / 1280;
  const sectionEnd = section.bottom + window.scrollY;
  if (mobile.matches) {
    growthStart = Math.max(0, section.top + window.scrollY - viewport * 0.75);
    growthRange = Math.max(310, section.height * 0.9);
  } else {
    growthStart = Math.max(0, image.top + window.scrollY - viewport * approachLine);
    growthRange = Math.max(1, Math.min(growthDistance * unit, sectionEnd - viewport - growthStart - 2));
  }
  if (frame) cancelAnimationFrame(frame);
  renderGrowth();
}

new ResizeObserver(measureGrowth).observe(document.querySelector(".landing-frame"));
window.addEventListener("scroll", scheduleGrowth, { passive: true });
window.addEventListener("resize", measureGrowth);
window.addEventListener("pageshow", measureGrowth);
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) essence.classList.remove("is-growing");
  previousProgress = -1;
  measureGrowth();
});
measureGrowth();
