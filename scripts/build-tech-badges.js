// Build small two-tone SVG badges that match the profile's PAGE VIEWS badge.
const fs = require('node:fs');
const path = require('node:path');

const groups = [
  ['BACKEND', ['Java', 'Spring Boot', 'Python', 'Flask', 'REST API']],
  ['AI', ['RAG', 'Embedding', 'Milvus', 'BM25', 'SSE']],
  ['DATA', ['MySQL', 'Redis', 'RabbitMQ', 'Docker', 'Git']],
  ['UI', ['Vue 3', 'MediaPipe']],
  ['VISION', ['YOLO', 'OpenCV']],
];
const folder = path.join(__dirname, '..', 'assets', 'tech-badges');
fs.mkdirSync(folder, { recursive: true });
const fileName = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const xml = value => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);

for (const [group, technologies] of groups) {
  for (const technology of technologies) {
    const leftWidth = Math.ceil(group.length * 8.4 + 22);
    const rightWidth = Math.ceil(technology.length * 8.4 + 22);
    const width = leftWidth + rightWidth;
    const title = `${group} / ${technology}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="28" viewBox="0 0 ${width} 28" role="img" aria-labelledby="title"><title id="title">${xml(title)}</title><rect width="${leftWidth}" height="28" fill="#424750"/><rect x="${leftWidth}" width="${rightWidth}" height="28" fill="#8b6f79"/><g fill="#ffffff" font-family="Consolas,'DejaVu Sans Mono',monospace" font-size="14" text-anchor="middle" dominant-baseline="central"><text x="${leftWidth / 2}" y="14">${xml(group)}</text><text x="${leftWidth + rightWidth / 2}" y="14">${xml(technology)}</text></g></svg>\n`;
    fs.writeFileSync(path.join(folder, `${fileName(group)}-${fileName(technology)}.svg`), svg);
  }
}
console.log(`Built ${groups.reduce((count, [, technologies]) => count + technologies.length, 0)} badges in ${folder}.`);
