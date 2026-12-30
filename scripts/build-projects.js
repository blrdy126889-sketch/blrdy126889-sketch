const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const projects = JSON.parse(fs.readFileSync(path.join(root, 'projects.json'), 'utf8'));
if (!Array.isArray(projects) || !projects.length) {
  throw new Error('projects.json needs at least one main project');
}

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
for (const item of projects) {
  for (const key of ['number', 'name', 'eyebrow', 'caption', 'url', 'description', 'stack', 'visual', 'visualAlt']) {
    if (typeof item[key] !== 'string' || !item[key].trim()) throw new Error(`Missing ${key} in project ${item.number || '?'}`);
  }
  if (!item.url.startsWith('https://github.com/')) throw new Error(`Invalid URL: ${item.url}`);
  if (path.basename(item.visual) !== item.visual || !fs.existsSync(path.join(root, item.visual))) {
    throw new Error(`Missing local project image: ${item.visual}`);
  }
}

function image(item) {
  return `\n\n<p align="center"><a href="${escape(item.url)}"><img src="./${escape(item.visual)}" width="360" alt="${escape(item.visualAlt)}" /></a></p>`;
}

function mainItem(item) {
  return `<sub>${escape(item.number)} / ${escape(item.eyebrow)}</sub>

#### [${escape(item.name)} ↗](${item.url})

${escape(item.caption)}。${escape(item.description)}${image(item)}

<sub>${escape(item.stack)}</sub>`;
}

const pieces = projects.map(mainItem);

const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
const start = '<!-- projects:start -->';
const end = '<!-- projects:end -->';
const before = readme.indexOf(start);
const after = readme.indexOf(end);
if (before < 0 || after < before || readme.indexOf(start, before + 1) >= 0) throw new Error('README project markers missing or duplicated');
fs.writeFileSync(readmePath, `${readme.slice(0, before + start.length)}\n\n${pieces.join('\n\n---\n\n')}\n\n${readme.slice(after)}`);
console.log(`Built ${projects.length} main projects`);
