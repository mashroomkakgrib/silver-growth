// The prepared bracelet PNGs include the hand. Align them to the bare-hand
// raster before sampling the wrist, leaving the pose and outer hand in place.
const width = 510;
const height = 523;
const poses = [
  [79.75, 31.75, 1, 0.0575],
  [72.5, 41.5, 1.05, 0.045],
  [59, -31, 1.0575, 0.06],
  [8.75, -16.25, 1.05, 0.06],
];
const outlines = [
  "M232 339 C229 325 238 318 247 322 C257 326 258 343 269 351 C277 357 288 356 294 374 C300 389 313 389 325 399 C330 405 320 413 312 414 C296 413 283 398 278 383 C272 368 263 368 254 358 C249 352 246 341 241 339 Z",
  "M204 362 Q223 329 279 305 Q292 250 290 224 L352 219 Q394 232 423 294 Q432 327 430 383 L379 393 L334 421 L278 478 L232 463 Z",
  "M142 349 Q174 308 237 267 L267 198 L270 135 Q321 106 375 123 L379 175 L427 206 L472 263 L486 298 L411 331 L351 361 L308 395 L213 450 L164 425 Z",
  "M43 426 Q64 383 113 345 L188 295 L207 246 Q234 217 239 174 L258 133 L314 105 L352 134 L411 163 L429 245 L457 282 Q426 316 369 323 L332 356 L277 406 L204 444 L108 451 Z",
];
export const wristCrop = [149, 262, 132, 132];

function layer() {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true });
}

function register(context, [x, y, scale, angle]) {
  const cos = Math.cos(angle) / scale;
  const sin = Math.sin(angle) / scale;
  context.setTransform(cos, -sin, sin, cos, -cos * x - sin * y, sin * x - cos * y);
}

function matte(index) {
  const mask = layer();
  register(mask, poses[index]);
  // Only the edge of the selection is softened; the PNG stays sharp.
  mask.filter = index ? "blur(5px)" : "blur(0.7px)";
  mask.fill(new Path2D(outlines[index]));
  return mask;
}

function patch(image, index) {
  const colour = layer();
  register(colour, poses[index]);
  colour.drawImage(image, 0, 0);

  const coverage = matte(index);
  colour.resetTransform();
  colour.globalCompositeOperation = "destination-in";
  colour.drawImage(coverage.canvas, 0, 0);
  return colour.canvas;
}

function materialFrame(bare, image, index) {
  const colour = layer();
  register(colour, poses[index]);
  colour.drawImage(image, 0, 0);
  const smooth = layer();
  smooth.filter = "blur(5px)";
  smooth.drawImage(colour.canvas, 0, 0);

  const original = bare.data;
  const raw = colour.getImageData(0, 0, width, height).data;
  const low = smooth.getImageData(0, 0, width, height).data;
  const mask = matte(index).getImageData(0, 0, width, height).data;
  const result = new ImageData(new Uint8ClampedArray(original), width, height);
  for (let i = 0; i < original.length; i += 4) {
    const selection = mask[i + 3] / 255;
    if (!selection || !raw[i + 3]) continue;

    // Let sharp and translucent silver edges come through while matching the
    // diffuse tones to the stationary base. The exported hand lighting varies
    // between states, so copying the whole wrist would cause a bright patch.
    const edge = Math.max(0, raw[i + 3] - low[i + 3] - 25) / 255;
    const extension = selection * edge * (1 - original[i + 3] / 255);
    result.data[i + 3] = original[i + 3] + extension * 255;
    for (let c = 0; c < 3; c++) {
      const detail = raw[i + c] - low[i + c];
      const local = original[i + c] + detail * selection * 1.65;
      const support = extension * 255 / Math.max(1, result.data[i + 3]);
      result.data[i + c] = local * (1 - support) + raw[i + c] * support;
    }
  }
  return result;
}

async function load(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export async function createBraceletGrowth(canvas, urls) {
  const [bare, ...bracelets] = await Promise.all(urls.map(load));
  const band = patch(bracelets[0], 0);
  const context = canvas.getContext("2d");
  const buffer = layer();
  buffer.drawImage(bare, 0, 0);
  const initial = buffer.getImageData(0, 0, width, height);
  buffer.drawImage(band, 0, 0);
  const frames = [buffer.getImageData(0, 0, width, height),
    ...bracelets.slice(1).map((image, index) => materialFrame(initial, image, index + 1))];
  const result = context.createImageData(width, height);
  const pixels = result.data;
  const front = new Float32Array(width * height);
  // Reveal added material outward along the palm/wrist instead of mixing two
  // full hand silhouettes. These coordinates are in the aligned raster.
  for (let i = 0; i < front.length; i++) {
    const x = i % width - 210;
    const y = Math.floor(i / width) - 325;
    const along = (x - y) * 0.707;
    const across = (x + y) * 0.707;
    front[i] = Math.min(1, Math.hypot(along / 260, across / 150));
  }

  let previous;
  function paint(position) {
    if (position === previous) return;
    previous = position;
    if (position < 0) {
      context.putImageData(initial, 0, 0);
      return;
    }
    const index = Math.floor(position);
    const progress = position - index;
    if (!progress) {
      context.putImageData(frames[index], 0, 0);
      return;
    }
    const a = frames[index].data;
    const b = frames[index + 1].data;
    for (let i = 0; i < front.length; i++) {
      const p = i * 4;
      const t = Math.max(0, Math.min(1, (progress * 1.12 - front[i]) / 0.12));
      const wa = a[p + 3] * (1 - t);
      const wb = b[p + 3] * t;
      const alpha = wa + wb;
      pixels[p + 3] = alpha;
      for (let c = 0; c < 3; c++) pixels[p + c] = alpha ? (a[p + c] * wa + b[p + c] * wb) / alpha : 0;
    }
    context.putImageData(result, 0, 0);
  }
  paint(-1);
  return { paint, band };
}
