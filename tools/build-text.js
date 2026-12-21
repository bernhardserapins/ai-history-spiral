#!/usr/bin/env node
// Writes the plain-text timeline into index.html, between the "timeline:start" and "timeline:end" comments.
// Run it after editing js/data.js:   node tools/build-text.js
// (The page also rebuilds the text in the browser, so forgetting this only affects search engines
// and visitors without JavaScript.)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
global.window = global;
require(path.join(root, 'js/data.js'));
const { timelineHTML } = require(path.join(root, 'js/text.js'));
const file = path.join(root, 'index.html'), html = fs.readFileSync(file, 'utf8');
const a = '<!-- timeline:start -->', b = '<!-- timeline:end -->';
if (!html.includes(a) || !html.includes(b)) { console.error('index.html has lost its timeline markers'); process.exit(1); }
const out = html.slice(0, html.indexOf(a) + a.length) + '\n' + timelineHTML(window.AI_DATA) + '\n' + html.slice(html.indexOf(b));
fs.writeFileSync(file, out);
console.log(`index.html: wrote ${window.AI_DATA.milestones.length} milestones`);
