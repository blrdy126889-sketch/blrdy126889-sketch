const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const projects = JSON.parse(fs.readFileSync(path.join(root, 'projects.json'), 'utf8'));
if (!Array.isArray(projects) || !projects.length || projects.filter((item) => item.featured).length !== 1) {
  throw new Error('projects.json must contain projects and exactly one featured project');
}

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const featured = projects.find((item) => item.featured);
if (featured.visual !== 'pose') throw new Error('A featured project needs a matching poster visual in build-projects.js');
for (const item of projects) {
  for (const key of ['number', 'name', 'eyebrow', 'caption', 'url', 'description', 'stack']) {
    if (typeof item[key] !== 'string' || !item[key].trim()) throw new Error(`Missing ${key} in project ${item.number || '?'}`);
  }
  if (!item.url.startsWith('https://github.com/')) throw new Error(`Invalid project URL: ${item.url}`);
}

function poseDiagram(cx, cy, scale) {
  const points = {
    head: [0, -55], neck: [0, -22], leftShoulder: [-28, -18], rightShoulder: [28, -18],
    leftElbow: [-52, 12], leftHand: [-73, -12], rightElbow: [50, 5], rightHand: [72, -32],
    hip: [0, 45], leftHip: [-20, 42], rightHip: [20, 42], leftKnee: [-24, 85],
    rightKnee: [34, 82], leftFoot: [-43, 119], rightFoot: [52, 113],
  };
  const line = (a, b) => `<line x1="${points[a][0]}" y1="${points[a][1]}" x2="${points[b][0]}" y2="${points[b][1]}" stroke="#8b6f79" stroke-width="2.5" stroke-linecap="round"/>`;
  const limbs = [['neck', 'leftShoulder'], ['neck', 'rightShoulder'], ['leftShoulder', 'leftElbow'], ['leftElbow', 'leftHand'], ['rightShoulder', 'rightElbow'], ['rightElbow', 'rightHand'], ['neck', 'hip'], ['hip', 'leftHip'], ['hip', 'rightHip'], ['leftHip', 'leftKnee'], ['leftKnee', 'leftFoot'], ['rightHip', 'rightKnee'], ['rightKnee', 'rightFoot']];
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">
    <path d="M-100-80h-21v23 M100-80h21v23 M-100 133h-21v-23 M100 133h21v-23" fill="none" stroke="#b6a7a4" stroke-width="1.5"/>
    <circle cx="0" cy="-55" r="17" fill="none" stroke="#8b6f79" stroke-width="2.5"/>
    ${limbs.map(([a, b]) => line(a, b)).join('')}
    ${Object.entries(points).filter(([name]) => name !== 'head').map(([name, [x, y]]) => `<circle cx="${x}" cy="${y}" r="${name.includes('Hand') ? 6 : 4}" fill="${name.includes('Hand') ? '#332f35' : '#f4efe7'}" stroke="#8b6f79" stroke-width="2"/>`).join('')}
    <circle cx="72" cy="-32" r="14" fill="none" stroke="#9b7d80" opacity=".7"/>
  </g>`;
}

function poster(item, mobile) {
  const width = mobile ? 500 : 900;
  const height = mobile ? 410 : 300;
  const diagram = mobile ? poseDiagram(250, 231, 1.02) : poseDiagram(724, 139, 1.07);
  const titleSize = mobile ? 32 : 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">${escape(item.name)}</title>
  <desc id="desc">${escape(item.caption)}。画面包含用于说明姿势识别的关键点示意图。</desc>
  <rect width="${width}" height="${height}" rx="6" fill="#f4efe7"/>
  ${mobile ? '<path d="M24 126h452 M24 358h452" stroke="#c4b4aa"/>' : '<path d="M588 25v250 M36 263h520" stroke="#c4b4aa"/>'}
  <text x="${mobile ? 28 : 38}" y="${mobile ? 48 : 58}" fill="#8b6f79" font-family="Georgia,serif" font-size="15" letter-spacing="2">${escape(item.number)} / SELECTED WORK</text>
  <text x="${mobile ? 28 : 38}" y="${mobile ? 99 : 135}" fill="#332f35" font-family="'Noto Serif CJK SC','Songti SC',Georgia,serif" font-size="${titleSize}" font-weight="600">${escape(item.name)}</text>
  ${mobile ? '<!-- compact mobile layout -->' : `<text x="40" y="184" fill="#6f6265" font-family="'Noto Sans CJK SC','Microsoft YaHei',sans-serif" font-size="20">${escape(item.caption)}</text>`}
  ${diagram}
  <text x="${mobile ? 28 : 40}" y="${mobile ? 390 : 284}" fill="#8b6f79" font-family="Georgia,serif" font-size="13" letter-spacing="1">${escape(item.eyebrow)}  /  MEDIAPIPE · FLASK</text>
</svg>\n`;
}

fs.writeFileSync(path.join(root, 'project-01.svg'), poster(featured, false));
fs.writeFileSync(path.join(root, 'project-01-mobile.svg'), poster(featured, true));

function feature(item) {
  return `<p><a href="${escape(item.url)}"><picture><source media="(max-width: 600px)" srcset="./project-01-mobile.svg" /><img src="./project-01.svg" width="100%" alt="${escape(item.name)}：${escape(item.caption)}。姿势识别关键点示意图。" /></picture></a></p>

${escape(item.description)} [阅读项目 ↗](${item.url})<br />
<sub>${escape(item.stack)}</sub>`;
}

function indexItem(item) {
  return `<sub>${escape(item.number)} / ${escape(item.eyebrow)}</sub>

#### [${escape(item.name)} ↗](${item.url})

${escape(item.description)}<br />
<sub>${escape(item.stack)}</sub>`;
}

const other = projects.filter((item) => !item.featured);
const visible = other.slice(0, 3);
const hidden = other.slice(3);
const pieces = [feature(featured)];
if (visible.length) pieces.push('---', ...visible.flatMap((item, index) => index ? ['---', indexItem(item)] : [indexItem(item)]));
if (hidden.length) pieces.push('<details><summary>翻看更多作品</summary>\n', hidden.map(indexItem).join('\n\n---\n\n'), '</details>');
const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
const start = '<!-- projects:start -->';
const end = '<!-- projects:end -->';
const before = readme.indexOf(start);
const after = readme.indexOf(end);
if (before < 0 || after < before || readme.indexOf(start, before + 1) >= 0) throw new Error('README project markers missing or duplicated');
fs.writeFileSync(readmePath, `${readme.slice(0, before + start.length)}\n\n${pieces.join('\n\n')}\n\n${readme.slice(after)}`);
console.log(`Built ${projects.length} projects; featured ${featured.name}`);
