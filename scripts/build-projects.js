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
  const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 470" role="img" aria-labelledby="title desc">
  <title id="title">${xml(project.name)}</title>
  <desc id="desc">${xml(project.description)}</desc>
  <defs><clipPath id="card"><rect width="500" height="470" rx="8"/></clipPath></defs>
  <g clip-path="url(#card)">
    <rect width="500" height="470" fill="#eee8df"/>
    <image x="0" y="0" width="500" height="300" preserveAspectRatio="xMidYMid slice" href="data:${mime};base64,${image}"/>
    <rect x="0" y="300" width="500" height="170" fill="#eee8df"/>
    <path d="M0 300h500M25 443h450" stroke="#b8aa9e" stroke-width="1"/>
    <text x="25" y="332" fill="#6e252e" font-family="Georgia, 'Noto Serif CJK SC', serif" font-size="17" letter-spacing="1">${xml(project.number)} / ${xml(project.eyebrow)}</text>
    <text x="25" y="383" fill="#152532" font-family="Georgia, 'Noto Serif CJK SC', 'Songti SC', serif" font-size="29" font-weight="600">${xml(project.name)}</text>
    <text x="25" y="415" fill="#5e5a57" font-family="Georgia, 'Noto Serif CJK SC', serif" font-size="18">${xml(project.caption)}</text>
    <path d="M455 386h20m-8-8 8 8-8 8" fill="none" stroke="#6e252e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>\n`;
  const coverName = `project-${project.number}.svg`;
  fs.writeFileSync(path.join(root, coverName), cover);
  produced.push(coverName);
}

const card = p => `<a href="${html(p.url)}"><img src="./project-${html(p.number)}.svg" width="49%" alt="${html(p.name)}：${html(p.description)}" /></a>`;
const rows = [];
for (let i = 0; i < Math.min(4, projects.length); i += 2) rows.push(`<p align="center">\n  ${projects.slice(i, i + 2).map(card).join('\n  ')}\n</p>`);
const more = projects.slice(4);
if (more.length) {
  const moreRows = [];
  for (let i = 0; i < more.length; i += 2) moreRows.push(`<p align="center">\n  ${more.slice(i, i + 2).map(card).join('\n  ')}\n</p>`);
  rows.push(`<details>\n<summary>翻看更多作品 · ${more.length} 件</summary>\n\n${moreRows.join('\n\n')}\n</details>`);
}
const start = '<!-- projects:start -->';
const end = '<!-- projects:end -->';
const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
if (!readme.includes(start) || !readme.includes(end)) throw new Error('README.md is missing project markers.');
const section = `${start}\n\n${rows.join('\n\n')}\n\n${end}`;
fs.writeFileSync(readmePath, readme.replace(new RegExp(`${start}[\\s\\S]*?${end}`), section));
console.log(`Built ${produced.join(', ')} and updated README.md.`);
