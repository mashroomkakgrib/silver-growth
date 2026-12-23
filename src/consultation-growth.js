const section = document.querySelector(".consultation");
const pattern = section.querySelector(".consultation-pattern");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 768px)");

const segments = [...pattern.querySelectorAll("[data-consultation-growth]")].map((element) => {
  const [start, end] = element.dataset.consultationGrowth.split(" ").map(Number);
  return { element, start, end };
});

const clamp = (value) => Math.min(1, Math.max(0, value));
let frame = 0;
let start = 0;
let distance = 1;
let previousProgress = -1;

function render() {
  frame = 0;
  if (motion.matches) return;

  const progress = clamp((window.scrollY - start) / distance);
  if (progress === previousProgress) return;
  previousProgress = progress;

  for (const segment of segments) {
    const revealed = clamp((progress - segment.start) / (segment.end - segment.start));
    segment.element.style.setProperty("--revealed", revealed);
  }
  section.classList.toggle("is-growing", progress < 1);
}

function measure() {
  if (frame) cancelAnimationFrame(frame);
  if (motion.matches) {
    frame = 0;
    previousProgress = -1;
    section.classList.remove("is-growing");
    section.style.removeProperty("scroll-margin-top");
    return;
  }

  const viewport = document.documentElement.clientHeight;
  const bounds = section.getBoundingClientRect();
  const unit = bounds.width / 1280;
  const top = bounds.top + window.scrollY;
  const end = bounds.bottom + window.scrollY - viewport;
  // Wait until the photographs are actually on screen. At the end of the
  // landing page, keep enough scroll available even in a tall viewport.
  const entry = pattern.getBoundingClientRect().top + window.scrollY - viewport * 0.78;
  if (mobile.matches) {
    const artwork = pattern.getBoundingClientRect();
    start = Math.max(top, entry);
    distance = Math.max(210, artwork.height * 0.88);
    section.style.removeProperty("scroll-margin-top");
  } else {
    start = Math.max(top - viewport, Math.min(entry, end - 220 * unit));
    distance = Math.max(1, Math.min(540 * unit, end - start - 2));
    section.style.scrollMarginTop = `${Math.max(0, top - Math.floor(start))}px`;
  }
  render();
}

window.addEventListener("scroll", () => {
  if (!frame && !motion.matches) frame = requestAnimationFrame(render);
}, { passive: true });
window.addEventListener("resize", measure);
window.addEventListener("pageshow", measure);
motion.addEventListener("change", measure);
new ResizeObserver(measure).observe(section.closest(".landing-frame"));
measure();
