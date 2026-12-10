import test from 'node:test';
import assert from 'node:assert/strict';

function fakeDoc() {
  const makeNode = (tag) => ({
    tag,
    attrs: new Map(),
    children: [],
    setAttribute(k, v) { this.attrs.set(k, v); },
    appendChild(c) { this.children.push(c); return c; },
  });
  return { createElement: makeNode, createTextNode: (text) => ({ type: 'text', text }) };
}

globalThis.document = fakeDoc();
const { buildDevLine } = await import('../../public/js/components/shell.js');

const text = (n) => (n.type === 'text' ? n.text : n.children.map(text).join(''));
const links = (n) => (n.tag === 'a' ? [n] : (n.children ?? []).flatMap(links));

test('la línea para desarrolladores enlaza la API REST, el análisis v2 y muestra el MCP', () => {
  const line = buildDevLine(() => 'https://silma-api.activoslabovalle.trade');
  assert.equal(line.attrs.get('class'), 'footer-dev');
  const hrefs = links(line).map((a) => a.attrs.get('href'));
  assert.deepEqual(hrefs, [
    'https://silma-api.activoslabovalle.trade/api/v1/provincias',
    'https://silma-api.activoslabovalle.trade/api/v2/analisis',
  ]);
  for (const a of links(line)) assert.equal(a.attrs.get('rel'), 'noopener noreferrer');
  assert.match(text(line), /Servidor MCP: https:\/\/silma-api\.activoslabovalle\.trade\/mcp/);
});

test('sin una URL de API válida no se muestra la línea (nunca un enlace roto)', () => {
  assert.equal(buildDevLine(() => { throw new Error('URL base de API no configurada'); }), null);
});
