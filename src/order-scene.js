import gradient from "../images/gradient.svg?raw";

const scene = document.querySelector(".order-scene");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 768px)");
const art = scene.querySelector(".order-art");

// Without explicit primitive dimensions the displacement uses the full filter
// region. The exported percentages cut the grain and glow off inside the frame.
const visibleGradient = gradient.replace(
  /(<feDisplacementMap\b[^>]*?) width="100%" height="100%"/,
  "$1",
);
scene.querySelector(".order-glow").src = `data:image/svg+xml,${encodeURIComponent(visibleGradient)}`;

let frame = 0;
let start = 0;
let distance = 1;
let previous = -1;

function render() {
  frame = 0;
  if (motion.matches) return;

  const progress = Math.min(1, Math.max(0, (window.scrollY - start) / distance));
  if (progress === previous) return;

  previous = progress;
  scene.style.setProperty("--order-reveal", progress * progress * (3 - 2 * progress));
}

function measure() {
  if (frame) cancelAnimationFrame(frame);
  if (motion.matches) {
    frame = 0;
    scene.style.removeProperty("scroll-margin-top");
    return;
  }

  const bounds = scene.getBoundingClientRect();
  const viewport = document.documentElement.clientHeight;
  const unit = bounds.width / 1280;
  const top = bounds.top + window.scrollY;
  const end = bounds.bottom + window.scrollY - viewport - 1;
  // Start when the artwork enters the viewport and finish within the frame.
  const artworkEntry = mobile.matches
    ? art.getBoundingClientRect().top + window.scrollY - viewport * 0.67
    : top + 193 * unit - viewport * 0.82;
  start = Math.max(top - viewport, Math.min(artworkEntry, end - (mobile.matches ? 170 : 240 * unit)));
  distance = Math.max(1, end - start);
  if (mobile.matches) scene.style.removeProperty("scroll-margin-top");
  else scene.style.scrollMarginTop = `${Math.max(0, top - Math.floor(start))}px`;
  render();
}

window.addEventListener("scroll", () => {
  if (!frame && !motion.matches) frame = requestAnimationFrame(render);
}, { passive: true });
window.addEventListener("resize", measure);
window.addEventListener("pageshow", measure);
motion.addEventListener("change", measure);
new ResizeObserver(measure).observe(scene.closest(".landing-frame"));
measure();
