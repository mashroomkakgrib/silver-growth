// Register the prepared rasters around a common centre before interpolating
// their alpha contours. Each output pixel gets one silhouette and one colour.
const angleCount = 512;
const mix = (a, b, t) => a + (b - a) * t;

async function prepareFrame(frame, size, context) {
  const image = frame.image ?? new Image();
  if (!frame.image) {
    image.src = frame.url;
    await image.decode();
  }

  const [x, y, width, height] = frame.crop ?? [0, 0, image.naturalWidth ?? image.width, image.naturalHeight ?? image.height];
  const scale = size / (frame.span ?? Math.max(width, height));
  const centre = size / 2;
  context.clearRect(0, 0, size, size);
  context.save();
  context.translate(centre, centre);
  context.rotate((frame.angle ?? 0) * Math.PI / 180);
  const [anchorX, anchorY] = frame.anchor ?? [width / 2, height / 2];
  context.drawImage(image, x, y, width, height, -anchorX * scale, -anchorY * scale,
    width * scale, height * scale);
  context.restore();

  const raster = context.getImageData(0, 0, size, size);
  const pixels = new Float32Array(raster.data);
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    for (let c = 0; c < 3; c++) pixels[i + c] *= alpha;
  }

  const edge = new Float32Array(angleCount);
  const fringe = new Float32Array(angleCount);
  for (let i = 0; i < angleCount; i++) {
    const angle = i * 2 * Math.PI / angleCount;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    for (let r = 1; r < size / Math.SQRT2; r += 0.5) {
      const col = Math.floor(centre + dx * r);
      const row = Math.floor(centre + dy * r);
      if (col < 0 || row < 0 || col >= size || row >= size) break;
      const alpha = pixels[(row * size + col) * 4 + 3];
      if (alpha > 28) edge[i] = r;
      if (alpha > 0) fringe[i] = r;
    }
  }
  return { raster, pixels, edge, fringe };
}

function sample(pixels, size, x, y, out) {
  const col = Math.floor(x);
  const row = Math.floor(y);
  if (col < 0 || row < 0 || col >= size - 1 || row >= size - 1) {
    out.fill(0);
    return;
  }
  const at = (row * size + col) * 4;
  for (let channel = 0; channel < 4; channel++) {
    const p = at + channel;
    const upper = mix(pixels[p], pixels[p + 4], x - col);
    const lower = mix(pixels[p + size * 4], pixels[p + (size + 1) * 4], x - col);
    out[channel] = mix(upper, lower, y - row);
  }
}

export async function createSilverMorph(canvas, sources) {
  const size = canvas.width;
  const buffer = document.createElement("canvas");
  buffer.width = buffer.height = size;
  // Preparation is synchronous after each image decodes, so the buffer is shared.
  const context = buffer.getContext("2d", { willReadFrequently: true });
  const output = canvas.getContext("2d");
  const frames = await Promise.all(sources.map((source) => prepareFrame(source, size, context)));
  const result = output.createImageData(size, size);
  const rays = new Uint16Array(size * size);
  const distances = new Float32Array(size * size);
  const centre = (size - 1) / 2;
  for (let i = 0; i < rays.length; i++) {
    const x = i % size - centre;
    const y = Math.floor(i / size) - centre;
    const angle = Math.atan2(y, x);
    rays[i] = (Math.round(angle * angleCount / (2 * Math.PI)) + angleCount) % angleCount;
    distances[i] = Math.hypot(x, y);
  }

  const left = new Float32Array(4);
  const right = new Float32Array(4);
  let previous;

  return (position) => {
    if (position === previous) return;
    previous = position;
    const index = Math.floor(position);
    const t = position - index;
    const a = frames[index];
    if (!t) {
      output.putImageData(a.raster, 0, 0);
      return;
    }
    const b = frames[index + 1];
    const approachingOriginal = index === frames.length - 2;
    const pixels = result.data;
    for (let i = 0; i < rays.length; i++) {
      const angle = rays[i];
      const edgeA = a.edge[angle];
      const edgeB = b.edge[angle];
      const edge = mix(edgeA, edgeB, t);
      const p = i * 4;
      // Keep the original raster's faint reflections in the last morph as
      // well, so switching to the directly rendered PNG adds no new halo.
      const outside = distances[i] > edge + 7 && (!approachingOriginal ||
        distances[i] > edge * Math.max(a.fringe[angle] / edgeA, b.fringe[angle] / edgeB) + 2);
      if (edge < 1 || outside) {
        pixels[p + 3] = 0;
        continue;
      }
      const x = i % size - centre;
      const y = Math.floor(i / size) - centre;
      sample(a.pixels, size, centre + x * edgeA / edge, centre + y * edgeA / edge, left);
      sample(b.pixels, size, centre + x * edgeB / edge, centre + y * edgeB / edge, right);
      const alpha = mix(left[3], right[3], t);
      pixels[p + 3] = alpha;
      const unpremultiply = alpha ? 255 / alpha : 0;
      for (let c = 0; c < 3; c++) pixels[p + c] = mix(left[c], right[c], t) * unpremultiply;
    }
    output.putImageData(result, 0, 0);
  };
}
