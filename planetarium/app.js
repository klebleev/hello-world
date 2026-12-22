{
const A = window.Astronomy, C = window.CAT, D = Math.PI / 180;
const $ = id => document.getElementById(id), cv = $('sky'), g = cv.getContext('2d'), panel = $('panel');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const eq = (ra, dec) => [Math.cos(dec * D) * Math.cos(ra * D), Math.cos(dec * D) * Math.sin(ra * D), Math.sin(dec * D)];

// ---------- Состояние ----------
let lang = 'ru', place = null, off = 0, t = 0, view = { az: 145, alt: 24, fov: 75 };
let show = { lines: true, names: true, milky: true, grid: false, ecl: false }, dark = 6.2;
let mode = 'intro', stopI = -1, sel = null, night = null, tour = { stops: [], dawn: null };
let tts = null, reading = false, playing = false, anim = null, hits = [];
const L = (ru, en) => lang === 'ru' ? ru : en;
const P = pair => pair[lang === 'ru' ? 0 : 1];
const KEY = 'planetarium';
const save = () => { try { localStorage[KEY] = JSON.stringify({ lang, place, show, dark }); } catch {} };

// ---------- Числа, даты, стороны света ----------
const loc = () => lang === 'ru' ? 'ru-RU' : 'en-GB';
const num = (x, d = 0) => (d ? x.toFixed(d) : x < 100 ? String(x) : x.toLocaleString(loc())).replace('-', '−').replace(/\.(?=\d+$)/, lang === 'ru' ? ',' : '.');
const fmts = {};
const fmt = (ms, o) => { const k = lang + place.tz + JSON.stringify(o); return (fmts[k] ||= new Intl.DateTimeFormat(loc(), { timeZone: place.tz, ...o })).format(ms); };
const hm = ms => fmt(ms, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dayMonth = d => fmt(d, { day: 'numeric', month: 'long' });
const dirI = az => Math.round(((az % 360) + 360) % 360 / 45) % 8;
const dirAt = az => lang === 'ru' ? C.dirs[dirI(az)][1] : 'in the ' + C.dirs[dirI(az)][2];
function nightLabel(long) {
  const a = night.start, b = night.end, da = fmt(a, { day: 'numeric' }), db = fmt(b, { day: 'numeric' });
  if (!long) { const m = fmt(b, { day: 'numeric', month: 'short' }).replace('.', ''); return `${da}–${m}`; }
  const same = fmt(a, { month: 'long' }) === fmt(b, { month: 'long' });
  return L(`Ночь с ${same ? da : dayMonth(a)} на ${dayMonth(b)}`, `Night of ${same ? da : dayMonth(a)} to ${dayMonth(b)}`);
}

// ---------- Астрономия ----------
const stars = SKY.stars.map(s => ({ v: eq(s[0], s[1]), ra: s[0], dec: s[1], mag: s[2], hip: s[4], des: s[5], col: tint(s[3]) }));
const byHip = new Map(stars.map(s => [s.hip, s]));
const cons = Object.entries(SKY.cons).map(([id, c]) => ({ id, ...c, v: eq(c.ra, c.dec), seg: c.lines.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(eq(l[i], l[i + 1])); return o; }) }));
const conBy = Object.fromEntries(cons.map(c => [c.id, c]));
const deep = Object.fromEntries(Object.entries(C.deep).map(([k, d]) => [k, { v: eq(d[2], d[3]), ra: d[2], dec: d[3], mag: d[4], size: d[5], d }]));
const BODIES = Object.keys(C.bodies);
const milky = Uint8Array.from(SKY.milkyway, c => c.charCodeAt(0) - 65);
function tint(bv) { return bv < -.05 ? '#b9d2ff' : bv < .25 ? '#dce8ff' : bv < .5 ? '#f8f8ff' : bv < .85 ? '#fff4dc' : bv < 1.25 ? '#ffe0b4' : '#ffc592'; }

const obs = () => new A.Observer(place.lat, place.lon, 100);
// Матрица: экваториальные J2000 -> [восток, север, зенит]
function matrix(ms) {
  const r = A.Rotation_EQJ_HOR(new Date(ms), obs()).rot;
  return [[-r[0][1], -r[1][1], -r[2][1]], [r[0][0], r[1][0], r[2][0]], [r[0][2], r[1][2], r[2][2]]];
}
const toHor = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
function bodyVec(b, ms) { // топоцентрическое направление
  const d = new Date(ms), p = A.GeoVector(b, d, true), o = A.ObserverVector(d, obs(), false);
  return unit([p.x - o.x, p.y - o.y, p.z - o.z]);
}
function vecOf(id, ms) {
  const k = id.slice(2);
  if (id[0] === 'b') return bodyVec(k, ms);
  if (id[0] === 's') return byHip.get(+k).v;
  if (id[0] === 'd') return deep[k].v;
  if (id[0] === 'c') return conBy[k].v;
  return eq(...k.split(',').map(Number)); // r: радиант
}
const altaz = h => ({ alt: Math.asin(clamp(h[2], -1, 1)) / D, az: (Math.atan2(h[0], h[1]) / D + 360) % 360 });
const now = (id, ms) => altaz(toHor(matrix(ms), vecOf(id, ms)));
const sep = (a, b, ms) => Math.acos(clamp(dot(vecOf(a, ms), vecOf(b, ms)), -1, 1)) / D;
const altAt = (id, s) => altaz(toHor(s.M, vecOf(id, s.t))).alt, azAt = (id, s) => altaz(toHor(s.M, vecOf(id, s.t))).az;
const magOf = id => { const k = id.slice(2); return id[0] === 'b' ? night.mag[k] : id[0] === 's' ? byHip.get(+k).mag : id[0] === 'd' ? deep[k].mag : 0; };
const isEvent = f => { try { const e = f(); return e ? (e.time || e).date.getTime() : null; } catch { return null; } };
function target(id) {
  if (id[0] === 'b') return id.slice(2);
  const o = id[0] === 's' ? byHip.get(+id.slice(2)) : id[0] === 'd' ? deep[id.slice(2)] : conBy[id.slice(2)];
  A.DefineStar('Star1', o.ra / 15, o.dec, 1000); return 'Star1';
}
const riseSet = (id, dir) => isEvent(() => A.SearchRiseSet(target(id), obs(), dir, new Date(night.noon), 1));
const transit = id => isEvent(() => A.SearchHourAngle(target(id), obs(), 0, new Date(night.noon)));

function name(id) {
  const k = id.slice(2);
  if (id[0] === 'b') return P(C.bodies[k]);
  if (id[0] === 's') { const n = C.stars[k]; return n ? P(n) : byHip.get(+k).des || 'HIP ' + k; }
  if (id[0] === 'd') return P(C.deep[k]);
  if (id[0] === 'c') return lang === 'ru' ? conBy[k].ru : conBy[k].en;
  return '';
}
function conAt(id, ms) {
  const v = vecOf(id, ms), a = altaz([v[1], v[0], v[2]]);
  return A.Constellation(a.az / 15, a.alt).symbol;
}
function inCon(id, ms) {
  const s = conAt(id, ms), c = conBy[s];
  return lang === 'ru' ? (C.gen[s] ? 'в созвездии ' + C.gen[s] : 'в созвездии ' + (c ? c.ru : s)) : 'in ' + (c ? c.en : s);
}
function phaseName(ms) {
  const p = A.MoonPhase(new Date(ms)), i = [6, 84, 96, 174, 186, 264, 276, 354, 361].findIndex(x => p < x);
  return P([['новая Луна', 'new Moon'], ['растущий серп', 'waxing crescent'], ['Луна в первой четверти', 'first-quarter Moon'], ['растущая Луна', 'waxing gibbous Moon'],
    ['полная Луна', 'full Moon'], ['убывающая Луна', 'waning gibbous Moon'], ['Луна в последней четверти', 'last-quarter Moon'], ['старый серп', 'waning crescent'], ['новая Луна', 'new Moon']][i]);
}

function makeNight() {
  const H = 36e5, solar = Date.now() + place.lon / 15 * H, day = Math.floor(solar / 864e5) * 864e5;
  const noonOf = d => d + 12 * H - place.lon / 15 * H;
  let noon = noonOf(day);
  const o = obs();
  // До рассвета «сегодняшняя ночь» — та, что ещё идёт
  const sunH = now('b:Sun', Date.now()).alt;
  if (Date.now() < noon && sunH < -6) noon -= 864e5;
  noon += off * 864e5;
  const n = new Date(noon);
  const set = isEvent(() => A.SearchRiseSet('Sun', o, -1, n, 1)), rise = isEvent(() => A.SearchRiseSet('Sun', o, 1, set ? new Date(set) : n, 1));
  const start = set ? set - 20 * 6e4 : noon, end = set && rise ? rise + 20 * 6e4 : noon + 864e5;
  const samples = [];
  for (let ms = start; ms <= end; ms += 5 * 6e4) { const M = matrix(ms), h = toHor(M, bodyVec('Sun', ms)); samples.push({ t: ms, M, sun: Math.asin(h[2]) / D }); }
  const mid = new Date(noon + 12 * H), mag = {};
  for (const b of BODIES) mag[b] = A.Illumination(b, mid).mag;
  mag.Sun = -26.7;
  night = { noon, start, end, set, rise, samples, mag, sunLon: A.SunPosition(mid).elon, sunDec: Math.asin(bodyVec('Sun', noon + 12 * H)[2]) / D, moonLit: A.Illumination('Moon', mid).phase_fraction };
  retour();
}
function retour() {
  tour = buildTour({ A, night, place, L, num, hm, dayMonth, altAt, azAt, sep, name, dirAt, magOf, inCon, phaseName, noonT: night.noon, rise: id => riseSet(id, 1), set: id => riseSet(id, -1) });
}

// ---------- Проекция (стереографическая) ----------
let W = 0, H = 0, dpr = 1, free = { x: 0, y: 0, w: 1, h: 1 }, cx = 0, cy = 0, k = 1, F, R, U;
function setCam() {
  const a = view.az * D, h = view.alt * D;
  F = [Math.sin(a) * Math.cos(h), Math.cos(a) * Math.cos(h), Math.sin(h)];
  R = [Math.cos(a), -Math.sin(a), 0]; U = cross(R, F);
  k = Math.max(free.w, free.h) / (4 * Math.tan(view.fov * D / 4));
}
function proj(h) {
  const z = dot(h, F), q = 2 * k / Math.max(1 + z, 1e-4);
  return [cx + dot(h, R) * q, cy - dot(h, U) * q, z];
}
const seen = (p, m = 40) => p[2] > -.6 && p[0] > -m && p[0] < W + m && p[1] > -m && p[1] < H + m;
const horV = (az, alt) => [Math.sin(az * D) * Math.cos(alt * D), Math.cos(az * D) * Math.cos(alt * D), Math.sin(alt * D)];

// ---------- Цвет неба ----------
const SKYS = [[-18, 6, 18, 27, 13, 36, 47], [-12, 8, 28, 43, 34, 62, 78], [-6, 24, 62, 88, 112, 128, 142], [0, 66, 118, 148, 186, 184, 178], [8, 88, 150, 186, 192, 212, 216]];
function skyBase(sun) {
  const s = clamp(sun, -18, 8); let i = 0; while (i < 3 && s > SKYS[i + 1][0]) i++;
  const a = SKYS[i], b = SKYS[i + 1], u = (s - a[0]) / (b[0] - a[0]);
  return a.slice(1).map((x, j) => mix(x, b[j + 1], u));
}
const low = document.createElement('canvas'), lg = low.getContext('2d');
let lowImg = null;
function paintSky(M, sunH, moonH, sunAlt) {
  const st = anim || drag ? 8 : 5, w = Math.ceil(W / st), h = Math.ceil(H / st);
  if (low.width !== w || low.height !== h || !lowImg) { low.width = w; low.height = h; lowImg = lg.createImageData(w, h); }
  const px = lowImg.data, b = skyBase(sunAlt), sunFlat = unit([sunH[0], sunH[1], 0]);
  const glow = clamp((sunAlt + 17) / 11, 0, 1) * clamp((9 - sunAlt) / 10, 0, 1), moonUp = moonH[2] > 0 ? night.moonLit * clamp(moonH[2] * 5, 0, 1) : 0;
  const mw = show.milky ? clamp((-10 - sunAlt) / 6, 0, 1) * (1 - .55 * moonUp) * clamp((dark - 3) / 3, 0, 1) : 0, city = (6.2 - dark) * 9;
  for (let j = 0, i = 0; j < h; j++) for (let n = 0; n < w; n++, i += 4) {
    const x = ((n + .5) * st - cx) / k, y = (cy - (j + .5) * st) / k, r2 = x * x + y * y, q = 4 / (4 + r2), c = (4 - r2) / (4 + r2);
    const e = c * F[0] + q * (x * R[0] + y * U[0]), no = c * F[1] + q * (x * R[1] + y * U[1]), z = c * F[2] + q * y * U[2];
    const u = Math.max(0, z), f = (1 - u) ** 4;
    let r = mix(b[0], b[3], f), gg = mix(b[1], b[4], f), bl = mix(b[2], b[5], f);
    if (glow) {
      const near = Math.max(0, (e * sunFlat[0] + no * sunFlat[1]) * .5 + .5) ** 5 * glow, lo = Math.exp(-u * 7) * near, hi = Math.exp(-u * 3) * near;
      r += lo * 150 + hi * 26; gg += lo * 42 + hi * 26; bl += lo * 8 + hi * 22;
    }
    if (moonUp) { const a = 1 - (e * moonH[0] + no * moonH[1] + z * moonH[2]), m = moonUp * (.1 + .9 / (1 + a * 60)); r += 34 * m; gg += 46 * m; bl += 52 * m; }
    if (city > 1) { r += city * (f + .25); gg += city * .9 * (f + .25); bl += city * .85 * (f + .25); }
    if (mw && z > 0) {
      const X = M[0][0] * e + M[1][0] * no + M[2][0] * z, Y = M[0][1] * e + M[1][1] * no + M[2][1] * z, Z = M[0][2] * e + M[1][2] * no + M[2][2] * z;
      const fx = (Math.atan2(Y, X) / D + 719.5) % 360, fy = clamp(89.5 - Math.asin(clamp(Z, -1, 1)) / D, 0, 178.99), x0 = fx | 0, y0 = fy | 0, x1 = (x0 + 1) % 360, tx = fx - x0, ty = fy - y0;
      const v = mix(mix(milky[y0 * 360 + x0], milky[y0 * 360 + x1], tx), mix(milky[y0 * 360 + 360 + x0], milky[y0 * 360 + 360 + x1], tx), ty) * mw * (.3 + .7 * Math.min(1, u * 3));
      r += v * 2.5; gg += v * 2.9; bl += v * 3;
    }
    px[i] = r; px[i + 1] = gg; px[i + 2] = bl; px[i + 3] = 255;
  }
  lg.putImageData(lowImg, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(low, 0, 0, w * st, h * st);
}

// ---------- Лес на горизонте ----------
const hash = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
const ridge = [0, 1].map(far => Array.from({ length: 1440 }, (_, i) => {
  const a = i / 4 * D, s = far * 40;
  const base = far ? 1.7 + .7 * Math.sin(a * 3 + 1) + .4 * Math.sin(a * 7 + 2) + .15 * Math.sin(a * 17) : .55 + .4 * Math.sin(a * 2 + 4) + .3 * Math.sin(a * 5);
  const wood = clamp(.55 + .7 * Math.sin(a * 6 + s) + .4 * Math.sin(a * 13 + 1), .12, 1);
  return horV(i / 4, Math.max(.1, base + (i % 2 ? (far ? .28 : .95) * wood * (.45 + hash(i + s) * .9) : 0)));
}));
function paintGround(sunAlt) {
  const b = skyBase(sunAlt), day = clamp((sunAlt + 14) / 16, 0, 1);
  for (const far of [1, 0]) {
    g.beginPath(); g.rect(-9, -9, W + 18, H + 18);
    ridge[far].forEach((v, i) => { const p = proj(v); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); });
    g.closePath();
    const m = far ? .16 + .3 * day : .05 + .1 * day;
    g.fillStyle = `rgb(${[3, 4, 5].map((j, n) => Math.round(mix([3, 12, 16][n], b[j], m)))})`;
    g.fill('evenodd');
  }
}

// ---------- Рисование ----------
const halos = {};
function halo(col) {
  if (halos[col]) return halos[col];
  const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, col + 'cc'); r.addColorStop(.14, col + '66'); r.addColorStop(.4, col + '1c'); r.addColorStop(1, col + '00');
  q.fillStyle = r; q.fillRect(0, 0, 128, 128); return halos[col] = c;
}
function glint(p, mag, col, a = 1) {
  const z = clamp((80 / view.fov) ** .4, .8, 1.7), r = .62 * 1.3 ** (5.4 - Math.max(mag, -4.8)) * z;
  g.globalAlpha = a;
  if (mag < 2.4) { const R = r * (mag < -2 ? 8 : 5.5); g.drawImage(halo(col), p[0] - R, p[1] - R, R * 2, R * 2); }
  if (mag < -3) { // лучи, какими глаз видит Венеру
    g.fillStyle = col; for (let i = 0; i < 4; i++) { g.save(); g.translate(p[0], p[1]); g.rotate(i * Math.PI / 4 + .2); g.globalAlpha = a * .5; g.beginPath(); const l = r * (i % 2 ? 3 : 5); g.moveTo(-l, 0); g.lineTo(0, r * .22); g.lineTo(l, 0); g.lineTo(0, -r * .22); g.fill(); g.restore(); }
    g.globalAlpha = a;
  }
  g.fillStyle = mag < 1 ? '#fffdf6' : col; g.beginPath(); g.arc(p[0], p[1], Math.max(r * (mag < -2 ? .8 : 1), .45), 0, 7); g.fill(); g.globalAlpha = 1;
  return r;
}
function moonDisc(M, h, v, ms) {
  const p = proj(h); if (!seen(p, 80)) return;
  const r = Math.max(13, .26 * D * k), step = (to) => { const q = unit(to.map((x, i) => x - v[i] * dot(to, v))); return proj(toHor(M, unit(v.map((x, i) => x + q[i] * .01)))); };
  const s = step(bodyVec('Sun', ms)), n = step([0, 0, 1]), f = A.Illumination('Moon', new Date(ms)).phase_fraction;
  const R = r * 6; g.globalAlpha = .75 * f; g.drawImage(halo('#e6f0ee'), p[0] - R, p[1] - R, 2 * R, 2 * R); g.globalAlpha = 1;
  g.save(); g.translate(p[0], p[1]);
  g.fillStyle = '#33474f'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.rotate(Math.atan2(s[1] - p[1], s[0] - p[0]));
  g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, r * Math.abs(1 - 2 * f), r, 0, Math.PI / 2, -Math.PI / 2, f < .5);
  g.fillStyle = '#f6f4e6'; g.fill(); g.clip();
  g.rotate(-Math.atan2(s[1] - p[1], s[0] - p[0]) + Math.atan2(n[1] - p[1], n[0] - p[0]) + Math.PI / 2);
  g.fillStyle = '#c9cabd'; // моря: Дождей, Ясности, Спокойствия, Кризисов, Изобилия, Океан Бурь, Облаков
  for (const [x, y, a, b] of [[-.3, -.42, .3, .25], [.2, -.38, .19, .17], [.36, -.08, .24, .18], [.7, -.27, .1, .14], [.56, .16, .14, .2], [-.62, -.05, .2, .42], [-.2, .38, .24, .2]]) { g.beginPath(); g.ellipse(x * r, y * r, a * r, b * r, 0, 0, 7); g.fill(); }
  g.restore();
  hits.push({ id: 'b:Moon', x: p[0], y: p[1], r, mag: -12 });
  return [p, r];
}

let boxes = [], keep = []; // keep: место под кнопками
function label(txt, x, y, o = {}) {
  g.font = (o.con ? 'italic 400 ' + (o.big ? 21 : 17) + 'px "Old Standard TT",Georgia,serif' : (o.big ? '600 16' : '400 14') + 'px "Golos Text",system-ui,sans-serif');
  const w = g.measureText(txt).width, h = o.big ? 20 : 16; let X = o.mid ? x - w / 2 : x + (o.gap || 8);
  if (!o.mid && X + w > W - 6) X = x - (o.gap || 8) - w;
  const b = [X - 3, y - h / 2 - 1, X + w + 3, y + h / 2 + 1];
  if (!o.force && boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return;
  boxes.push(b);
  g.textBaseline = 'middle'; g.fillStyle = o.col || '#dfe8e4'; g.globalAlpha = o.a || 1;
  g.shadowColor = '#04121a'; g.shadowBlur = 5; g.fillText(txt, X, y); g.shadowBlur = 0; g.globalAlpha = 1;
  if (o.id) hits.push({ id: o.id, x: X + w / 2, y, r: 0, box: b, mag: 9 });
}
function path(pts, close) { // ломаная по горизонтальным векторам
  let up = false; g.beginPath();
  for (const h of pts) { const p = proj(h); if (p[2] < -.5) { up = false; continue; } up ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); up = true; }
  g.stroke();
}
const arc = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => unit(a.map((x, j) => mix(x, b[j], i / n))));

let raf = 0, last = 0, meteors = [];
const draw = () => { raf ||= requestAnimationFrame(frame); };
function frame(ts) {
  raf = 0; const dt = Math.min(60, ts - last || 16); last = ts;
  if (!night || !W) return;
  if (anim) stepAnim(ts);
  if (playing) { t += dt * 1500; if (t >= night.end) { t = night.end; setPlay(false); } }
  paint(ts); clock();
  if (anim || playing || meteors.length) draw();
}
function paint(ts) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); setCam(); hits = []; boxes = [...keep];
  const M = matrix(t), sunH = toHor(M, bodyVec('Sun', t)), moonV = bodyVec('Moon', t), moonH = toHor(M, moonV), sunAlt = Math.asin(sunH[2]) / D;
  const stop = mode === 'stop' ? tour.stops[stopI] : null, focus = stop ? stop.id : sel, hot = stop?.con || (sel?.[0] === 'c' ? [sel.slice(2)] : []);
  paintSky(M, sunH, moonH, sunAlt);
  const lim = dark - clamp((sunAlt + 15) / 15, 0, 1.4) * 7.5 - (moonH[2] > 0 ? .7 * night.moonLit : 0), dim = clamp((-3 - sunAlt) / 8, .25, 1);
  g.lineWidth = 1; g.lineCap = 'round';

  if (show.grid) {
    g.strokeStyle = 'rgba(190,215,215,.2)';
    for (let a = 15; a < 90; a += 15) path(Array.from({ length: 121 }, (_, i) => horV(i * 3, a)));
    for (let z = 0; z < 360; z += 30) path(Array.from({ length: 30 }, (_, i) => horV(z, i * 3)));
    for (let a = 15; a < 90; a += 15) { const p = proj(horV(view.az, a)); label(a + '°', p[0], p[1], { col: '#9db6b8', gap: 4 }); }
  }
  if (show.ecl) {
    const e = 23.4393 * D; g.strokeStyle = 'rgba(255,176,154,.5)'; g.setLineDash([2, 6]);
    path(Array.from({ length: 121 }, (_, i) => { const l = i * 3 * D; return toHor(M, [Math.cos(l), Math.sin(l) * Math.cos(e), Math.sin(l) * Math.sin(e)]); })); g.setLineDash([]);
  }
  for (const c of cons) {
    const on = hot.includes(c.id); if (!show.lines && !on) continue;
    g.strokeStyle = on ? 'rgba(222,236,232,.75)' : `rgba(165,200,205,${.26 * dim})`; g.lineWidth = on ? 1.6 : 1;
    for (const s of c.seg) path(s.map(v => toHor(M, v)));
  }
  if (stop?.guide) {
    g.strokeStyle = '#ffb09a'; g.lineWidth = 1.8; g.setLineDash([7, 7]);
    for (const l of stop.guide) { const v = l.map(x => vecOf(typeof x === 'number' ? 's:' + x : x, t)); for (let i = 1; i < v.length; i++) path(arc(v[i - 1], v[i]).map(x => toHor(M, x))); }
    g.setLineDash([]);
  }
  // Туманности и скопления
  for (const [id, d] of Object.entries(deep)) {
    if (d.mag > lim + .6 && focus !== 'd:' + id) continue;
    const h = toHor(M, d.v); if (h[2] < 0) continue; const p = proj(h); if (!seen(p)) continue;
    const r = Math.max(7, d.size * D * k); g.globalAlpha = .4; g.drawImage(halo('#cfe4ea'), p[0] - r * 1.4, p[1] - r * 1.4, r * 2.8, r * 2.8); g.globalAlpha = 1;
    hits.push({ id: 'd:' + id, x: p[0], y: p[1], r, mag: d.mag });
  }
  // Звёзды
  const named = [];
  for (const s of stars) {
    if (s.mag > lim) break;
    const h = toHor(M, s.v); if (h[2] < 0) continue; const p = proj(h); if (!seen(p)) continue;
    const r = glint(p, s.mag, s.col, clamp((lim - s.mag) / 1.6, .15, 1) * (h[2] < .1 ? .55 + h[2] * 4.5 : 1));
    hits.push({ id: 's:' + s.hip, x: p[0], y: p[1], r, mag: s.mag });
    if (C.stars[s.hip]) named.push([s, p, r]);
  }
  // Планеты и Луна
  const lab = [];
  for (const b of BODIES) {
    const id = 'b:' + b, v = b === 'Moon' ? moonV : bodyVec(b, t), h = b === 'Moon' ? moonH : toHor(M, v); if (h[2] < -.01) continue;
    if (b === 'Moon') { const q = moonDisc(M, h, v, t); if (q) lab.push([id, q[0], q[1] + 7]); continue; }
    if (night.mag[b] > lim + .4 && focus !== id) continue;
    const p = proj(h); if (!seen(p, 60)) continue;
    const r = glint(p, night.mag[b], C.tint[b], clamp((lim + 2 - night.mag[b]) / 2, .4, 1));
    hits.push({ id, x: p[0], y: p[1], r, mag: night.mag[b] - 1 }); lab.push([id, p, r + 7]);
  }
  if (sunH[2] > -.02) { const p = proj(sunH); if (seen(p, 200)) { g.drawImage(halo('#ffe2c4'), p[0] - 110, p[1] - 110, 220, 220); g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(p[0], p[1], 11, 0, 7); g.fill(); } }

  if (stop?.shower) paintMeteors(ts, toHor(M, vecOf(stop.id, t))); else meteors = [];
  // Цель
  if (focus && focus[0] !== 'c') {
    const h = toHor(M, vecOf(focus, t)), p = proj(h);
    if (h[2] > -.01 && seen(p)) {
      const r = focus === 'b:Moon' ? Math.max(13, .26 * D * k) + 9 : focus[0] === 'd' ? Math.max(18, deep[focus.slice(2)].size * D * k) : focus === 'b:Venus' ? 30 : 20;
      g.strokeStyle = '#ffb09a'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(p[0], p[1], r, i * Math.PI / 2 + .3, i * Math.PI / 2 + 1.27); g.stroke(); }
      const txt = focus[0] === 'r' ? L('радиант', 'radiant') : name(focus);
      if (p[1] < H) label(txt, p[0], p[1], { big: 1, force: 1, gap: r + 8, col: '#fff', id: focus });
    }
  }
  paintGround(sunAlt);
  // Подписи
  const above = p => { const e = altOfPix(p[0], p[1]); return e > 1; };
  for (const [id, p, gap] of lab) if (id !== focus && above(p)) label(name(id), p[0], p[1], { gap, col: '#fff3dd' });
  for (let i = 0; i < 8; i++) { const p = proj(horV(i * 45, -2.6)); if (seen(p, 0)) label(P(C.marks)[i], p[0], p[1], { mid: 1, big: i % 2 === 0, force: 1, col: i % 2 ? '#a9bdc0' : '#eff2ea' }); }
  if (show.names) {
    const m = view.fov > 90 ? 1.3 : view.fov > 55 ? 1.9 : 3.2;
    for (const [s, p, r] of named) if (s.mag < m && 's:' + s.hip !== focus && above(p)) label(name('s:' + s.hip), p[0], p[1], { gap: r + 6, a: .85 });
    if (lim > 1) for (const c of cons) {
      const on = hot.includes(c.id); if (!on && (c.rank > (view.fov > 80 ? 1 : view.fov > 50 ? 2 : 3))) continue;
      const h = toHor(M, c.v); if (h[2] < .06) continue; const p = proj(h);
      if (seen(p, 0)) label(name('c:' + c.id), p[0], p[1], { con: 1, mid: 1, big: on, col: on ? '#eff2ea' : '#a5c3c6', a: on ? 1 : .8, id: 'c:' + c.id });
    }
    if (view.fov < 70) for (const id in deep) { const q = hits.find(x => x.id === 'd:' + id); if (q && q.id !== focus) label(name('d:' + id), q.x, q.y, { gap: 12, a: .8, col: '#bfe0e4' }); }
  }
}
function paintMeteors(ts, R0) {
  const one = (m, u) => {
    const a = Math.abs(R0[2]) > .95 ? [1, 0, 0] : [0, 0, 1], e = unit(cross(a, R0)), n = cross(R0, e), dir = e.map((x, i) => x * Math.cos(m.a) + n[i] * Math.sin(m.a));
    const at = x => proj(R0.map((q, i) => q * Math.cos(x * D) + dir[i] * Math.sin(x * D))), h = at(m.r + 13 * u), z = at(m.r + Math.max(0, 13 * u - 7));
    if (!seen(h, 200)) return; const q = g.createLinearGradient(z[0], z[1], h[0], h[1]); q.addColorStop(0, '#eff2ea00'); q.addColorStop(1, '#fffdf4');
    g.strokeStyle = q; g.globalAlpha = Math.sin(Math.PI * clamp(u, .02, .98)); g.lineWidth = 2; g.beginPath(); g.moveTo(z[0], z[1]); g.lineTo(h[0], h[1]); g.stroke(); g.globalAlpha = 1;
  };
  if (calm) { for (let i = 0; i < 7; i++) one({ a: i * .9, r: 12 + i * 3 % 9 }, .5); return; }
  meteors = meteors.filter(m => ts - m.t < 700);
  if (!meteors.length || ts - meteors[meteors.length - 1].t > 380) meteors.push({ a: Math.random() * 7, r: 8 + Math.random() * 25, t: ts + 0 });
  for (const m of meteors) one(m, clamp((ts - m.t) / 700, 0, 1));
}
function altOfPix(X, Y) {
  const x = (X - cx) / k, y = (cy - Y) / k, r2 = x * x + y * y;
  return Math.asin(clamp((4 - r2) / (4 + r2) * F[2] + 4 / (4 + r2) * y * U[2], -1, 1)) / D;
}

// ---------- Камера и время ----------
const ease = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
function fly(to, t1 = t) {
  setPlay(false);
  to = { ...view, ...to }; to.alt = clamp(to.alt, 10, 88); t1 = clamp(t1, night.start, night.end);
  if (calm) { view = to; t = t1; anim = null; return draw(); }
  const d = ((to.az - view.az) % 360 + 540) % 360 - 180;
  anim = { from: { ...view }, to, d, t0: t, t1, s: 0, len: clamp(900 + Math.abs(d) * 6 + Math.abs(t1 - t) / 36e5 * 160, 900, 2800) }; draw();
}
function stepAnim(ts) {
  const a = anim; a.s ||= ts; const x = clamp((ts - a.s) / a.len, 0, 1), e = ease(x);
  view = { az: (a.from.az + a.d * e + 360) % 360, alt: mix(a.from.alt, a.to.alt, e), fov: mix(a.from.fov, a.to.fov, e) }; t = mix(a.t0, a.t1, e);
  if (x >= 1) anim = null;
}
const tall = () => free.h > free.w;
function aim(id, ms, fov, frameIds) {
  let v = toHor(matrix(ms), vecOf(id, ms));
  if (frameIds) v = unit(frameIds.map(x => toHor(matrix(ms), vecOf(x, ms))).reduce((a, b) => a.map((q, i) => q + b[i])));
  const p = altaz(v); // низкие цели показываем вместе с горизонтом
  fly({ az: p.az, alt: frameIds ? Math.max(p.alt, 14) : p.alt < 45 ? Math.max(p.alt * .8 + 5, 16) : p.alt, fov }, ms);
}
function bestTime(id) { // сейчас над горизонтом — оставляем время, иначе самый высокий тёмный момент
  if (now(id, t).alt > 5) return t;
  const s = night.samples.map(x => ({ x, a: altAt(id, x) - Math.max(0, x.sun + 8) * 6 })).sort((a, b) => b.a - a.a)[0];
  return altAt(id, s.x) > 3 ? s.x.t : null;
}

// ---------- Панель ----------
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const q in o) q in e && q !== 'list' ? e[q] = o[q] : e.setAttribute(q, o[q]); e.append(...kids.filter(x => x != null && x !== '')); return e; };
const btn = (txt, onclick, cls = '') => el('button', { onclick, className: cls }, txt);
const put = (...k) => { panel.replaceChildren(...k.filter(Boolean)); panel.scrollTop = 0; };
const whereRow = (ms, id) => {
  const p = now(id, ms), f = Math.round(p.alt / 5) / 2;
  const fist = L(`${num(f)} ${f % 1 ? 'кулака' : f === 1 ? 'кулак' : f < 5 && f ? 'кулака' : 'кулаков'}`, `${f} ${f === 1 ? 'fist' : 'fists'}`);
  return [el('dl', { className: 'where' }, el('div', {}, el('dt', {}, L('Когда', 'When')), el('dd', {}, hm(ms))), el('div', {}, el('dt', {}, L('Куда', 'Where')), el('dd', {}, C.dirs[dirI(p.az)][lang === 'ru' ? 0 : 2])),
    el('div', {}, el('dt', {}, L('Высота', 'Height')), el('dd', { title: L('Кулак на вытянутой руке закрывает около 10°', 'A fist at arm’s length covers about 10°') }, `${Math.round(p.alt)}°`))),
    f >= .5 && f < 7 ? el('p', { className: 'note fist' }, L(`Это ${fist} на вытянутой руке над горизонтом.`, `That is ${fist} at arm’s length above the horizon.`)) : ''];
};
const back = () => btn(tour.stops.length ? L('К программе', 'Programme') : L('Назад', 'Back'), () => { stopVoice(); open('intro'); });

function open(m, arg) {
  mode = m; if (m !== 'stop') stopI = -1; if (m !== 'object') sel = null;
  ({ intro, stop: stopPanel, object: objectPanel, place: placePanel, layers: layersPanel, find: findPanel })[m](arg);
  $('find').setAttribute('aria-pressed', m === 'find'); $('layers').setAttribute('aria-pressed', m === 'layers'); $('place').setAttribute('aria-pressed', m === 'place');
  ticks(); draw();
}
function intro() {
  const d = tour.dawn, list = el('ol', { className: 'stops' });
  tour.stops.forEach((s, i) => list.append(el('li', {}, el('button', { onclick: () => goStop(i) }, el('time', {}, hm(s.t)), s.title, el('small', {}, C.dirs[dirI(now(s.id, s.t).az)][lang === 'ru' ? 0 : 2])))));
  let lead = '';
  if (d) {
    const p = now(d.id, d.t), r = riseSet(d.id, 1), up = r && r > night.start && r < d.t;
    lead = L(`Яркая звезда ${dirAt(p.az)} под утро — это ${d.planet ? 'планета ' : ''}${name(d.id)}. ${up ? `Восходит в ${hm(r)}, а к ` : 'В '}${hm(d.t)} ${up ? 'поднимается до' : 'стоит на высоте'} ${Math.round(p.alt)}°.`,
      `The bright star ${dirAt(p.az)} before dawn is ${d.planet ? 'the planet ' : ''}${name(d.id)}. ${up ? `It rises at ${hm(r)} and by ` : 'At '}${hm(d.t)} ${up ? 'reaches' : 'it stands at'} ${Math.round(p.alt)}°.`);
  }
  const n = tour.stops.length;
  put(el('h1', {}, off ? L('Небо этой ночью', 'The sky that night') : L('Небо сегодня ночью', 'Tonight’s sky')), el('p', { className: 'sub' }, `${nightLabel(true)}, ${placeName()}`),
    lead && el('p', { className: 'lead' }, lead),
    night.set && night.rise ? null : el('p', {}, L('В эти сутки Солнце не заходит или не восходит, поэтому шкала показывает 24 часа.', 'The Sun does not set or does not rise on this date, so the scale shows 24 hours.')),
    n ? el('div', { className: 'row' }, btn(L('Начать экскурсию', 'Start the tour'), () => goStop(0), 'main'), voiceBtn(() => { goStop(0); }), d ? btn(L('Показать на небе', 'Show it'), () => aim(d.id, d.t, 78)) : null)
      : el('p', {}, L('Этой ночью небо слишком светлое для экскурсии, но карту можно крутить.', 'The sky stays too bright for a tour this night, but you can still explore the map.')),
    list);
}
function goStop(i) {
  const s = tour.stops[i]; if (!s) return; mode = 'stop'; stopI = i; open('stop');
  aim(s.id, s.t, tall() ? s.fov * 1.1 : s.fov, s.frame); if (reading) speak();
}
function stopPanel() {
  const s = tour.stops[stopI], n = tour.stops.length, lastOne = stopI === n - 1;
  const near = s.also.filter(x => now(x, s.t).alt > 3);
  put(el('h2', {}, s.title), el('p', { className: 'sub' }, L(`Остановка ${stopI + 1} из ${n}`, `Stop ${stopI + 1} of ${n}`)), ...whereRow(s.t, s.id), el('p', {}, s.text),
    near.length ? el('div', { className: 'near row' }, L('Рядом:', 'Nearby:'), ...near.map(x => btn(name(x), () => pick(x)))) : null,
    el('div', { className: 'row nav' }, el('button', { className: 'icon', disabled: !stopI, ariaLabel: L('Предыдущая остановка', 'Previous stop'), onclick: () => goStop(stopI - 1) }, '←'),
      btn(lastOne ? L('Закончить', 'Finish') : L('Дальше', 'Next'), () => lastOne ? (stopVoice(), open('intro')) : goStop(stopI + 1), 'main'), voiceBtn(speak), back()));
}
function pick(id) {
  if (reading) stopVoice(); sel = id; mode = 'object'; open('object', id); const b = bestTime(id);
  if (b !== null) aim(id, b, id[0] === 'c' ? 60 : Math.min(view.fov, 60));
}
function objectPanel(id) {
  sel = id; const kk = id.slice(2), mag = magOf(id), T = night.noon + 432e5;
  const kind = { b: kk === 'Moon' ? L('спутник Земли', 'Earth’s satellite') : L('планета', 'planet'), s: L('звезда', 'star'), c: L('созвездие', 'constellation'), d: id[0] === 'd' ? C.deep[kk][lang === 'ru' ? 6 : 7] : '' }[id[0]];
  const row = (a, b) => b ? el('div', {}, el('dt', {}, a), el('dd', {}, b)) : null, f = el('dl', { className: 'facts' });
  const s = id[0] === 's' ? byHip.get(+kk) : null, r = riseSet(id, 1), z = riseSet(id, -1), up = transit(id), con = id[0] !== 'c' && conBy[conAt(id, t)];
  let dist = '';
  if (id[0] === 'b') { const i = A.Illumination(kk, new Date(T)); dist = kk === 'Moon' ? num(Math.round(i.geo_dist * 149597.8707) * 1000) + L(' км', ' km') : num(Math.round(i.geo_dist * 149.6)) + L(' млн км', ' million km'); }
  else if (s && C.stars[kk]?.[2]) dist = L('около ', 'about ') + num(C.stars[kk][2], C.stars[kk][2] % 1 ? 1 : 0) + L(' св. лет', ' light-years');
  f.append(...[el('div', {}, el('dt', {}, L('Положение', 'Position')), el('dd', { id: 'livepos' })),
    id[0] !== 'c' && row(L('Блеск', 'Magnitude'), num(mag, 1)), con && row(L('Созвездие', 'Constellation'), name('c:' + con.id)),
    s && C.stars[kk] && s.des && row(L('Обозначение', 'Designation'), s.des),
    kk === 'Moon' && row(L('Фаза', 'Phase'), `${phaseName(T)}, ${Math.round(night.moonLit * 100)} %`),
    row(L('Восход', 'Rises'), r && hm(r)), row(L('Выше всего', 'Highest'), up && hm(up)), row(L('Заход', 'Sets'), z && hm(z)), row(L('Расстояние', 'Distance'), dist)].filter(Boolean));
  const b = bestTime(id), alt = up && now(id, up).alt, i = tour.stops.findIndex(x => x.id === id);
  const never = !r && !z ? alt > 0 ? L('Здесь не заходит за горизонт.', 'Never sets here.') : L('Здесь не поднимается над горизонтом.', 'Never rises here.') : b === null ? L('Этой ночью не видно: поднимается только днём.', 'Not visible this night: it is up only by day.') : '';
  put(el('h2', {}, name(id)), el('p', { className: 'sub' }, kind[0].toUpperCase() + kind.slice(1)), f, never && el('p', { className: 'note' }, never),
    el('div', { className: 'row nav' }, b !== null ? btn(L('Навести', 'Centre'), () => aim(id, bestTime(id) ?? t, Math.min(view.fov, id[0] === 'c' ? 60 : 45)), 'main') : null, i >= 0 ? btn(L('Рассказать', 'Tell me more'), () => goStop(i)) : null, back()));
  live();
}
function live() {
  const e = $('livepos'); if (!e || !sel) return; const p = now(sel, t);
  e.textContent = p.alt < 0 ? L('под горизонтом', 'below the horizon') : `${dirAt(p.az)}, ${Math.round(p.alt)}°`;
}
const index = () => [...BODIES.map(b => 'b:' + b), ...Object.keys(C.stars).map(h => 's:' + h), ...cons.map(c => 'c:' + c.id), ...Object.keys(C.deep).map(d => 'd:' + d)];
function findPanel() {
  const list = el('ul', { className: 'hits' }), inp = el('input', { type: 'search', id: 'q', autocomplete: 'off', placeholder: L('Например, Венера или Орион', 'For example, Venus or Orion') });
  const all = index().map(id => { const c = id.slice(2), n = id[0] === 'c' ? [conBy[c].ru, conBy[c].en, c] : id[0] === 's' ? [...C.stars[c].slice(0, 2), byHip.get(+c).des] : id[0] === 'd' ? [...C.deep[c].slice(0, 2), c] : C.bodies[c]; return { id, key: n.join('|').toLowerCase().replaceAll('ё', 'е') }; });
  const fill = () => {
    const q = inp.value.trim().toLowerCase().replaceAll('ё', 'е'), M = matrix(t);
    const res = (q ? all.filter(x => x.key.includes(q)).sort((a, b) => b.key.split('|').some(w => w.startsWith(q)) - a.key.split('|').some(w => w.startsWith(q))) : all.filter(x => x.id[0] === 'b')).slice(0, 12);
    list.replaceChildren(...res.map(x => el('li', {}, el('button', { onclick: () => pick(x.id) }, name(x.id), el('small', {}, toHor(M, vecOf(x.id, t))[2] > 0 ? L('видно', 'up') : L('под горизонтом', 'below horizon'))))));
    if (!res.length) list.append(el('li', { className: 'note' }, L('Ничего не нашлось. Попробуйте имя планеты, яркой звезды или созвездия.', 'Nothing found. Try a planet, a bright star or a constellation.')));
  };
  inp.oninput = fill; inp.onkeydown = e => { if (e.key === 'Enter') list.querySelector('button')?.click(); };
  put(el('h2', {}, L('Найти на небе', 'Find in the sky')), el('label', {}, L('Планета, звезда или созвездие', 'Planet, star or constellation'), inp), list, el('div', { className: 'row nav' }, back())); fill(); inp.focus({ preventScroll: true });
}
function placePanel() {
  const s = el('select', { id: 'city' }, ...(place.i == null ? [new Option(placeName(), '')] : []), ...C.cities.map((c, i) => [P(c), i]).sort((a, b) => a[0].localeCompare(b[0], loc())).map(([n, i]) => new Option(n, i, false, i === place.i)));
  s.onchange = () => { if (s.value !== '') setPlace(cityPlace(+s.value)); };
  const la = el('input', { type: 'text', id: 'lat', inputMode: 'text', value: String(place.lat) }), lo = el('input', { type: 'text', id: 'lon', inputMode: 'text', value: String(place.lon) }), err = el('p', { className: 'note', role: 'alert' });
  const go = () => {
    const a = parseFloat(la.value.replace(',', '.')), b = parseFloat(lo.value.replace(',', '.'));
    if (!(Math.abs(a) <= 89.5 && Math.abs(b) <= 180)) return err.textContent = L('Широта — от −89,5 до 89,5, долгота — от −180 до 180.', 'Latitude runs from −89.5 to 89.5, longitude from −180 to 180.');
    setPlace({ lat: a, lon: b, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' });
  };
  put(el('h2', {}, L('Откуда смотрим', 'Where you are')), el('label', {}, L('Город', 'City'), s),
    el('div', { className: 'pair' }, el('label', {}, L('Широта', 'Latitude'), la), el('label', {}, L('Долгота', 'Longitude'), lo)), err,
    el('p', { className: 'note' }, L('Для координат время показано по часам вашего устройства. Юг и запад — со знаком минус.', 'With coordinates, times follow your device’s clock. South and west are negative.')),
    el('div', { className: 'row nav' }, btn(L('Применить координаты', 'Use coordinates'), go, 'main'), back()));
}
function layersPanel() {
  const opt = (key, txt) => el('label', { className: 'on' }, el('input', { type: 'checkbox', id: 'l-' + key, checked: show[key], onchange: e => { show[key] = e.target.checked; save(); draw(); } }), txt);
  const lvl = [[6.2, L('Тёмное небо за городом', 'Dark countryside')], [4.8, L('Пригород', 'Suburb')], [3.4, L('Большой город', 'Big city')]];
  put(el('h2', {}, L('Вид неба', 'Sky view')), opt('lines', L('Линии созвездий', 'Constellation lines')), opt('names', L('Названия', 'Names')), opt('milky', L('Млечный Путь', 'Milky Way')), opt('grid', L('Сетка высот и азимутов', 'Altitude and azimuth grid')), opt('ecl', L('Эклиптика, путь Солнца и планет', 'Ecliptic, path of the Sun and planets')),
    el('fieldset', {}, el('legend', {}, L('Засветка неба', 'Light pollution')), ...lvl.map(([v, n], i) => el('label', { className: 'on' }, el('input', { type: 'radio', name: 'dark', id: 'd-' + i, checked: dark === v, onchange: () => { dark = v; save(); draw(); } }), n))),
    el('div', { className: 'row nav' }, back()),
    el('p', { className: 'note' }, el('br'), L('Положения Солнца, Луны и планет: Astronomy Engine. Звёзды до 6-й величины и линии созвездий: d3-celestial. Лес на горизонте нарисован, вашего рельефа карта не знает.', 'Sun, Moon and planets: Astronomy Engine. Stars to magnitude 6 and constellation lines: d3-celestial. The forest horizon is drawn; the map does not know your terrain.')));
}

// ---------- Озвучка (есть только там, где её даёт claude.ai) ----------
const voiceBtn = fn => tts ? btn(reading ? L('Остановить', 'Stop') : L('Слушать', 'Listen'), () => { if (reading) { stopVoice(); if (mode === 'stop') stopPanel(); } else { reading = true; if (mode === 'stop') stopPanel(); fn(); } }) : null;
function stopVoice() { reading = false; try { tts?.stop(); } catch {} }
let turn = 0;
async function speak() {
  const s = tour.stops[stopI], me = ++turn; if (!s || !tts) return;
  const p = now(s.id, s.t);
  try {
    await tts.speak(L(`${s.title}. ${hm(s.t)}, смотрите ${dirAt(p.az).replace(/^на (.*)е$/, (_, x) => 'на ' + C.dirs[dirI(p.az)][0])}, высота ${Math.round(p.alt)} градусов. ${s.text}`, `${s.title}. At ${hm(s.t)}, look ${C.dirs[dirI(p.az)][2]}, ${Math.round(p.alt)} degrees up. ${s.text}`), { language: lang });
    if (reading && me === turn && mode === 'stop') { if (stopI < tour.stops.length - 1) goStop(stopI + 1); else { reading = false; stopPanel(); } }
  } catch (e) { if (me === turn && reading) { reading = false; if (e?.code === 'not_granted') tts = null; if (mode === 'stop') stopPanel(); } }
}

// ---------- Шкала ночи ----------
const slide = $('slide');
function clock() {
  $('clock').textContent = hm(t); slide.value = Math.round((t - night.start) / (night.end - night.start) * 1000); slide.setAttribute('aria-valuetext', hm(t));
  const s = now('b:Sun', t).alt;
  $('twi').textContent = s > -.8 ? L('Солнце над горизонтом', 'Sun is up') : s > -6 ? L('светлые сумерки', 'civil twilight') : s > -12 ? L('сумерки', 'nautical twilight') : s > -18 ? L('глубокие сумерки', 'astronomical twilight') : L('полная темнота', 'full darkness');
  live();
}
function ticks() {
  if (!night) return; const span = night.end - night.start, box = $('ticks'), out = [], w = $('track').clientWidth;
  const every = w < 420 ? 3 : w < 800 ? 2 : 1, offs = Math.round(place.lon / 15) * 36e5;
  for (let ms = Math.ceil(night.start / 36e5) * 36e5; ms < night.end; ms += 36e5) {
    const h = +hm(ms).slice(0, 2), x = (ms - night.start) / span * 100; if (h % every || x < 2 || x > 98) continue;
    const e = el('span', {}, hm(ms)); e.style.left = x + '%'; out.push(e);
  }
  tour.stops.forEach((s, i) => { const e = el('i', { className: i === stopI ? 'on' : '', title: s.title }); e.style.left = (s.t - night.start) / span * 100 + '%'; out.push(e); });
  box.replaceChildren(...out);
  const c = $('grad'), q = c.getContext('2d'); c.width = night.samples.length; c.height = 1;
  night.samples.forEach((s, i) => { const b = skyBase(s.sun), w = clamp((s.sun + 13) / 10, 0, 1) * .55; q.fillStyle = `rgb(${[0, 1, 2].map(j => Math.round(mix(mix(b[j], b[j + 3], .7), [255, 176, 154][j], w)))})`; q.fillRect(i, 0, 1, 1); });
}
const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>', stop: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>' };
function setPlay(on) { playing = on; const b = $('play'); b.innerHTML = on ? ICON.stop : ICON.play; b.ariaLabel = b.title = on ? L('Остановить время', 'Pause time') : L('Прокрутить ночь', 'Run the night'); if (on) { anim = null; if (t >= night.end - 6e4) t = night.start; draw(); } }
slide.oninput = () => { anim = null; setPlay(false); t = night.start + slide.value / 1000 * (night.end - night.start); draw(); };
$('play').onclick = () => setPlay(!playing);
$('now').onclick = () => { anim = null; setPlay(false); t = Date.now(); draw(); };
const shift = d => { off += d; stopVoice(); makeNight(); fresh(); };
$('prevN').onclick = () => shift(-1); $('nextN').onclick = () => shift(1);
$('night').ondblclick = () => shift(-off);

// ---------- Верхние кнопки ----------
const toggle = m => () => { stopVoice(); open(mode === m ? 'intro' : m); };
$('place').onclick = toggle('place'); $('find').onclick = toggle('find'); $('layers').onclick = toggle('layers');
$('lang').onclick = () => { lang = lang === 'ru' ? 'en' : 'ru'; stopVoice(); save(); const m = mode, i = stopI, s = sel; words(); retour(); stopI = i; if (m === 'object') sel = s; mode = m; open(m, s); };
function placeName() { return place.i == null ? `${num(+Math.abs(place.lat).toFixed(2), 2)}° ${place.lat < 0 ? L('ю. ш.', 'S') : L('с. ш.', 'N')}, ${num(+Math.abs(place.lon).toFixed(2), 2)}° ${place.lon < 0 ? L('з. д.', 'W') : L('в. д.', 'E')}` : P(C.cities[place.i]); }
function words() {
  document.documentElement.lang = lang; $('lang').textContent = lang === 'ru' ? 'EN' : 'RU'; $('place').textContent = placeName();
  const a = (id, ru, en) => { $(id).ariaLabel = $(id).title = L(ru, en); };
  a('find', 'Найти на небе', 'Find in the sky'); a('layers', 'Вид неба', 'Sky view'); a('lang', 'Switch to English', 'Переключить на русский'); a('place', 'Сменить место', 'Change place'); a('prevN', 'Предыдущая ночь', 'Previous night'); a('nextN', 'Следующая ночь', 'Next night'); a('slide', 'Время ночи', 'Time of night');
  cv.ariaLabel = L('Карта неба. Стрелки поворачивают, плюс и минус меняют масштаб.', 'Sky map. Arrow keys turn, plus and minus zoom.');
  $('now').textContent = L('Сейчас', 'Now'); $('night').textContent = nightLabel(); $('now').hidden = !(Date.now() > night.start && Date.now() < night.end); setPlay(playing);
}
const cityPlace = i => { const c = C.cities[i]; return { i, lat: c[2], lon: c[3], tz: c[4] }; };
function setPlace(p) { place = p; off = 0; save(); makeNight(); fresh(); }
function fresh() { // новая ночь или место: показываем утреннюю звезду
  anim = null; playing = false; const d = tour.dawn; t = d ? d.t : night.start + (night.end - night.start) / 2; words(); open('intro');
  if (d) { aim(d.id, d.t, 78); if (anim) { view = anim.to; t = anim.t1; anim = null; } } draw();
}

// ---------- Жесты ----------
const pts = new Map(); let drag = false, moved = 0, pinch = 0;
const zoom = f => { anim = null; view.fov = clamp(view.fov * f, 12, 130); draw(); };
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; drag = true; anim = null; cv.classList.add('drag'); };
cv.onpointermove = e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (pts.size === 1) { if (moved < 6) return; view.az = (view.az - dx / k / D / Math.max(.2, Math.cos(view.alt * D)) + 360) % 360; view.alt = clamp(view.alt + dy / k / D, 10, 88); draw(); }
  else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; }
};
const up = e => {
  if (!pts.delete(e.pointerId)) return; pinch = 0; if (pts.size) return; drag = false; cv.classList.remove('drag');
  if (e.type === 'pointerup' && moved < 6) tap(e.clientX, e.clientY); draw();
};
cv.onpointerup = up; cv.onpointercancel = up;
cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -80, 80) * .0022)); };
function tap(x, y) {
  let best = null, bs = 1e9;
  for (const h of hits) {
    const inBox = h.box && x > h.box[0] && x < h.box[2] && y > h.box[1] && y < h.box[3], d = Math.hypot(h.x - x, h.y - y) - h.r;
    if (!inBox && (h.box || d > 24)) continue; const s = (inBox ? 14 : Math.max(0, d)) + h.mag * 2.5; if (s < bs) { bs = s; best = h; }
  }
  if (best && best.id[0] !== 'r') { stopVoice(); open('object', best.id); }
}
cv.onkeydown = e => {
  const s = view.fov / 12, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
  if (m) { anim = null; view.az = (view.az + m[0] + 360) % 360; view.alt = clamp(view.alt + m[1], 10, 88); draw(); } else if (e.key === '+' || e.key === '=') zoom(.85); else if (e.key === '-') zoom(1.18); else if (e.key === ' ') setPlay(!playing); else if (e.key === 'Escape') open('intro'); else return;
  e.preventDefault();
};

// ---------- Запуск ----------
function layout() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
  const p = panel.getBoundingClientRect(), side = p.width < W * .9;
  free = side ? { x: p.right, y: 0, w: W - p.right, h: p.bottom } : { x: 0, y: 60, w: W, h: p.top - 60 };
  keep = [...$('bar').children].map(b => b.getBoundingClientRect()).filter(b => b.width).map(b => [b.left - 4, b.top, b.right + 4, b.bottom]);
  cx = free.x + free.w / 2; cy = free.y + free.h / 2; if (night) ticks(); draw();
}
function start(s) {
  let o = {}; try { o = JSON.parse(localStorage[KEY] || '{}'); } catch {}
  s ||= {}; lang = s.lang || o.lang || 'ru'; Object.assign(show, o.show); dark = o.dark || dark;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone, i = C.cities.findIndex(c => c[4] === tz), p = s.place || o.place;
  place = p && isFinite(p.lat) && isFinite(p.lon) && p.tz ? (C.cities[p.i] ? cityPlace(p.i) : { lat: p.lat, lon: p.lon, tz: p.tz }) : cityPlace(Math.max(0, i));
  off = s.off || 0; makeNight(); layout(); fresh();
  if (s.view) { view = s.view; t = clamp(s.t, night.start, night.end); if (s.mode === 'stop' && tour.stops[s.stopI]) { stopI = s.stopI; open('stop'); } else if (s.mode === 'object' && s.sel) open('object', s.sel); }
  new ResizeObserver(layout).observe(document.body); document.fonts?.ready.then(draw); document.fonts?.load('italic 17px "Old Standard TT"', 'Лев').then(draw, () => {});
  window.claude?.use?.('tts').then(x => { if (x) { tts = x; if (mode === 'intro') intro(); else if (mode === 'stop') stopPanel(); } }, () => {});
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ lang, place, off, t, view, mode, stopI, sel }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
