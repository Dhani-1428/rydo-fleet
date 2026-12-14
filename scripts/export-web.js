#!/usr/bin/env node
/**
 * Export src/appHtml.js into public/index.html for Vercel / static hosting.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src', 'appHtml.js'), 'utf8');
const marker = 'export default "';
const start = src.indexOf(marker);
if (start < 0) throw new Error('export default string not found in appHtml.js');
let body = src.slice(start + marker.length);
if (body.endsWith('";\n')) body = body.slice(0, -3);
else if (body.endsWith('";')) body = body.slice(0, -2);
else throw new Error('unexpected appHtml.js ending');

function jsUnquote(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && i + 1 < s.length) {
      const n = s[++i];
      if (n === 'n') out += '\n';
      else if (n === 'r') out += '\r';
      else if (n === 't') out += '\t';
      else if (n === '"') out += '"';
      else if (n === '\\') out += '\\';
      else if (n === 'u' && i + 4 < s.length) {
        out += String.fromCharCode(parseInt(s.slice(i + 1, i + 5), 16));
        i += 4;
      } else out += n;
    } else out += s[i];
  }
  return out;
}

const html = jsUnquote(body);
const outDir = path.join(root, 'public');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html);
console.log('Wrote public/index.html (' + html.length + ' bytes)');
