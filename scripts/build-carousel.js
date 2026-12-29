// Run `node scripts/build-carousel.js` after editing projects.json.
// The result is one self-contained SVG: GitHub does not load sibling images from inside SVGs.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const projects = JSON.parse(fs.readFileSync(path.join(root, 'projects.json'), 'utf8'));
if (projects.length < 2) throw new Error('Add at least two projects to build the carousel.');

const W = 900;
const H = 500;
const imageH = 375;
const secondsPerSlide = 6;
const transitionSeconds = 0.85;
const escapeXml = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));

for (const project of projects) {
  for (const key of ['number', 'name', 'eyebrow', 'image', 'url', 'description']) {
    if (!project[key]) throw new Error(`Missing ${key} in projects.json`);
  }
  if (!/^https:\/\/github\.com\//.test(project.url)) throw new Error(`Unexpected project URL: ${project.url}`);
  if (project.name.length > 22) throw new Error(`Shorten the carousel title: ${project.name}`);
}

function slide(project, index, total) {
  const imagePath = path.join(root, project.image);
  const extension = path.extname(imagePath).toLowerCase();
  const mime = {'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'}[extension];
  if (!mime) throw new Error(`Unsupported image type: ${project.image}`);
  const bytes = fs.readFileSync(imagePath).toString('base64');
  const x = index * W;
  return `
    <g${index === 0 ? ' id="slide-0"' : ''} transform="translate(${x} 0)">
      <rect width="${W}" height="${H}" fill="#eee8df"/>
      <image x="0" y="0" width="${W}" height="${imageH}" preserveAspectRatio="xMidYMid slice" href="data:${mime};base64,${bytes}"/>
      <path d="M0 ${imageH}h${W}" stroke="#c7b9aa"/>
      <text x="30" y="405" fill="#6e252e" font-family="Georgia, 'Noto Serif CJK SC', serif" font-size="15" letter-spacing="2">${escapeXml(project.number)} / ${escapeXml(project.eyebrow)}</text>
      <text x="30" y="460" fill="#152532" font-family="Georgia, 'Noto Serif CJK SC', 'Songti SC', serif" font-size="34" font-weight="600">${escapeXml(project.name)}</text>
      <text x="866" y="407" text-anchor="end" fill="#706a64" font-family="Georgia, serif" font-size="16">${String(index % total + 1).padStart(2,'0')} / ${String(total).padStart(2,'0')}</text>
      <circle cx="850" cy="449" r="13" fill="none" stroke="#6e252e" stroke-width="1.5"/>
      <path d="M844 449h12m-5-5 5 5-5 5" fill="none" stroke="#6e252e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M30 483h836" stroke="#b7a99a"/>
    </g>`;
}

// Each slide rests for five seconds, then glides to the next in 0.85 seconds.
// Duplicating the first slide makes the loop back to the start invisible.
const totalDuration = projects.length * secondsPerSlide;
const times = [0];
const values = ['0 0'];
for (let i = 0; i < projects.length; i++) {
  times.push((i * secondsPerSlide + secondsPerSlide - transitionSeconds) / totalDuration);
  values.push(`${-i * W} 0`);
  times.push(((i + 1) * secondsPerSlide) / totalDuration);
  values.push(`${-(i + 1) * W} 0`);
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
  <title id="title">作品选页 · 自动滑动的项目画廊</title>
  <desc id="desc">${escapeXml(projects.map(p => p.name).join('；'))}。项目链接和说明见画廊下方。</desc>
  <defs><clipPath id="frame"><rect width="${W}" height="${H}" rx="8"/></clipPath></defs>
  <g clip-path="url(#frame)">
    <g>
      ${projects.map((p, i) => slide(p, i, projects.length)).join('')}
      <use href="#slide-0" x="${projects.length * W}"/>
      <animateTransform attributeName="transform" type="translate" dur="${totalDuration}s" repeatCount="indefinite" calcMode="linear" keyTimes="${times.map(t => t.toFixed(6)).join(';')}" values="${values.join(';')}"/>
    </g>
  </g>
</svg>\n`;

fs.writeFileSync(path.join(root, 'projects-carousel.svg'), svg);
const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
const start = '<!-- projects:start -->';
const end = '<!-- projects:end -->';
if (!readme.includes(start) || !readme.includes(end)) throw new Error('README.md is missing project markers.');
const links = projects.map(p => `**${p.number}**　[${p.name}](${p.url}) · ${p.eyebrow}<br />\n<sub>${p.description}</sub>`).join('\n\n');
const section = `${start}\n\n<img src="./projects-carousel.svg" alt="自动滑动的项目画廊：${projects.map(p => p.name).join('、')}" width="100%" />\n\n<sub>作品目录 / ${String(projects.length).padStart(2, '0')} 件 · 点击标题进入仓库</sub>\n\n${links}\n\n${end}`;
fs.writeFileSync(readmePath, readme.replace(new RegExp(`${start}[\\s\\S]*?${end}`), section));
console.log(`Built projects-carousel.svg with ${projects.length} projects (${(Buffer.byteLength(svg) / 1048576).toFixed(1)} MiB).`);
