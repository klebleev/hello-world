// Собирает ../sky-data.js из каталогов пакета d3-celestial (BSD-3-Clause, Olaf Frohn).
// Запуск: npm pack d3-celestial, распаковать, затем
//   node build-data.js <путь к package/data>
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('usage: node build-data.js <d3-celestial data dir>'); process.exit(1); }
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const ra = x => +((x + 360) % 360).toFixed(3), r3 = x => +x.toFixed(3);

// Звёзды до 6-й величины: [ra, dec, mag, B-V, HIP, обозначение]
const names = read('starnames.json');
const stars = read('stars.6.json').features
  .map(f => {
    const n = names[f.id] || {}, [a, d] = f.geometry.coordinates;
    const des = n.bayer || n.flam || n.var || '';
    return [ra(a), r3(d), f.properties.mag, +(+f.properties.bv || 0).toFixed(2), f.id, des && n.c ? des + ' ' + n.c : ''];
  })
  .sort((a, b) => a[2] - b[2]);

const lines = {};
for (const f of read('constellations.lines.json').features)
  lines[f.id] = (lines[f.id] || []).concat(f.geometry.coordinates.map(l => l.flatMap(([a, d]) => [ra(a), r3(d)])));
const cons = {};
for (const f of read('constellations.json').features) {
  const [a, d] = f.geometry.coordinates, p = f.properties;
  if (!cons[f.id]) cons[f.id] = { ru: p.ru, en: p.la.replace('Maior', 'Major').replace('Bootes', 'Boötes'), ra: ra(a), dec: d, rank: +p.rank, lines: lines[f.id] || [] };
}

// Млечный Путь: 5 вложенных контуров -> карта яркости 360x180 (1 символ = 1 кв. градус)
const W = 360, H = 180, map = new Float32Array(W * H);
for (const f of read('milkyway.json').features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const hit = new Uint8Array(W * H);
  // Чётность пересечений вдоль меридиана от северного полюса: верно и для контуров,
  // которые опоясывают небо целиком (полюса лежат вне Млечного Пути).
  for (const poly of polys) for (const ring of poly) for (let i = 0; i < ring.length; i++) {
    let [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length];
    x2 -= 360 * Math.round((x2 - x1) / 360);
    if (x1 === x2) continue;
    if (x1 > x2) [x1, y1, x2, y2] = [x2, y2, x1, y1];
    for (let x = Math.ceil(x1 - .5); x + .5 < x2; x++) {
      const dec = y1 + (x + .5 - x1) / (x2 - x1) * (y2 - y1), col = ((x % W) + W) % W;
      for (let y = Math.max(0, Math.ceil(89.5 - dec)); y < H; y++) hit[y * W + col] ^= 1;
    }
  }
  for (let i = 0; i < hit.length; i++) map[i] += hit[i];
}
let m = map;
for (let pass = 0; pass < 2; pass++) {
  const o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const yy = y + dy; if (yy < 0 || yy >= H) continue;
      s += m[yy * W + (x + dx + W) % W]; n++;
    }
    o[y * W + x] = s / n;
  }
  m = o;
}
let mw = '';
for (const v of m) mw += String.fromCharCode(65 + Math.round(v / 5 * 25));

const out = '// Сгенерировано tools/build-data.js. Источник: d3-celestial (c) 2015 Olaf Frohn, BSD-3-Clause.\n' +
  'window.SKY = {\nstars: [\n' + stars.map(s => JSON.stringify(s)).join(',\n') + '\n],\ncons: {\n' +
  Object.entries(cons).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') +
  '\n},\nmilkyway: "' + mw + '"\n};\n';
fs.writeFileSync(path.join(__dirname, '..', 'sky-data.js'), out);
console.log(stars.length, 'stars', Object.keys(cons).length, 'constellations', out.length, 'bytes');
