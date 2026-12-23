import bareHand from "../images/handforbracelet.png?url";
import firstBand from "../images/handbracelet1.png?url";
import secondBand from "../images/handbracelet2.png?url";
import thirdBand from "../images/handbracelet3.png?url";
import finalBand from "../images/handbracelet4.png?url";
import silver from "../images/smallpicefor01.png?url";
import softSilver from "../images/sculptpiece.png?url";
import { createBraceletGrowth, wristCrop } from "./bracelet-growth.js";
import { createSilverMorph } from "./silver-morph.js";

const section = document.querySelector(".first-contact");
const track = section.querySelector(".contact-track");
const stage = track.querySelector(".contact-stage");
const artboard = stage.querySelector(".contact-artboard");
const box = stage.querySelector(".contact-box");
const glow = stage.querySelector(".contact-glow");
const pickingHand = stage.querySelector(".contact-hand");
const receivingHand = stage.querySelector(".contact-receiving");
const metal = stage.querySelector(".contact-morph");
const captions = stage.querySelector(".contact-captions");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 768px)");

const clamp = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const between = (position, start, end) => ease(clamp((position - start) / (end - start)));
const set = (element, key, value) => element.style.setProperty(key, value);

// All beats are distances in the Figma coordinate system. Pauses are ranges
// with identical poses, so reading time also works during reverse scrolling.
const captionWindows = [
  [-100, 10, 812, 895],
  [902, 992, 1650, 1730],
  [1737, 1825, 2300, 2380],
  [2387, 2476, 3190, 3290],
  [3260, 3420, Infinity, Infinity],
];
const contact = { x: 614.24, y: 317.59, size: 153 };
const transfer = { x: 559.31, y: 392.27, size: 146 };
const bracelet = { x: 300.4 + wristCrop[0] + wristCrop[2] / 2,
  y: 122.27 + wristCrop[1] + wristCrop[3] / 2, size: wristCrop[2] };
const length = Number(getComputedStyle(section).getPropertyValue("--contact-length"));

const sourceCaptions = [...section.querySelectorAll(".contact-static .contact-caption")];
const labels = [0, 1, 2, 3, 5].map((index) => {
  const label = sourceCaptions[index].cloneNode(true);
  captions.append(label);
  return label;
});

function move(element, x, y, opacity) {
  set(element, "--art-dx", x);
  set(element, "--art-dy", y);
  set(element, "--art-opacity", opacity);
}

function showCaption(label, opacity) {
  set(label, "--caption-opacity", opacity);
  label.toggleAttribute("inert", opacity === 0);
  label.setAttribute("aria-hidden", String(opacity === 0));
}

async function initialize() {
  const growth = await createBraceletGrowth(receivingHand,
    [bareHand, firstBand, secondBand, thirdBand, finalBand]);
  const paintMetal = await createSilverMorph(metal, [
    { url: silver, span: 153 },
    { url: softSilver, span: 146 },
    { image: growth.band, crop: wristCrop },
  ]);
  section.classList.add("contact-ready");

  let frame = 0;
  let previous;

  function render() {
    frame = 0;
    if (reducedMotion.matches) return;
    const trackBounds = track.getBoundingClientRect();
    const unit = mobile.matches
      ? (trackBounds.height - stage.getBoundingClientRect().height) / length
      : artboard.getBoundingClientRect().width / 1280;
    if (!unit) return;
    const p = Math.min(length, Math.max(-100, -trackBounds.top / unit));
    if (previous === p) return;
    previous = p;

    labels.forEach((label, index) => {
      const [inStart, inEnd, outStart, outEnd] = captionWindows[index];
      const exit = p >= outStart ? between(p, outStart, outEnd) : 0;
      showCaption(label, between(p, inStart, inEnd) * (1 - exit));
    });

    const arrival = between(p, 95, 405);
    const presentation = mobile.matches ? mix(0.7, 1, arrival) : arrival;
    const handArrival = between(p, 115, 405);
    const lift = between(p, 505, 715);
    const handover = between(p, 1015, 1360);
    const withdraw = between(p, 1830, 2190);
    const soften = between(p, 1360, 1510);
    const form = between(p, 1830, 2190);
    const boxOpacity = presentation * (1 - between(p, 1020, 1300));
    const boxX = 25 * (1 - arrival);
    const boxY = 37 * (1 - arrival);
    const heldX = mix(-12 * lift, transfer.x - contact.x, handover);
    const heldY = mix(-82 * lift, transfer.y - contact.y, handover);
    const grip = p >= 405;

    move(glow, 0, 21.02 * handover, mix(presentation, 1, handover));
    move(box, boxX, boxY, boxOpacity);
    move(pickingHand, heldX + 178 * (1 - handArrival) + 115 * withdraw,
      heldY - 142 * (1 - handArrival) - 92 * withdraw, handArrival * (1 - withdraw));
    move(receivingHand, -132 * (1 - handover), 108 * (1 - handover), handover);

    if (p < 2190) {
      const metalX = contact.x + (grip ? heldX : boxX);
      const metalY = contact.y + (grip ? heldY : boxY);
      set(metal, "--metal-x", mix(metalX, bracelet.x, form));
      set(metal, "--metal-y", mix(metalY, bracelet.y, form));
      set(metal, "--metal-size", mix(mix(contact.size, transfer.size, soften), bracelet.size, form));
      set(metal, "--art-opacity", presentation);
      paintMetal(soften + form);
      growth.paint(-1);
    } else {
      set(metal, "--art-opacity", 0);
      const growthDistance = Math.max(0, Math.min(3, (p - 2520) / 320));
      const step = Math.floor(growthDistance);
      growth.paint(step + ease(growthDistance - step));
    }

    stage.dataset.step = p < 895 ? "01" : p < 1730 ? "02" : p < 2380 ? "03" : "04";
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule, { passive: true });
  addEventListener("pageshow", schedule);
  reducedMotion.addEventListener("change", schedule);
  new ResizeObserver(schedule).observe(artboard);
  render();
}

// Keep the full set of readable static views available on decode failure.
function initializeWithFallback() {
  initialize().catch((error) => {
    section.classList.add("contact-fallback");
    console.warn("Contact scene:", error);
  });
}

if (!reducedMotion.matches) initializeWithFallback();
else reducedMotion.addEventListener("change", initializeWithFallback, { once: true });
