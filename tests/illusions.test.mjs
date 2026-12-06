// End to end on the main path: load the engine straight out of the page, render, score, find, discover.
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../illusions.html', import.meta.url), 'utf8');
const src = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const ctx = {};
vm.runInNewContext(src, ctx);
const E = ctx.Illusions;
const at = (id, o = {}) => ({ ...E.defaults(E.byId[id]), ...o });
const s = (id, o) => E.score(E.byId[id], at(id, o));

test('covers all five mechanism groups the POC promised', () => {
  const fams = new Set(E.ILLUSIONS.map((d) => d.family));
  for (const f of ['Lightness', 'Geometric', 'Motion', 'Grid', 'Afterimage']) assert.ok(fams.has(f), f);
  assert.ok(E.ILLUSIONS.length >= 10);
});

test('every illusion renders an SVG at defaults and at random settings, with and without reveal', () => {
  const rand = E.rng(42);
  for (const ill of E.ILLUSIONS) {
    for (let i = 0; i < 20; i++) {
      const p = i === 0 ? E.defaults(ill) : Object.fromEntries(ill.params.map((q) => [q.key, q.min + rand() * (q.max - q.min)]));
      for (const reveal of [false, true]) {
        const out = E.render(ill, p, reveal);
        assert.match(out, /^<svg [^>]*viewBox="0 0 600 400"/, ill.id);
        assert.ok(out.endsWith('</svg>'), ill.id);
        assert.ok(!/NaN|undefined|Infinity/.test(out), `${ill.id} has a bad number`);
      }
      const sc = E.score(ill, p);
      assert.ok(sc >= 0 && sc <= 1, `${ill.id} score ${sc}`);
    }
    assert.notEqual(E.render(ill, E.defaults(ill), true), E.render(ill, E.defaults(ill), false), `${ill.id} reveal changes nothing`);
  }
});

test('two Cornsweet renders on one page never share gradient ids', () => {
  const ids = (x) => [...x.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const a = ids(E.render(E.byId.cornsweet, E.defaults(E.byId.cornsweet)));
  const b = ids(E.render(E.byId.cornsweet, E.defaults(E.byId.cornsweet)));
  assert.equal(a.length, 2);
  assert.ok(a.every((i) => !b.includes(i)));
});

test('defaults sit inside each parameter range', () => {
  for (const ill of E.ILLUSIONS) for (const q of ill.params) assert.ok(q.def >= q.min && q.def <= q.max, `${ill.id}.${q.key}`);
});

test('the strength model follows the reported trends', () => {
  assert.ok(s('cafewall', { mortar: 0.5 }) > s('cafewall', { mortar: 1 }), 'cafe wall: mid-grey mortar beats white mortar');
  assert.ok(s('cafewall', { thick: 0.04 }) > s('cafewall', { thick: 0.28 }), 'cafe wall: thin mortar beats thick');
  assert.equal(s('cafewall', { offset: 0 }), 0, 'cafe wall: aligned checkerboard has no illusion');
  assert.ok(s('zollner', { angle: 20 }) > s('zollner', { angle: 80 }), 'zollner: acute hatches');
  assert.ok(s('mullerlyer', { angle: 20 }) > s('mullerlyer', { angle: 80 }), 'muller-lyer: sharper fins');
  assert.ok(s('mullerlyer', { fin: 0.33 }) > s('mullerlyer', { fin: 0.06 }), 'muller-lyer: fins about a third of the shaft');
  assert.ok(s('scintillating', { disc: 1.4 }) > s('scintillating', { disc: 3 }), 'scintillating: disc about 1.4x bar');
  assert.ok(s('scintillating', { disc: 1.4 }) > s('scintillating', { disc: 0.7 }), 'scintillating: disc narrower than bar fails');
  assert.ok(s('drift', { asym: 1 }) > s('drift', { asym: 0 }), 'drift needs the asymmetric sequence');
  assert.equal(s('drift', { asym: 0 }), 0);
  assert.ok(s('simcontrast', { dark: 0, light: 1 }) > s('simcontrast', { dark: 0.45, light: 0.55 }), 'contrast: more surround contrast');
  assert.ok(s('hermann', { street: 0.2 }) > s('hermann', { street: 0.8 }), 'hermann: narrow streets');
});

test('find never makes things worse and is repeatable', () => {
  for (const ill of E.ILLUSIONS) {
    const start = E.defaults(ill), a = E.find(ill, { seed: 7, start }), b = E.find(ill, { seed: 7, start });
    assert.ok(a.strength >= E.score(ill, start) - 1e-12, ill.id);
    assert.deepEqual(a.params, b.params, ill.id);
    for (const q of ill.params) assert.ok(a.params[q.key] >= q.min && a.params[q.key] <= q.max, `${ill.id}.${q.key}`);
  }
  const weak = at('zollner', { angle: 80, density: 4 });
  assert.ok(E.find(E.byId.zollner, { seed: 3, start: weak }).strength > E.score(E.byId.zollner, weak) + 0.3);
});

test('discover returns strong candidates from several mechanisms, strongest first', () => {
  const out = E.discover({ seed: 5 });
  assert.ok(out.length >= 6);
  assert.ok(new Set(out.map((c) => E.byId[c.id].family)).size >= 3);
  for (let i = 1; i < out.length; i++) assert.ok(out[i - 1].strength >= out[i].strength);
  for (const c of out) assert.ok(c.strength >= 0.5);
});

test('page is self-contained: no external scripts, styles, fonts or requests', () => {
  assert.ok(!/<script[^>]+src=/i.test(html));
  assert.ok(!/<link[^>]+rel=["']?stylesheet/i.test(html));
  assert.ok(!/@import|url\(\s*["']?https?:/i.test(html));
  assert.ok(!/\bfetch\(|XMLHttpRequest|new Worker/.test(html));
  assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(html), 'only the SVG namespace URL is allowed');
});
