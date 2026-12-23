import ornamentSource from "../images/patternsforheading1.svg?raw";
import questionSource from "../images/patternsforheading2.svg?raw";
import jewelrySource from "../images/patternsforheading3.svg?raw";
import contactSource from "../images/patternsforheading4.svg?raw";
import consultationSource from "../images/patternforheadings 5.svg?raw";
import orderSource from "../images/patternforheading6.svg?raw";

// Each star in this export consists of a silhouette and its adjacent detail path.
// Match both exact contour starts so a changed export keeps the static fallback.
const titleStars = [
  // Silhouette, detail, points, horizontal/vertical amplitude, period, phase delay.
  ["M993.917 93.3142", "M997.266 94.2383", 6, 1.8, 2.8, 7.3, -1.6],
  ["M486.33 170.086", "M488.35 170.75", 6, 1, 2.1, 5.9, -4.4],
  ["M6.98602 187.538", "M10.1906 187.659", 6, 1.7, 2.7, 7.8, -5.3],
  ["M1129.49 217.636", "M1131.38 219.522", 4, 1.4, 2.5, 6.7, -2.7],
  ["M844.888 28.2796", "M847.037 29.418", 4, 1.2, 2.2, 5.4, -0.8],
  ["M261.202 191.854", "M263.351 192.992", 4, 1.1, 2.3, 7, -6.1],
  ["M146.49 16.6263", "M144.688 18.5958", 4, 1.5, 2.6, 6.2, -3.4],
];

const ornaments = [
  [".title-ornament", ornamentSource, titleStars],
  [".question-ornament", questionSource, [
    ["M7.78438 21.9258", "M11.2543 22.1138", 6, 1.6, 2.8, 7.1, -3.1],
    ["M697.134 1.2841", "M699.197 2.57284", 4, 1.1, 2.1, 5.7, -4.8],
  ]],
  [".jewelry-ornament", jewelrySource, [
    ["M767.27 4.27666", "M769.419 5.41507", 4, 1.2, 2.2, 6.1, -0.5],
    ["M289.531 118.97", "M292.881 119.895", 6, 1.7, 2.7, 7.6, -2.6],
  ]],
  [".contact-ornament", contactSource, [
    ["M6.98602 147.133", "M10.1906 147.254", 6, 1.6, 2.9, 7.2, -4.9],
    ["M261.202 151.448", "M263.351 152.586", 4, 1.1, 2.1, 5.5, -2.1],
    ["M831.932 45.8792", "M834.081 47.0176", 4, 1.4, 2.4, 6.6, -3.7],
  ]],
  [".consultation-ornament", consultationSource, [
    ["M1067.9 67.0612", "M1069.82 68.5586", 4, 1.2, 2.2, 6.8, -4.3],
    ["M359.863 64.3275", "M357.861 65.7082", 4, 1.1, 2.1, 5.6, -1.5],
    ["M120.81 73.8926", "M123.267 74.4952", 6, 1.8, 2.8, 7.7, -5.8],
  ]],
  [".order-ornament", orderSource, [
    ["M804.168 29.2874", "M806.317 30.4258", 4, 1.3, 2.4, 6.4, -0.9],
    ["M202.919 142.062", "M206.124 142.183", 6, 1.8, 2.9, 7.5, -3.6],
    ["M1019.77 174.724", "M1022.06 176.967", 6, 1.6, 2.7, 7.9, -6.2],
    ["M163.897 10.3309", "M162.094 12.3004", 4, 1.2, 2.2, 5.8, -2.3],
  ]],
];

const parser = new DOMParser();

for (const [selector, source, stars] of ornaments) {
  const original = document.querySelector(selector);
  const ornament = parser.parseFromString(source, "image/svg+xml").documentElement;
  const contours = [...ornament.children].filter((element) => element.localName === "path");
  const pairs = stars.map(([outline, detail]) => {
    const shape = contours.find((path) => path.getAttribute("d").startsWith(outline));
    const accent = shape?.nextElementSibling;
    return accent?.getAttribute("d")?.startsWith(detail) ? [shape, accent] : null;
  });
  if (!original || !pairs.every(Boolean)) continue;

  pairs.forEach(([shape, accent], index) => {
    const [, , points, x, y, duration, delay] = stars[index];
    const group = ornament.ownerDocument.createElementNS(ornament.namespaceURI, "g");
    group.setAttribute("class", "title-star");
    group.dataset.points = points;
    group.style.setProperty("--star-x", `${x}px`);
    group.style.setProperty("--star-y", `${y}px`);
    group.style.setProperty("--star-duration", `${duration}s`);
    group.style.setProperty("--star-delay", `${delay}s`);
    shape.before(group);
    group.append(shape, accent);
  });

  ornament.setAttribute("class", original.className);
  if (original.hasAttribute("style")) ornament.setAttribute("style", original.getAttribute("style"));
  ornament.setAttribute("aria-hidden", "true");
  original.replaceWith(ornament);
}
