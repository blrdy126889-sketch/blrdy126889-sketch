// Edit projects.json, then run `node scripts/build-projects.js`.
// GitHub READMEs cannot load sibling images from within an SVG, so each cover is self-contained.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const projects = JSON.parse(fs.readFileSync(path.join(root, 'projects.json'), 'utf8'));
if (!projects.length) throw new Error('Add a project to projects.json first.');

const xml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const html = xml;
const produced = [];

for (const [index, project] of projects.entries()) {
  for (const key of ['number', 'name', 'eyebrow', 'caption', 'image', 'url', 'description']) {
    if (!project[key]) throw new Error(`Project ${index + 1} is missing ${key}.`);
  }
  if (path.basename(project.image) !== project.image) throw new Error(`Use an image in the repository root: ${project.image}`);
  if (!/^https:\/\/github\.com\//.test(project.url)) throw new Error(`Unexpected project URL: ${project.url}`);
  if (project.name.length > 20 || project.caption.length > 20) throw new Error(`Shorten the cover copy: ${project.name}`);
  const imagePath = path.join(root, project.image);
  const mime = {'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'}[path.extname(imagePath).toLowerCase()];
  if (!mime) throw new Error(`Unsupported image type: ${project.image}`);
  const image = fs.readFileSync(imagePath).toString('base64');
  const imageOnLeft = index % 2 === 0;
  const imageX = imageOnLeft ? 0 : 510;
  const textX = imageOnLeft ? 425 : 35;
  const dividerX = imageOnLeft ? 390 : 510;
  const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 270" role="img" aria-labelledby="title desc">
  <title id="title">${xml(project.name)}</title>
  <desc id="desc">${xml(project.description)}</desc>
  <defs><clipPath id="card"><rect width="900" height="270" rx="8"/></clipPath></defs>
  <g clip-path="url(#card)">
    <rect width="900" height="270" fill="#eee8df"/>
    <image x="${imageX}" y="0" width="390" height="270" preserveAspectRatio="xMidYMid slice" href="data:${mime};base64,${image}"/>
    <path d="M${dividerX} 0v270M${textX} 225h430" stroke="#b8aa9e" stroke-width="1"/>
    <text x="${textX}" y="55" fill="#6e252e" font-family="Georgia, 'Noto Serif CJK SC', serif" font-size="19" letter-spacing="1">${xml(project.number)} / ${xml(project.eyebrow)}</text>
    <text x="${textX}" y="130" fill="#152532" font-family="Georgia, 'Noto Serif CJK SC', 'Songti SC', serif" font-size="36" font-weight="600">${xml(project.name)}</text>
    <text x="${textX}" y="180" fill="#5e5a57" font-family="Georgia, 'Noto Serif CJK SC', serif" font-size="22">${xml(project.caption)}</text>
    <path d="M${textX + 411} 244h20m-8-8 8 8-8 8" fill="none" stroke="#6e252e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>\n`;
  const coverName = `project-${project.number}.svg`;
  fs.writeFileSync(path.join(root, coverName), cover);
  const mobileCover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 390" role="img" aria-labelledby="title desc">
  <title id="title">${xml(project.name)}</title>
  <desc id="desc">${xml(project.description)}</desc>
  <defs><clipPath id="card"><rect width="500" height="390" rx="8"/></clipPath></defs>
  <g clip-path="url(#card)">
    <rect width="500" height="390" fill="#eee8df"/>
    <image x="0" y="0" width="500" height="240" preserveAspectRatio="xMidYMid slice" href="data:${mime};base64,${image}"/>
    <path d="M0 240h500M24 365h452" stroke="#b8aa9e" stroke-width="1"/>
    <text x="24" y="270" fill="#6e252e" font-family="Georgia, 'Noto Serif CJK SC', serif" font-size="17" letter-spacing="1">${xml(project.number)} / ${xml(project.eyebrow)}</text>
    <text x="24" y="315" fill="#152532" font-family="Georgia, 'Noto Serif CJK SC', 'Songti SC', serif" font-size="31" font-weight="600">${xml(project.name)}</text>
    <text x="24" y="347" fill="#5e5a57" font-family="Georgia, 'Noto Serif CJK SC', serif" font-size="19">${xml(project.caption)}</text>
    <path d="M449 375h20m-8-8 8 8-8 8" fill="none" stroke="#6e252e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>\n`;
  const mobileCoverName = `project-${project.number}-mobile.svg`;
  fs.writeFileSync(path.join(root, mobileCoverName), mobileCover);
  produced.push(coverName, mobileCoverName);
}

const card = p => `<a href="${html(p.url)}"><picture><source media="(max-width: 600px)" srcset="./project-${html(p.number)}-mobile.svg" /><img src="./project-${html(p.number)}.svg" width="100%" alt="${html(p.name)}：${html(p.description)}" /></picture></a>`;
const rows = [];
for (const p of projects.slice(0, 3)) rows.push(`<p>${card(p)}</p>`);
const more = projects.slice(3);
if (more.length) {
  rows.push(`<details>\n<summary>翻看更多作品 · ${more.length} 件</summary>\n\n${more.map(p => `<p>${card(p)}</p>`).join('\n\n')}\n</details>`);
}
const start = '<!-- projects:start -->';
const end = '<!-- projects:end -->';
const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
if (!readme.includes(start) || !readme.includes(end)) throw new Error('README.md is missing project markers.');
const section = `${start}\n\n${rows.join('\n\n')}\n\n${end}`;
fs.writeFileSync(readmePath, readme.replace(new RegExp(`${start}[\\s\\S]*?${end}`), section));
console.log(`Built ${produced.join(', ')} and updated README.md.`);
