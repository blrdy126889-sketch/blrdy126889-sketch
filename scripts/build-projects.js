// Edit projects.json, then run `node scripts/build-projects.js`.
// Each project cover is a self-contained SVG so it renders in a GitHub README.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const projects = JSON.parse(fs.readFileSync(path.join(root, 'projects.json'), 'utf8'));
if (!projects.length) throw new Error('Add a project to projects.json first.');

const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const dark = project => project.visual === 'sources';
const palette = project => dark(project)
  ? {bg:'#eee7e0', ink:'#332f35', muted:'#6f6265', accent:'#8b6f79', line:'#c4b4aa'}
  : {bg:'#f4efe7', ink:'#332f35', muted:'#6f6265', accent:'#8b6f79', line:'#c4b4aa'};

function artwork(project, mobile) {
  const p = palette(project);
  if (project.visual === 'memory') {
    const x = mobile ? 36 : 564;
    const y = mobile ? 222 : 92;
    const gap = mobile ? 168 : 142;
    return `<path d="M${x} ${y}h${gap * 2}" stroke="${p.line}" stroke-width="2"/>
      <path d="M${x + gap} ${y}c39-31 64-31 104 0" fill="none" stroke="${p.accent}" stroke-width="2"/>
      ${['记录','找回','对话'].map((label,i) => `<circle cx="${x + i*gap}" cy="${y}" r="${i===1?12:7}" fill="${i===1?p.accent:p.ink}"/><text x="${x+i*gap}" y="${y+36}" fill="${p.muted}" font-family="'Noto Sans CJK SC','Microsoft YaHei',sans-serif" font-size="17" text-anchor="middle">${label}</text>`).join('')}`;
  }
  if (project.visual === 'sources') {
    const x = mobile ? 30 : 550;
    const y = mobile ? 190 : 42;
    const width = mobile ? 440 : 312;
    return `<rect x="${x}" y="${y}" width="${width}" height="28" rx="5" fill="none" stroke="${p.line}"/>
      <circle cx="${x+17}" cy="${y+14}" r="5" fill="none" stroke="${p.accent}" stroke-width="2"/><path d="M${x+21} ${y+18}l6 6" stroke="${p.accent}" stroke-width="2"/>
      <path d="M${x+43} ${y+14}h${width-68}" stroke="${p.line}" stroke-width="2"/>
      ${Array.from({length: mobile ? 1 : 2},(_,i) => `<rect x="${x}" y="${y+42+i*48}" width="${width}" height="36" rx="4" fill="#e3d7d1"/><path d="M${x+15} ${y+53+i*48}h${width-86}M${x+15} ${y+63+i*48}h${width-135}" stroke="${p.muted}" stroke-width="2" opacity=".55"/><text x="${x+width-42}" y="${y+65+i*48}" fill="${p.accent}" font-family="Georgia,serif" font-size="17">0${i+1}</text>`).join('')}`;
  }
  return `<circle cx="${mobile?250:704}" cy="${mobile?233:108}" r="64" fill="none" stroke="${p.line}" stroke-width="2"/><text x="${mobile?250:704}" y="${mobile?250:125}" fill="${p.accent}" text-anchor="middle" font-family="Georgia,serif" font-size="54">${esc(project.number)}</text>`;
}

function cover(project, mobile) {
  const p = palette(project);
  const w = mobile ? 500 : 900;
  const h = mobile ? 300 : 210;
  const titleSize = project.name.length > 17 ? (mobile ? 27 : 29) : (mobile ? 32 : 35);
  const eyebrowY = mobile ? 47 : 46;
  const titleY = mobile ? 104 : 111;
  const captionY = mobile ? 145 : 154;
  const x = mobile ? 29 : 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(project.name)}</title>
  <desc id="desc">${esc(project.description)}</desc>
  <rect width="${w}" height="${h}" rx="5" fill="${p.bg}"/>
  <path d="M${x} ${mobile?170:182}h${mobile?442:820}" stroke="${p.line}"/>
  <text x="${x}" y="${eyebrowY}" fill="${p.accent}" font-family="Georgia,'Noto Sans CJK SC',serif" font-size="17" letter-spacing="1">${esc(project.number)} / ${esc(project.eyebrow)}</text>
  <text x="${x}" y="${titleY}" fill="${p.ink}" font-family="'Noto Serif CJK SC','Songti SC',Georgia,serif" font-size="${titleSize}" font-weight="600">${esc(project.name)}</text>
  <text x="${x}" y="${captionY}" fill="${p.muted}" font-family="'Noto Sans CJK SC','Microsoft YaHei',sans-serif" font-size="18">${esc(project.caption)}</text>
  ${artwork(project,mobile)}
  <path d="M${mobile?451:849} ${mobile?267:194}h17m-7-7 7 7-7 7" fill="none" stroke="${p.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>\n`;
}

for (const [index, project] of projects.entries()) {
  for (const key of ['number','name','eyebrow','caption','url','description','stack']) {
    if (!project[key]) throw new Error(`Project ${index+1} is missing ${key}.`);
  }
  if (!/^\d{2}$/.test(project.number)) throw new Error(`Use a two-digit project number: ${project.number}`);
  if (!/^https:\/\/github\.com\//.test(project.url)) throw new Error(`Unexpected project URL: ${project.url}`);
  fs.writeFileSync(path.join(root,`project-${project.number}.svg`), cover(project,false));
  fs.writeFileSync(path.join(root,`project-${project.number}-mobile.svg`), cover(project,true));
}

const block = project => `<p><a href="${esc(project.url)}"><picture><source media="(max-width: 600px)" srcset="./project-${esc(project.number)}-mobile.svg" /><img src="./project-${esc(project.number)}.svg" width="100%" alt="${esc(project.name)}：${esc(project.description)}" /></picture></a></p>\n\n${esc(project.description)} [阅读项目 ↗](${project.url})<br />\n<sub>${esc(project.stack)}</sub>`;
const visible = projects.slice(0,3).map(block).join('\n\n<br />\n\n');
const more = projects.slice(3);
const blocks = more.length ? `${visible}\n\n<details>\n<summary>翻看更多作品 · ${more.length} 件</summary>\n\n${more.map(block).join('\n\n<br />\n\n')}\n</details>` : visible;
const start = '<!-- projects:start -->';
const end = '<!-- projects:end -->';
const readmePath = path.join(root,'README.md');
const readme = fs.readFileSync(readmePath,'utf8');
if (!readme.includes(start) || !readme.includes(end)) throw new Error('README.md is missing project markers.');
fs.writeFileSync(readmePath,readme.replace(new RegExp(`${start}[\\s\\S]*?${end}`), `${start}\n\n${blocks}\n\n${end}`));
console.log(`Built ${projects.length} project covers and updated README.md.`);
