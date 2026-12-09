import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeHttpUrl, createEl, replaceChildrenSafe } from '../../public/js/utils/dom.js';

function fakeDoc() {
  const makeNode = (tag) => {
    const node = {
      tag,
      attrs: new Map(),
      children: [],
      get firstChild() {
        return this.children[0] ?? null;
      },
      setAttribute(k, v) {
        this.attrs.set(k, v);
      },
      appendChild(c) {
        this.children.push(c);
        return c;
      },
      removeChild(c) {
        const i = this.children.indexOf(c);
        if (i >= 0) this.children.splice(i, 1);
      },
    };
    return node;
  };
  return {
    createElement: (tag) => makeNode(tag),
    createTextNode: (text) => ({ type: 'text', text }),
  };
}

test('isSafeHttpUrl permite http/https y bloquea javascript/data', () => {
  assert.equal(isSafeHttpUrl('https://open-meteo.com/'), true);
  assert.equal(isSafeHttpUrl('http://localhost:8787'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl(''), false);
});

test('createEl usa nodos de texto (sin XSS) y bloquea eventos inline y URLs peligrosas', () => {
  const doc = fakeDoc();
  const payload = '<img src=x onerror=alert(1)>';
  const el = createEl('span', { className: 'chip', dataset: { level: 'vigilancia' } }, [payload], doc);
  assert.equal(el.attrs.get('class'), 'chip');
  assert.equal(el.attrs.get('data-level'), 'vigilancia');
  assert.deepEqual(el.children, [{ type: 'text', text: payload }]);

  assert.throws(() => createEl('button', { onclick: 'alert(1)' }, [], doc), /prohibido/);
  assert.throws(() => createEl('a', { href: 'javascript:alert(1)' }, ['x'], doc), /bloqueada/);

  const link = createEl('a', { href: 'provincias.html?id=huamanga' }, ['Ver'], doc);
  assert.equal(link.attrs.get('href'), 'provincias.html?id=huamanga');
});

test('replaceChildrenSafe reemplaza hijos sin innerHTML', () => {
  const doc = fakeDoc();
  const box = createEl('div', {}, ['antiguo'], doc);
  replaceChildrenSafe(box, [createEl('p', {}, ['nuevo'], doc)]);
  assert.equal(box.children.length, 1);
  assert.equal(box.children[0].tag, 'p');
});
