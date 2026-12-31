// Build the profile's slow, self-contained blooming flower GIF and still SVG.
const fs = require('node:fs');
const path = require('node:path');

const width = 720;
const height = 112;
const frameCount = 60;
const delay = 18; // GIF centiseconds: 10.8 seconds for a full loop.
const flowers = [140, 360, 580];
const palette = [
  [250, 248, 245], // paper
  [214, 198, 195], // thread
  [213, 184, 192], // folded petal outline
  [240, 223, 226], // folded petal / highlight
  [220, 190, 197], // open petal
  [157, 121, 132], // open petal outline
  [98, 61, 73],    // the one moving center
  [184, 153, 160], // faint trace behind the center
];

const yAt = x => Math.round(56 + 10 * Math.sin((x - 80) / 96) + 3 * Math.sin(x / 37));
const ease = value => value * value * (3 - 2 * value);
const lerp = (a, b, t) => a + (b - a) * ease(t);
const word = value => Buffer.from([value & 255, value >> 8]);
const pixels = () => new Uint8Array(width * height);
const set = (frame, x, y, color) => {
  if (x >= 0 && x < width && y >= 0 && y < height) frame[y * width + x] = color;
};

const line = (frame, x0, y0, x1, y1, color) => {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let error = dx - dy;
  while (true) {
    set(frame, x0, y0, color);
    if (x0 === x1 && y0 === y1) break;
    const twice = error * 2;
    if (twice > -dy) { error -= dy; x0 += sx; }
    if (twice < dx) { error += dx; y0 += sy; }
  }
};

const circle = (frame, cx, cy, radius, color) => {
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      if (x * x + y * y <= radius * radius) set(frame, cx + x, cy + y, color);
    }
  }
};

const cubic = (a, b, c, d, steps) => Array.from({ length: steps }, (_, index) => {
  const t = (index + 1) / steps;
  const q = 1 - t;
  return [0, 1].map(axis => q ** 3 * a[axis] + 3 * q ** 2 * t * b[axis] + 3 * q * t ** 2 * c[axis] + t ** 3 * d[axis]);
});

// Local coordinates: first value runs across a petal, second value points outward.
// Two lobes and a small notch make each petal look botanical rather than circular.
const petalShape = [
  [0, 0],
  ...cubic([0, 0], [-7, 5], [-13, 15], [-9, 22], 9),
  ...cubic([-9, 22], [-8, 27], [-3, 27], [0, 24], 5),
  ...cubic([0, 24], [3, 27], [8, 27], [9, 22], 5),
  ...cubic([9, 22], [13, 15], [7, 5], [0, 0], 9),
];

const fillPolygon = (frame, points, color) => {
  const low = Math.max(0, Math.floor(Math.min(...points.map(point => point[1]))));
  const high = Math.min(height - 1, Math.ceil(Math.max(...points.map(point => point[1]))));
  for (let y = low; y <= high; y++) {
    const crossings = [];
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) {
        crossings.push(ax + (y + 0.5 - ay) * (bx - ax) / (by - ay));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i < crossings.length - 1; i += 2) {
      for (let x = Math.ceil(crossings[i]); x <= Math.floor(crossings[i + 1]); x++) set(frame, x, y, color);
    }
  }
};

const petalPoint = (cx, cy, scale, angle, across, outward) => [
  cx + scale * (outward * Math.cos(angle) - across * Math.sin(angle)),
  cy + scale * (outward * Math.sin(angle) + across * Math.cos(angle)),
];

const drawFlower = (frame, cx, centerX) => {
  const cy = yAt(cx);
  const flowerIndex = flowers.indexOf(cx);
  const offsets = [-0.05, 0.08, -0.03, 0.06, -0.07];
  const sizes = [1.04, 0.96, 1.08, 0.93, 1.02];
  const opening = ease(Math.max(0, 1 - Math.abs(centerX - cx) / 84));
  const scale = 0.42 + 0.58 * opening;
  const fill = opening > 0.4 ? 4 : 3;
  const outline = opening > 0.4 ? 5 : 2;
  for (let petal = 0; petal < 5; petal++) {
    const angle = -Math.PI / 2 + petal * 2 * Math.PI / 5 + offsets[(petal + flowerIndex) % 5];
    const petalScale = scale * sizes[(petal + flowerIndex * 2) % 5];
    const points = petalShape.map(([across, outward]) => petalPoint(cx, cy, petalScale, angle, across, outward));
    fillPolygon(frame, points, fill);
    for (let i = 0; i < points.length - 1; i++) line(frame, ...points[i], ...points[i + 1], outline);
    if (opening > 0.55) {
      line(frame, ...petalPoint(cx, cy, petalScale, angle, 0, 7), ...petalPoint(cx, cy, petalScale, angle, 0, 18), 7);
      line(frame, ...petalPoint(cx, cy, petalScale, angle, 0, 14), ...petalPoint(cx, cy, petalScale, angle, -3, 18), 7);
      line(frame, ...petalPoint(cx, cy, petalScale, angle, 0, 14), ...petalPoint(cx, cy, petalScale, angle, 3, 18), 7);
    }
  }
};

const centerAt = frame => {
  if (frame <= 7) return flowers[0];
  if (frame <= 18) return lerp(flowers[0], flowers[1], (frame - 7) / 11);
  if (frame <= 25) return flowers[1];
  if (frame <= 36) return lerp(flowers[1], flowers[2], (frame - 25) / 11);
  if (frame <= 43) return flowers[2];
  return lerp(flowers[2], flowers[0], (frame - 43) / (frameCount - 44));
};

// GIF LZW keeps the slow animation lightweight enough for a profile page.
const imageData = frame => {
  const clear = 8, end = 9;
  let nextCode = 10, codeSize = 4;
  let dictionary = new Map();
  let bits = 0, bitCount = 0;
  const bytes = [];
  const emit = code => {
    bits |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bytes.push(bits & 255);
      bits >>>= 8;
      bitCount -= 8;
    }
  };
  emit(clear);
  let prefix = frame[0];
  for (let i = 1; i < frame.length; i++) {
    const color = frame[i];
    const key = prefix * 8 + color;
    const known = dictionary.get(key);
    if (known !== undefined) {
      prefix = known;
      continue;
    }
    emit(prefix);
    if (nextCode < 4096) {
      dictionary.set(key, nextCode++);
      if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
    } else {
      emit(clear);
      dictionary = new Map();
      nextCode = 10;
      codeSize = 4;
    }
    prefix = color;
  }
  emit(prefix);
  emit(end);
  if (bitCount) bytes.push(bits & 255);
  const codes = Buffer.from(bytes);
  const blocks = [Buffer.from([3])];
  for (let i = 0; i < codes.length; i += 255) {
    const chunk = codes.subarray(i, i + 255);
    blocks.push(Buffer.from([chunk.length]), chunk);
  }
  blocks.push(Buffer.from([0]));
  return Buffer.concat(blocks);
};

const output = [
  Buffer.from('GIF89a', 'ascii'), word(width), word(height),
  Buffer.from([0xf2, 0, 0]), Buffer.from(palette.flat()),
  Buffer.from([0x21, 0xff, 0x0b]), Buffer.from('NETSCAPE2.0', 'ascii'),
  Buffer.from([3, 1, 0, 0, 0]),
];
for (let index = 0; index < frameCount; index++) {
  const frame = pixels();
  for (let x = 42; x < width - 42; x++) set(frame, x, yAt(x), 1);
  const dotX = Math.round(centerAt(index));
  const direction = centerAt(Math.min(index + 1, frameCount - 1)) >= centerAt(Math.max(index - 1, 0)) ? 1 : -1;
  for (let distance = 1; distance <= 30; distance++) {
    const trailX = dotX - direction * distance;
    if (trailX >= 42 && trailX < width - 42) set(frame, trailX, yAt(trailX), 7);
  }
  for (const flowerX of flowers) drawFlower(frame, flowerX, dotX);
  circle(frame, dotX, yAt(dotX), 4, 6);
  output.push(Buffer.from([0x21, 0xf9, 4, 8]), word(delay), Buffer.from([0, 0]));
  output.push(Buffer.from([0x2c]), word(0), word(0), word(width), word(height), Buffer.from([0]));
  output.push(imageData(frame));
}
output.push(Buffer.from([0x3b]));

const assetDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetDir, { recursive: true });
fs.writeFileSync(path.join(assetDir, 'thread.gif'), Buffer.concat(output));

const linePoints = [];
for (let x = 42; x < width - 42; x += 4) linePoints.push(`${x},${yAt(x)}`);
const svgFlower = (x, scale) => {
  const petals = Array.from({ length: 5 }, (_, petal) => {
    const transform = `rotate(${petal * 72 + [-3, 5, -2, 4, -4][petal]}) scale(${[1.04, 0.96, 1.08, 0.93, 1.02][petal]})`;
    const body = `<path d="M0 0 C-7 -5 -13 -15 -9 -22 C-8 -27 -3 -27 0 -24 C3 -27 8 -27 9 -22 C13 -15 7 -5 0 0Z" fill="${scale === 1 ? '#dcbec5' : '#f0dfe2'}" stroke="${scale === 1 ? '#9d7984' : '#d5b8c0'}" stroke-width="1.2"/>`;
    const veins = scale === 1 ? '<path d="M0 -7V-18M0 -14l-3 -4M0 -14l3 -4" fill="none" stroke="#b899a0" stroke-width=".8"/>' : '';
    return `<g transform="${transform}">${body}${veins}</g>`;
  }).join('');
  return `<g transform="translate(${x} ${yAt(x)}) scale(${scale})">${petals}</g>`;
};
const still = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc"><title id="title">圆点成为花心</title><desc id="desc">浅色纸面上，圆点停在中间一朵盛开的花心，另外两朵花含苞。</desc><rect width="${width}" height="${height}" fill="#faf8f5"/><polyline points="${linePoints.join(' ')}" fill="none" stroke="#d6c6c3"/>${svgFlower(flowers[0], 0.42)}${svgFlower(flowers[1], 1)}${svgFlower(flowers[2], 0.42)}<circle cx="${flowers[1]}" cy="${yAt(flowers[1])}" r="4" fill="#623d49"/></svg>\n`;
fs.writeFileSync(path.join(assetDir, 'thread-still.svg'), still);
console.log(`Built ${frameCount} GIF frames and the still SVG in ${assetDir}.`);
