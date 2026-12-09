import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
const REQUIRED_PAGES = [
  'index.html',
  'mapa.html',
  'provincias.html',
  'alertas.html',
  'reportes.html',
  'transparencia.html',
  'acerca.html',
  '404.html',
];

function walkJs(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkJs(full, out);
    else if (e.name.endsWith('.js')) out.push(full);
  }
  return out;
}

test('todas las páginas HTML5 obligatorias cumplen estructura semántica, CSP y cero Tailwind/trackers', () => {
  for (const page of REQUIRED_PAGES) {
    const full = path.join(PUBLIC_DIR, page);
    assert.equal(fs.existsSync(full), true, `Falta página ${page}`);
    const html = fs.readFileSync(full, 'utf8');

    assert.match(html, /<html\s+lang="es"/i, `${page}: falta lang="es"`);
    assert.match(html, /<meta\s+name="viewport"/i, `${page}: falta viewport`);
    assert.match(html, /class="skip-link"/, `${page}: falta skip-link`);
    assert.match(html, /<main\b[^>]*id="main-content"/, `${page}: falta main-content`);
    assert.match(html, /<script\s+type="module"\s+src="js\/main\.js"><\/script>/, `${page}: falta main.js`);

    assert.doesNotMatch(html, /tailwindcss/i, `${page}: no debe usar Tailwind CDN`);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, `${page}: script inline prohibido por CSP`);
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i, `${page}: handler inline prohibido por CSP`);
    assert.doesNotMatch(html, /\sstyle\s*=/i, `${page}: atributo style inline prohibido`);
    assert.doesNotMatch(html, /gtag|google-analytics|doubleclick/i, `${page}: rastreadores prohibidos`);
  }
});

test('todo el código JS en public/js está libre de innerHTML/eval', () => {
  const files = walkJs(path.join(PUBLIC_DIR, 'js'));
  assert.ok(files.length >= 10, 'Deben existir los módulos JS de silma-app');
  for (const f of files) {
    const stripped = fs
      .readFileSync(f, 'utf8')
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(
      stripped,
      /\b(?:innerHTML|outerHTML|document\.write|eval\s*\(|new\s+Function)\b/,
      `Uso inseguro en ${path.relative(PUBLIC_DIR, f)}`,
    );
  }
});

test('_headers incluye CSP, nosniff, X-Frame-Options, Referrer-Policy y Permissions-Policy', () => {
  const headers = fs.readFileSync(path.join(PUBLIC_DIR, '_headers'), 'utf8');
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /X-Frame-Options:\s*DENY/);
  assert.match(headers, /Referrer-Policy:/);
  assert.match(headers, /Permissions-Policy:/);
});
