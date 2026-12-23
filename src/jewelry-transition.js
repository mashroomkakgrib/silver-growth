import dropUrl from "../images/drop.png?url";
import roundedUrl from "../images/sculptpiece.png?url";
import starUrl from "../images/smallpiece.png?url";
import originalSilverUrl from "../images/firstpiece.png?url";
import { createSilverMorph } from "./silver-morph.js";

const clamp = (value) => Math.min(1, Math.max(0, value));
const range = (value, start, end) => clamp((value - start) / (end - start));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const set = (element, property, value) => element.style.setProperty(property, value);

// Coordinates in the original first-pattern raster. The cut crosses the
// narrow neck; the first travelling frame is the same crop in the same place.
const tipCrop = [601, 1149, 54, 54];
const neckRoot = 1130;
const phases = [0, 0.2, 0.4, 0.61, 0.81, 1, 1.28];
const shapeAtPhase = [0, 1, 1, 2, 3, 4, 5];
const originalStage = 4;

function shapePosition(phase, pinchPhase) {
  const next = phases.findIndex((value) => value > phase);
  if (next === -1) return shapeAtPhase.at(-1);
  return mix(shapeAtPhase[next - 1], shapeAtPhase[next],
    ease(range(phase, next === 1 ? pinchPhase : phases[next - 1], phases[next])));
}

function shapeNeck(neck, outline, pinch, stretchX, stretchY) {
  const cut = tipCrop[1];
  const scaleY = 1 + stretchY / (cut - neckRoot);
  const shear = stretchX / (cut - neckRoot);
  neck.setAttribute("transform", `matrix(1 0 ${shear} ${scaleY} ${-shear * neckRoot} ${(1 - scaleY) * neckRoot})`);

  const left = mix(603, 622, pinch);
  const right = mix(659, 632, pinch);
  const shoulder = cut - 3 * pinch;
  const end = cut + 1.5 * pinch;
  outline.setAttribute("d",
    `M603 ${neckRoot} H659 C659 1135 ${mix(659, 640, pinch)} 1139 ${right} ${shoulder}
     Q${right} ${end} ${(left + right) / 2} ${end}
     Q${left} ${end} ${left} ${shoulder}
     C${mix(603, 618, pinch)} 1139 603 1135 603 ${neckRoot} Z`);
}

export function createJewelryTransition(pattern, onReady) {
  const landing = pattern.closest(".landing-frame");
  const scene = landing.querySelector(".jewelry");
  const display = scene.querySelector(".jewelry-display");
  const title = scene.querySelector("#jewelry-title .jewelry-first");
  const heading = title.parentElement;
  const heroArt = pattern.closest(".hero-art");
  const mobile = matchMedia("(max-width: 768px)");
  const flight = scene.querySelector(".silver-flight");
  const canvas = flight.querySelector("canvas");
  const silver = scene.querySelector(".jewelry-silver");
  const box = scene.querySelector(".jewelry-box");
  const ornament = scene.querySelector(".jewelry-ornament");
  const openingCopy = scene.querySelector(".jewelry-copy");
  const closingCopy = scene.querySelector(".jewelry-detail");
  const raster = pattern.querySelector(".growth-raster");
  const neck = pattern.querySelector(".silver-neck");
  const outline = pattern.querySelector(".silver-neck-outline");
  let paint;
  let layout;
  let previousScroll;
  let detached = false;

  createSilverMorph(canvas, [
    { url: raster.getAttribute("href"), crop: tipCrop },
    { url: dropUrl },
    { url: roundedUrl },
    { url: starUrl },
    { url: originalSilverUrl, span: 340, anchor: [260, 167] },
  ]).then((render) => {
    paint = render;
    onReady();
  }).catch((error) => {
    // Keep the composed Figma scene if a raster fails to load.
    console.warn("Silver transition assets could not be prepared.", error);
  });

  function measure(unit) {
    const coordinate = (element, axis) => parseFloat(getComputedStyle(element).getPropertyValue(axis));
    const [x, y, width, height] = tipCrop;
    const silverWidth = parseFloat(getComputedStyle(silver).width) / unit;
    const silverY = coordinate(silver, "--y") + parseFloat(getComputedStyle(silver).height) / unit / 2;
    const boxTop = coordinate(box, "--y");
    // Luminance-weighted centres measured from the prepared box and silver
    // PNGs, with the silver's weight adjusted to its rendered size.
    const opticalCentre = mix(boxTop + 421.85, silverY + 4.63, 0.111);
    layout = {
      tipX: coordinate(pattern, "--x") + x + width / 2,
      tipY: coordinate(pattern, "--y") + y + height / 2,
      silverX: coordinate(silver, "--x") + silverWidth / 2,
      silverY,
      silverDropOffset: coordinate(silver, "--silver-drop-offset"),
      finalSize: silverWidth * 87 / 86,
      titleTop: coordinate(title, "--y"),
      titleMiddle: coordinate(ornament, "--y") + ornament.getBoundingClientRect().height / unit / 2,
      boxTop,
      opticalCentre,
      viewport: window.innerHeight / unit,
      flightOrigin: 0,
      mobile: mobile.matches,
    };
    if (mobile.matches) {
      const topInDocument = (element) => element.getBoundingClientRect().top + window.scrollY;
      const patternBounds = pattern.getBoundingClientRect();
      const heroBounds = heroArt.getBoundingClientRect();
      const displayTop = topInDocument(display);
      const titleBounds = heading.getBoundingClientRect();
      const tipTop = topInDocument(heroArt.closest(".introduction")) + heroArt.offsetTop
        + patternBounds.top - heroBounds.top;
      layout.tipX = (patternBounds.left - heroBounds.left + heroArt.offsetLeft) / unit + x + width / 2;
      layout.tipY = tipTop / unit + y + height / 2;
      layout.silverX = (silver.getBoundingClientRect().left + silver.clientWidth / 2) / unit;
      layout.silverY = (displayTop + silver.offsetTop + silver.clientHeight / 2) / unit;
      layout.boxTop = (displayTop + box.offsetTop) / unit;
      layout.titleTop = (titleBounds.top + window.scrollY) / unit;
      layout.titleMiddle = layout.titleTop + titleBounds.height / (2 * unit);
      layout.flightOrigin = topInDocument(scene) / unit;
    }
    previousScroll = undefined;
  }

  function render(scroll, growthEnd) {
    if (!paint || !layout) return;
    const { tipX, tipY, silverX, silverY, silverDropOffset, finalSize, titleTop, titleMiddle,
      boxTop, opticalCentre, viewport, flightOrigin, mobile: compact } = layout;
    const detachAt = Math.max(growthEnd, tipY - viewport * 0.4);
    const morphLength = Math.max(305, Math.min(410, viewport * 0.44));
    const titleEntry = detachAt + morphLength * 0.56;
    const titlePass = Math.max(detachAt + morphLength + 70, titleMiddle - viewport * 0.46 + 60);
    const boxStart = titlePass + 32;
    const meeting = Math.max(boxStart + 335, silverY - viewport * 0.47);
    const holdEnd = meeting + 105;
    const end = holdEnd + 205;
    const distance = Math.max(detachAt, Math.min(scroll, end));
    if (distance === previousScroll) return;
    previousScroll = distance;

    const titleShift = (compact ? 36 : Math.max(0, titleEntry + viewport - titleTop + 16))
      * (1 - ease(range(distance, titleEntry, titlePass - 28)));
    const meetProgress = range(distance, boxStart, meeting);
    const boxEase = 1 - (1 - meetProgress) ** 3;
    const follow = ease(meetProgress) * (1 - ease(range(distance, holdEnd, end)));
    const sceneShift = compact ? 0 : Math.min(158, distance + viewport / 2 - opticalCentre) * follow;
    const boxLift = compact ? 154 : Math.max(150, boxStart + viewport - boxTop + 30);

    set(scene, "--title-shift", titleShift);
    set(scene, "--box-shift", sceneShift + boxLift * (1 - boxEase));
    set(scene, "--box-visibility", ease(meetProgress));
    set(scene, "--box-float", ease(range(distance, meeting, meeting + 75)));

    for (const [copy, start, finish] of [[openingCopy, -20, 105], [closingCopy, 16, 142]]) {
      const reveal = ease(range(distance, meeting + start, meeting + finish));
      set(copy, "--copy-visibility", reveal);
      set(copy, "--copy-shift", sceneShift + 22 * (1 - reveal));
    }

    if (distance <= detachAt) {
      if (detached) landing.classList.remove("silver-detached");
      detached = false;
    } else {
      const pinchSpan = Math.min(37, morphLength * 0.115);
      const pinchEnd = detachAt + pinchSpan;
      const liftAt = (at) => ease(range(at, detachAt, detachAt + 164));
      const lift = liftAt(distance);
      const descend = ease(range(distance, boxStart + 52, meeting));
      // On a narrow screen the right-hand lane leaves the introduction readable.
      const flightLane = compact ? 1110 : 640;
      const trackedX = mix(tipX, flightLane, lift);
      const trackedY = mix(tipY, distance + viewport * 0.46, lift);
      const pinch = ease(range(distance, detachAt, pinchEnd));
      const stretchAt = Math.min(distance, pinchEnd);
      const recoil = 1 - ease(range(distance, pinchEnd, pinchEnd + 48));
      shapeNeck(neck, outline, pinch,
        (flightLane - tipX) * liftAt(stretchAt) * recoil,
        (stretchAt + viewport * 0.46 - tipY) * liftAt(stretchAt) * recoil);

      const shape = shapePosition((distance - detachAt) / morphLength, pinchSpan / morphLength);
      const sizes = [54, 70, 94, 88, 198, finalSize];
      const lower = Math.floor(shape);
      const size = mix(sizes[lower], sizes[Math.min(lower + 1, sizes.length - 1)], shape - lower);

      const usesOriginal = shape >= originalStage;
      if (!usesOriginal) paint(shape);
      flight.classList.toggle("silver-original-visible", usesOriginal);
      const flightX = mix(trackedX, silverX, descend);
      set(flight, "--x", flightX);
      set(flight, "--y", mix(trackedY, silverY + silverDropOffset + sceneShift, descend) - flightOrigin);
      set(flight, "--flight-size", compact ? Math.min(size, (1280 - flightX) * 2 - 12) : size);
      set(flight, "--flight-float", ease(range(distance, pinchEnd, detachAt + 118)));
      if (!detached) landing.classList.add("silver-detached");
      detached = true;
    }
    landing.classList.add("jewelry-transition-ready");
  }

  return { measure, render };
}
