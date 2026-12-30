// Build a small, self-contained GIF for the profile README. No external assets or services.
const fs = require('node:fs');
const path = require('node:path');

const width = 720;
const height = 112;
const frameCount = 24;
const palette = [
  [250, 248, 245], // paper
  [210, 197, 194], // fine line
  [169, 139, 146], // active line
  [119, 70, 84],   // moving point
  [232, 222, 216], // node halo
  [77, 67, 72],    // node core
  [242, 235, 231], // soft halo
  [255, 255, 255],
];

const yAt = x => Math.round(56 + 10 * Math.sin((x - 80) / 96) + 3 * Math.sin(x / 37));
const pixels = () => new Uint8Array(width * height);
const set = (frame, x, y, color) => {
  if (x >= 0 && x < width && y >= 0 && y < height) frame[y * width + x] = color;
};
const circle = (frame, cx, cy, radius, color, hollow = false) => {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const distance = dx * dx + dy * dy;
      if (distance <= radius * radius && (!hollow || distance >= (radius - 2) ** 2)) {
        set(frame, cx + dx, cy + dy, color);
      }
    }
  }
};
const word = value => Buffer.from([value & 255, (value >> 8) & 255]);

// Clear before every pixel. This simple GIF LZW stream is larger than a compressed
// one, but deterministic and independent of installed image libraries.
const imageData = frame => {
  const codes = Buffer.alloc(frame.length + 1);
  for (let i = 0; i < frame.length; i++) codes[i] = 8 | (frame[i] << 4);
  codes[frame.length] = 9;
  const blocks = [Buffer.from([3])];
  for (let i = 0; i < codes.length; i += 255) {
    const chunk = codes.subarray(i, i + 255);
    blocks.push(Buffer.from([chunk.length]), chunk);
  }
  blocks.push(Buffer.from([0]));
  return Buffer.concat(blocks);
};

const output = [
  Buffer.from('GIF89a', 'ascii'),
  word(width), word(height),
  Buffer.from([0xf2, 0, 0]), // global palette, eight colors
  Buffer.from(palette.flat()),
  Buffer.from([0x21, 0xff, 0x0b]),
  Buffer.from('NETSCAPE2.0', 'ascii'),
  Buffer.from([3, 1, 0, 0, 0]), // loop forever
];

for (let index = 0; index < frameCount; index++) {
  const frame = pixels();
  for (let x = 42; x < width - 42; x++) {
    const y = yAt(x);
    set(frame, x, y, 1);
    set(frame, x, y + 1, 1);
  }
  for (const x of [140, 360, 580]) {
    const y = yAt(x);
    circle(frame, x, y, 11, 4);
    circle(frame, x, y, 7, 0);
    circle(frame, x, y, 3, 5);
  }

  const phase = 2 * Math.PI * index / frameCount;
  const x = Math.round(42 + (width - 84) * (0.5 - 0.5 * Math.cos(phase)));
  const direction = Math.sin(phase) >= 0 ? 1 : -1;
  for (let trail = 1; trail <= 52; trail++) {
    const trailX = x - direction * trail;
    if (trailX >= 42 && trailX < width - 42) set(frame, trailX, yAt(trailX), 2);
  }
  circle(frame, x, yAt(x), 9, 6);
  circle(frame, x, yAt(x), 5, 3);

  output.push(Buffer.from([0x21, 0xf9, 4, 8]), word(7), Buffer.from([0, 0]));
  output.push(Buffer.from([0x2c]), word(0), word(0), word(width), word(height), Buffer.from([0]));
  output.push(imageData(frame));
}
output.push(Buffer.from([0x3b]));

const assetPath = path.join(__dirname, '..', 'assets', 'thread.gif');
fs.mkdirSync(path.dirname(assetPath), { recursive: true });
fs.writeFileSync(assetPath, Buffer.concat(output));
console.log(`Built ${assetPath}`);
