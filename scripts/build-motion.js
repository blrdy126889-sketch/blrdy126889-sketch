// Render a quiet botanical bloom. The moving dot is the center of each open flower.
const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');

const width = 720;
const height = 146;
const frameCount = 72;
const delay = 17; // centiseconds; one loop takes 12.24 seconds.
const flowers = [138, 360, 582];
const yAt = x => 77 + 4.8 * Math.sin((x - 72) / 115) + 1.6 * Math.sin(x / 52);
const ease = t => t * t * (3 - 2 * t);
const travel = (a, b, t) => a + (b - a) * ease(t);
const clamp = value => Math.max(0, Math.min(1, value));
const word = value => Buffer.from([value & 255, value >> 8]);

function dotAt(frame) {
  if (frame <= 8) return flowers[0];
  if (frame <= 22) return travel(flowers[0], flowers[1], (frame - 8) / 14);
  if (frame <= 30) return flowers[1];
  if (frame <= 44) return travel(flowers[1], flowers[2], (frame - 30) / 14);
  if (frame <= 52) return flowers[2];
  return travel(flowers[2], flowers[0], (frame - 52) / 20);
}

const thread = Array.from({ length: 81 }, (_, i) => {
  const x = 40 + i * 8;
  return `${i ? 'L' : 'M'}${x.toFixed(1)} ${yAt(x).toFixed(1)}`;
}).join(' ');

// Seven narrow, slightly uneven petals are drawn like a botanical ink study.
function flower(x, opening, variant) {
  const bloom = ease(clamp(opening));
  const scale = 0.43 + 0.57 * bloom;
  const opacity = (0.68 + 0.28 * bloom).toFixed(3);
  const angleOffsets = [-3, 4, -2, 5, -5, 2, -1];
  const lengths = [1.02, 0.93, 1.08, 0.97, 1.04, 0.95, 1.05];
  const widths = [0.98, 1.06, 0.92, 1.03, 0.96, 1.05, 0.94];
  const petals = Array.from({ length: 7 }, (_, i) => {
    const n = (i + variant * 2) % 7;
    const angle = i * 360 / 7 + angleOffsets[n];
    return `<g transform="rotate(${angle.toFixed(2)}) scale(${widths[n]} ${lengths[n]})">
      <path d="M0 -2.5 C-5.8 -8.6 -10.7 -22.3 -7.2 -34.4 C-5.4 -40.5 -1.1 -42.5 1.8 -38.3 C8.5 -29.5 8.8 -14.2 0 -2.5Z" fill="url(#petalWash)" stroke="#9d7783" stroke-width="1.15" stroke-linejoin="round"/>
      <path d="M0 -7.5 C-1.3 -15.0 -0.8 -26.0 -1.2 -35.5" fill="none" stroke="#d2b4be" stroke-width="0.8" stroke-linecap="round"/>
    </g>`;
  }).join('');
  return `<g transform="translate(${x} ${yAt(x).toFixed(2)}) scale(${scale.toFixed(4)})" opacity="${opacity}">${petals}</g>`;
}

function svg(dotX, still = false) {
  const blossoms = flowers.map((x, i) => flower(x, still ? (i === 1 ? 1 : 0) : 1 - Math.abs(dotX - x) / 80, i)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
    <title id="title">圆点成为花心</title>
    <desc id="desc">白色背景上，一枚深色圆点沿细线缓慢经过三朵花，停在花心时花瓣舒展。</desc>
    <defs><linearGradient id="petalWash" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ebd0d8"/><stop offset="0.55" stop-color="#f9eff2"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
    <rect width="${width}" height="${height}" fill="#ffffff"/>
    <path d="${thread}" fill="none" stroke="#d5c6ca" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"/>
    ${blossoms}
    <circle cx="${dotX.toFixed(2)}" cy="${yAt(dotX).toFixed(2)}" r="3.7" fill="#62434f"/>
  </svg>`;
}

// A fixed global palette avoids color flicker between GIF frames.
const palette = [[255, 255, 255]];
function addRamp(target, steps) {
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    palette.push(target.map(channel => Math.round(255 * (1 - t) + channel * t)));
  }
}
addRamp([213, 198, 202], 18); // branch
addRamp([249, 238, 242], 16); // petal wash
addRamp([157, 119, 131], 30); // contour
addRamp([210, 180, 190], 20); // vein
addRamp([98, 67, 79], 36);   // moving center
while (palette.length < 128) palette.push([255, 255, 255]);

const colorCache = new Map();
function nearest(r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  if (colorCache.has(key)) return colorCache.get(key);
  let best = 0, score = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const [pr, pg, pb] = palette[i];
    const distance = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (distance < score) { score = distance; best = i; }
  }
  colorCache.set(key, best);
  return best;
}

function indexedPixels(markup) {
  const rgba = new Resvg(markup, { fitTo: { mode: 'original' }, font: { loadSystemFonts: false } }).render().pixels;
  const pixels = new Uint8Array(width * height);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) pixels[j] = nearest(rgba[i], rgba[i + 1], rgba[i + 2]);
  return pixels;
}

// Compact LZW encoding, with one full frame per image for consistent playback.
function imageData(frame) {
  const clear = 128, end = 129;
  let nextCode = 130, codeSize = 8, dictionary = new Map();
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
    const key = prefix * 128 + color;
    const known = dictionary.get(key);
    if (known !== undefined) { prefix = known; continue; }
    emit(prefix);
    if (nextCode < 4096) {
      dictionary.set(key, nextCode++);
      if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
    } else {
      emit(clear);
      dictionary = new Map();
      nextCode = 130;
      codeSize = 8;
    }
    prefix = color;
  }
  emit(prefix);
  emit(end);
  if (bitCount) bytes.push(bits & 255);
  const codes = Buffer.from(bytes);
  const blocks = [Buffer.from([7])]; // 7-bit palette indices
  for (let i = 0; i < codes.length; i += 255) {
    const chunk = codes.subarray(i, i + 255);
    blocks.push(Buffer.from([chunk.length]), chunk);
  }
  blocks.push(Buffer.from([0]));
  return Buffer.concat(blocks);
}

const output = [
  Buffer.from('GIF89a', 'ascii'), word(width), word(height),
  Buffer.from([0xf6, 0, 0]), Buffer.from(palette.flat()),
  Buffer.from([0x21, 0xff, 0x0b]), Buffer.from('NETSCAPE2.0', 'ascii'),
  Buffer.from([3, 1, 0, 0, 0]),
];
for (let index = 0; index < frameCount; index++) {
  const frame = indexedPixels(svg(dotAt(index)));
  output.push(Buffer.from([0x21, 0xf9, 4, 8]), word(delay), Buffer.from([0, 0]));
  output.push(Buffer.from([0x2c]), word(0), word(0), word(width), word(height), Buffer.from([0]));
  output.push(imageData(frame));
}
output.push(Buffer.from([0x3b]));

const assetDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetDir, { recursive: true });
fs.writeFileSync(path.join(assetDir, 'thread.gif'), Buffer.concat(output));
fs.writeFileSync(path.join(assetDir, 'thread-still.svg'), `${svg(flowers[1], true)}\n`);
console.log(`Built ${frameCount} white-background GIF frames and a still SVG in ${assetDir}.`);
