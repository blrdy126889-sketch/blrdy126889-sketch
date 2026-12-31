const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const projects = JSON.parse(fs.readFileSync(path.join(root, 'projects.json'), 'utf8'));
if (!Array.isArray(projects) || !projects.length) {
  throw new Error('projects.json needs at least one main project');
}

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
for (const item of projects) {
  for (const key of ['name', 'url', 'description', 'image', 'alt', 'label']) {
    if (typeof item[key] !== 'string' || !item[key].trim()) throw new Error(`Missing ${key} in project ${item.number || '?'}`);
  }
  if (!item.url.startsWith('https://github.com/')) throw new Error(`Invalid URL: ${item.url}`);
}

function mainItem(item) {
  return `<td width="50%" valign="top"><sub>${escape(item.label)}</sub><br /><a href="${escape(item.url)}"><img src="${escape(item.image)}" alt="${escape(item.alt)}" width="100%" /></a><br /><strong>${escape(item.name)}</strong><br /><sub>${escape(item.description)}</sub></td>`;
}

if (projects.length !== 3) throw new Error('The editorial spread expects three featured projects');
const feature = projects[0];
const gallery = `<p><sub>${escape(feature.label)} · FEATURE</sub></p>\n<a href="${escape(feature.url)}"><img src="${escape(feature.image)}" alt="${escape(feature.alt)}" width="100%" /></a>\n<p><strong>${escape(feature.name)}</strong><br /><sub>${escape(feature.description)}</sub></p>\n\n<table><tr>\n${projects.slice(1).map(mainItem).join('\n')}\n</tr></table>`;

const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
const start = '<!-- projects:start -->';
const end = '<!-- projects:end -->';
const before = readme.indexOf(start);
const after = readme.indexOf(end);
if (before < 0 || after < before || readme.indexOf(start, before + 1) >= 0) throw new Error('README project markers missing or duplicated');
fs.writeFileSync(readmePath, `${readme.slice(0, before + start.length)}\n\n${gallery}\n\n${readme.slice(after)}`);
console.log(`Built ${projects.length} main projects`);
