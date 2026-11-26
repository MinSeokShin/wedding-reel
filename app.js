/* 웨딩 릴 스튜디오 — 식전·축가 영상 편집기
 * 모든 처리는 브라우저 안에서만 이루어져요. 서버로 업로드되는 파일은 없어요.
 */
'use strict';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const uid = () => Math.random().toString(36).slice(2, 10);
const mod = (a, m) => ((a % m) + m) % m;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = t => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; };
const fmtL = t => { if (t == null) return '--:--.--'; const m = Math.floor(t / 60), s = (t % 60); return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`; };
const parseT = str => {
  str = String(str).trim(); if (!str || str.startsWith('-')) return null;
  const p = str.split(':'); let v = 0;
  for (const x of p) v = v * 60 + parseFloat(x);
  return isFinite(v) ? Math.round(v * 100) / 100 : null;
};
const hexRgb = h => { h = (h || '#ffffff').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
const getPath = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };
const deepMerge = (base, over) => {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over || {})) out[k] = (k in base) ? deepMerge(base[k], over[k]) : over[k];
  return out;
};
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- constants ---------- */
const FONTS = [['Gowun Batang', '고운바탕'], ['Nanum Myeongjo', '나눔명조'], ['Noto Serif KR', '본명조'], ['Hahmlet', '함렛'], ['Song Myung', '송명'], ['Gowun Dodum', '고운돋움'], ['Noto Sans KR', '본고딕'], ['Nanum Pen Script', '나눔손글씨 펜']];
const SCRIPTS = [['Great Vibes', 'Great Vibes'], ['Parisienne', 'Parisienne'], ['Dancing Script', 'Dancing Script'], ['Cormorant Garamond', 'Cormorant 이탤릭']];
const ASPECTS = [['16:9', 16, 9, '표준'], ['16:10', 16, 10, ''], ['4:3', 4, 3, ''], ['21:9', 21, 9, '와이드'], ['32:9', 32, 9, '초와이드'], ['custom', 0, 0, '직접 입력']];
const FX = [['fade', '페이드'], ['up', '아래에서 위로'], ['type', '타자기'], ['zoom', '확대'], ['blur', '흐림→선명'], ['none', '효과 없음']];
const FILTERS = [['none', '원본'], ['warm', '따뜻하게'], ['cool', '차갑게'], ['mono', '흑백'], ['vintage', '빈티지'], ['soft', '뽀얗게']];
const FILTER_CSS = { none: '', warm: 'sepia(.18) saturate(1.12) hue-rotate(-6deg)', cool: 'saturate(.9) hue-rotate(8deg) brightness(1.02)', mono: 'grayscale(1) contrast(1.05)', vintage: 'sepia(.45) contrast(.92) saturate(.85)', soft: 'brightness(1.08) contrast(.9) saturate(.92)' };

/* ---------- state ---------- */
function defaults() {
  return {
    v: 1,
    mode: 'pre',
    info: { groom: '김민준', bride: '이서연', date: '2026. 5. 23. 토요일', time: '오후 1시', venue: '더채플 그랜드홀 3층', aspect: '16:9', cw: 16, ch: 9 },
    music: { name: '', title: '우리의 노래', artist: '{신랑} ♥ {신부}', start: 0, end: 0, fadeIn: 1.5, fadeOut: 3, volume: 1, noAudioDur: 40 },
    photos: [],
    photo: { transition: 'fade', transDur: 0.9, kenburns: true },
    bg: {
      type: 'gradient', color: '#2a2230', grad1: '#2b2233', grad2: '#b88e93', gradAngle: 135, gradStyle: 'linear',
      image: '', fit: 'cover', scale: 1, x: 0, y: 0, blur: 14, bright: 75, sat: 100,
      overlay: '#120e14', overlayAlpha: 0.2, vignette: 0.45,
      particles: 'bokeh', pCount: 36, pSpeed: 1, pSize: 1, pColor: '#fff4ee', pAlpha: 0.5,
    },
    lyrics: {
      raw: '',
      lines: [
        { id: uid(), t: 7, text: '(예시) 가사를 붙여넣고 타이밍을 맞춰주세요', fx: '' },
        { id: uid(), t: 12, text: '노래가 나오는 동안 스페이스바를 누르면 돼요', fx: '' },
        { id: uid(), t: 17, text: '줄마다 다른 효과를 줄 수도 있어요', fx: '' },
        { id: uid(), t: 22, text: '오늘 이 자리에 와주셔서 고맙습니다', fx: '' },
      ],
      fx: 'fade', size: 46, color: '#ffffff', dim: 0.35, offsetY: 0, maxHold: 7, interludeGap: 10, showNext: true,
    },
    scenes: {
      opening: { on: true, dur: 6, small: 'Our Wedding Day', title: '{신랑} ♥ {신부}', sub: '{날짜}' },
      info: { on: true, at: 26, dur: 8, small: 'Wedding Information', text: '{날짜} {시간}\n{장소}' },
      interlude: { on: true, text: '잠시 후 예식이 시작됩니다' },
      ending: { on: true, dur: 7, small: 'Thank you', title: '함께해 주셔서 감사합니다', sub: '{신랑} · {신부} 드림' },
    },
    design: {
      player: 'cd', font: 'Gowun Batang', script: 'Great Vibes', textColor: '#ffffff', accent: '#f3c9c4',
      albumSize: 1, spin: 1, shadow: 0.5, layoutY: 0, showTitle: true, showProgress: true, fadeEdges: true,
    },
    out: { res: 1080, fps: 30, bitrate: 12, monitor: true },
  };
}
let S = defaults();

/* runtime (not saved inside S) */
const IMG = new Map();       // photo id -> HTMLImageElement
let BG_IMG = null;           // background image element
const AE = { ctx: null, buf: null, bytes: null, name: '', mime: '', src: null, gain: null, playing: false, t0: 0, off: 0 };
let EXP = null;              // export session
let SYNC = { on: false, idx: 0 };
let dirty = true;

/* ---------- placeholders ---------- */
function fill(s) {
  const i = S.info, m = S.music;
  const base = { '신랑': i.groom, '신부': i.bride, '날짜': i.date, '시간': i.time, '장소': i.venue };
  const one = str => String(str ?? '').replace(/\{(신랑|신부|날짜|시간|장소)\}/g, (_, k) => base[k]);
  const map = { ...base, '제목': one(m.title), '가수': one(m.artist) };
  return String(s ?? '').replace(/\{(신랑|신부|날짜|시간|장소|제목|가수)\}/g, (_, k) => map[k]);
}

/* ---------- timeline ---------- */
function D() {
  if (AE.buf) {
    const end = S.music.end > 0 ? Math.min(S.music.end, AE.buf.duration) : AE.buf.duration;
    return Math.max(5, end - S.music.start);
  }
  return Math.max(5, S.music.noAudioDur);
}
const songT = t => S.music.start + t;
function scenesRange() {
  const d = D(), sc = S.scenes;
  return {
    open: sc.opening.on ? [0, Math.min(sc.opening.dur, d * 0.4)] : null,
    info: sc.info.on ? [sc.info.at, sc.info.at + sc.info.dur] : null,
    end: sc.ending.on ? [Math.max(0, d - sc.ending.dur), d] : null,
  };
}
function sceneAlpha(r, t, fin = 0.9, fout = 0.9) {
  if (!r || t < r[0] || t > r[1]) return 0;
  const a = fin > 0 ? (t - r[0]) / fin : 1, b = fout > 0 ? (r[1] - t) / fout : 1;
  return ease(clamp(Math.min(a, b), 0, 1));
}
function photoAt(t) {
  const n = S.photos.length; if (!n) return null;
  const seg = D() / n; const i = clamp(Math.floor(t / seg), 0, n - 1);
  const into = t - i * seg; const tr = S.photo.transDur;
  const info = { i, local: clamp(into / seg, 0, 1), prev: -1, k: 1 };
  if (i > 0 && into < tr && S.photo.transition !== 'none') { info.prev = i - 1; info.k = into / tr; }
  return info;
}
function syncedLines() {
  return S.lyrics.lines.filter(l => l.t != null && l.text.trim()).sort((a, b) => a.t - b.t);
}
function lyricState(st, t) {
  const L = S.lyrics, lines = syncedLines();
  let idx = -1; for (let i = 0; i < lines.length; i++) { if (lines[i].t <= st) idx = i; else break; }
  const res = { lines, idx, line: null, next: lines[idx + 1] || null, interlude: 0 };
  let prevEnd;
  if (idx >= 0) {
    const ln = lines[idx], nx = lines[idx + 1];
    const end = Math.min(nx ? nx.t : Infinity, ln.t + L.maxHold);
    if (st < end) { res.line = ln; res.elapsed = st - ln.t; res.remaining = end - st; res.end = end; }
    prevEnd = end;
  } else {
    const r = scenesRange().open; prevEnd = songT(r ? r[1] : 0);
  }
  if (!res.line && S.scenes.interlude.on && res.next && st >= prevEnd) {
    const gap = res.next.t - prevEnd;
    if (gap >= L.interludeGap) res.interlude = clamp(Math.min((st - prevEnd) / 1.2, (res.next.t - 1.2 - st) / 1.2), 0, 1);
  }
  return res;
}

/* ---------- canvas & geometry ---------- */
const CV = $('#stage');
const CTX = CV.getContext('2d');
let W = 1920, H = 1080, U = 1, BX = 0, BY = 0, BW = 1920, BH = 1080;
function aspectWH() {
  const a = ASPECTS.find(x => x[0] === S.info.aspect);
  if (!a || a[0] === 'custom') return [Math.max(1, +S.info.cw || 16), Math.max(1, +S.info.ch || 9)];
  return [a[1], a[2]];
}
function setupCanvas() {
  const [aw, ah] = aspectWH();
  H = +S.out.res || 1080; W = Math.round(H * aw / ah / 2) * 2;
  if (W > 4096) { W = 4096; H = Math.round(W * ah / aw / 2) * 2; }
  if (CV.width !== W || CV.height !== H) { CV.width = W; CV.height = H; bgCache.key = ''; }
  if (W / H >= 16 / 9) { BH = H; BW = H * 16 / 9; } else { BW = W; BH = W * 9 / 16; }
  BX = (W - BW) / 2; BY = (H - BH) / 2; U = BH / 1080;
  $('#stageWrap').style.aspectRatio = `${aw} / ${ah}`;
  dirty = true;
}

/* ---------- photo processing cache ---------- */
const PH_SIZE = 900;
const phCache = new Map();
function photoFilter(p) {
  return [`brightness(${p.bright}%)`, `contrast(${p.contrast}%)`, `saturate(${p.sat}%)`, FILTER_CSS[p.filter] || ''].join(' ').trim();
}
function photoCanvas(p) {
  const img = IMG.get(p.id);
  const key = [p.zoom, p.x, p.y, p.rot, p.fit, p.fill, p.filter, p.bright, p.contrast, p.sat, img && img.complete ? 1 : 0].join('|');
  const hit = phCache.get(p.id);
  if (hit && hit.key === key) return hit.c;
  const c = hit ? hit.c : document.createElement('canvas');
  c.width = c.height = PH_SIZE; const g = c.getContext('2d');
  g.fillStyle = p.fill || '#ffffff'; g.fillRect(0, 0, PH_SIZE, PH_SIZE);
  if (img && img.complete && img.naturalWidth) {
    const rot = ((+p.rot || 0) % 360 + 360) % 360, sw = rot % 180 ? img.naturalHeight : img.naturalWidth, sh = rot % 180 ? img.naturalWidth : img.naturalHeight;
    const base = p.fit === 'contain' ? Math.min(PH_SIZE / sw, PH_SIZE / sh) : Math.max(PH_SIZE / sw, PH_SIZE / sh);
    const s = base * p.zoom;
    g.save(); g.filter = photoFilter(p) || 'none';
    g.translate(PH_SIZE / 2 + p.x * PH_SIZE / 2, PH_SIZE / 2 + p.y * PH_SIZE / 2);
    g.rotate(rot * Math.PI / 180);
    g.drawImage(img, -img.naturalWidth * s / 2, -img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s);
    g.restore();
  }
  phCache.set(p.id, { key, c });
  return c;
}
let placeholderC = null;
function placeholder() {
  if (placeholderC) return placeholderC;
  const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 600, 600); gr.addColorStop(0, '#d9c2c4'); gr.addColorStop(1, '#8f7486');
  g.fillStyle = gr; g.fillRect(0, 0, 600, 600);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '500 40px "Gowun Batang", serif'; g.fillText('사진을 올려주세요', 300, 300);
  g.font = '28px "Great Vibes", cursive'; g.fillText('our photo', 300, 250);
  placeholderC = c; return c;
}

/* ---------- background ---------- */
const bgCache = { key: '', c: document.createElement('canvas'), prevKey: '', prev: document.createElement('canvas') };
function drawCoverInto(g, src, sw, sh, fit, scale, ox, oy, pad) {
  const base = fit === 'contain' ? Math.min(W / sw, H / sh) : Math.max(W / sw, H / sh);
  const s = base * scale; const w = sw * s + pad * 2, h = sh * s + pad * 2;
  g.drawImage(src, (W - w) / 2 + ox * W / 2, (H - h) / 2 + oy * H / 2, w, h);
}
function bgCanvasFor(src, sw, sh, key, fit, scale, ox, oy) {
  if (bgCache.key === key) return bgCache.c;
  // keep previous for crossfade
  const tmp = bgCache.prev; bgCache.prev = bgCache.c; bgCache.prevKey = bgCache.key; bgCache.c = tmp;
  const c = bgCache.c; c.width = W; c.height = H; const g = c.getContext('2d');
  const b = S.bg; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.filter = `blur(${b.blur * U}px) brightness(${b.bright}%) saturate(${b.sat}%)`;
  drawCoverInto(g, src, sw, sh, fit, scale, ox, oy, b.blur * U * 2.5);
  g.filter = 'none';
  bgCache.key = key; return c;
}
let bgSwitch = { key: '', at: -99 };
function drawBackground(g, t) {
  const b = S.bg;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (b.type === 'color') { g.fillStyle = b.color; g.fillRect(0, 0, W, H); }
  else if (b.type === 'gradient') {
    let gr;
    if (b.gradStyle === 'radial') { gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2); }
    else {
      const a = (b.gradAngle - 90) * Math.PI / 180, r = Math.hypot(W, H) / 2;
      gr = g.createLinearGradient(W / 2 - Math.cos(a) * r, H / 2 - Math.sin(a) * r, W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r);
    }
    gr.addColorStop(0, b.grad1); gr.addColorStop(1, b.grad2); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  } else if (b.type === 'image') {
    if (BG_IMG && BG_IMG.complete && BG_IMG.naturalWidth) {
      const key = ['img', W, H, b.image.length, b.image.slice(-32), b.fit, b.scale, b.x, b.y, b.blur, b.bright, b.sat].join('|');
      g.drawImage(bgCanvasFor(BG_IMG, BG_IMG.naturalWidth, BG_IMG.naturalHeight, key, b.fit, b.scale, b.x, b.y), 0, 0);
    } else { g.fillStyle = b.color; g.fillRect(0, 0, W, H); }
  } else if (b.type === 'photo') {
    const info = photoAt(t);
    const p = info ? S.photos[info.i] : null;
    const src = p ? photoCanvas(p) : placeholder();
    const key = ['ph', W, H, p ? p.id : 'none', p ? phCache.get(p.id)?.key : '', b.scale, b.x, b.y, b.blur, b.bright, b.sat].join('|');
    if (bgSwitch.key !== key) { bgSwitch = { key, at: t, had: !!bgCache.key }; }
    const c = bgCanvasFor(src, src.width, src.height, key, 'cover', b.scale, b.x, b.y);
    const k = (bgSwitch.had && AE.playing && t >= bgSwitch.at) ? clamp((t - bgSwitch.at) / 1.2, 0, 1) : 1;
    if (k < 1 && bgCache.prevKey) { g.drawImage(bgCache.prev, 0, 0); g.globalAlpha = ease(k); g.drawImage(c, 0, 0); g.globalAlpha = 1; }
    else g.drawImage(c, 0, 0);
  }
  if (b.overlayAlpha > 0) { g.fillStyle = rgba(b.overlay, b.overlayAlpha); g.fillRect(0, 0, W, H); }
  if (b.vignette > 0) {
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${b.vignette})`);
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
}

/* ---------- particles ---------- */
function heartPath(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y + s * 0.3);
  g.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  g.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3); g.closePath();
}
function drawParticles(g, t) {
  const b = S.bg, type = b.particles; if (type === 'none') return;
  const n = Math.round(b.pCount), sp = b.pSpeed, sz = b.pSize * U, [cr, cg, cb] = hexRgb(b.pColor);
  g.save();
  for (let i = 0; i < n; i++) {
    const r1 = rnd(i, 1), r2 = rnd(i, 2), r3 = rnd(i, 3), r4 = rnd(i, 4);
    if (type === 'bokeh') {
      const rad = (28 + r3 * 90) * sz, range = H + rad * 2;
      const x = r1 * W + Math.sin(t * 0.2 * sp + r4 * 6) * 40 * U;
      const y = mod(r2 * range - t * 14 * sp * (0.4 + r3) * U, range) - rad;
      const a = b.pAlpha * (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.7 * sp + r4 * 9))) * 0.55;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`); gr.addColorStop(0.7, `rgba(${cr},${cg},${cb},${a * 0.6})`); gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    } else if (type === 'petal') {
      const range = H + 120 * U;
      const y = mod(r2 * range + t * 55 * sp * (0.6 + r3) * U, range) - 60 * U;
      const x = r1 * W + Math.sin(t * 0.9 * sp + r4 * 6) * 70 * U;
      const rot = t * (r3 - 0.5) * 2.4 * sp + r4 * 6, flip = Math.cos(t * 1.7 * sp + r4 * 9);
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, 0.35 + 0.65 * Math.abs(flip));
      g.fillStyle = `rgba(${cr},${cg},${cb},${b.pAlpha * (0.6 + r3 * 0.4)})`;
      g.beginPath(); g.ellipse(0, 0, 15 * sz * (0.7 + r3 * 0.6), 9 * sz * (0.7 + r3 * 0.6), 0, 0, Math.PI * 2); g.fill(); g.restore();
    } else if (type === 'snow') {
      const range = H + 20 * U, rad = (2 + r3 * 5) * sz;
      const y = mod(r2 * range + t * 40 * sp * (0.5 + r3) * U, range) - 10 * U;
      const x = r1 * W + Math.sin(t * 0.6 * sp + r4 * 6) * 30 * U;
      g.fillStyle = `rgba(${cr},${cg},${cb},${b.pAlpha * (0.5 + r3 * 0.5)})`;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    } else if (type === 'sparkle') {
      const x = r1 * W, y = r2 * H, a = Math.pow(Math.max(0, Math.sin(t * 1.3 * sp + r4 * 20)), 4) * b.pAlpha;
      if (a < 0.01) continue; const s = (6 + r3 * 12) * sz;
      g.fillStyle = `rgba(${cr},${cg},${cb},${a})`;
      g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill();
    } else if (type === 'heart') {
      const s = (14 + r3 * 22) * sz, range = H + s * 2;
      const y = mod(r2 * range - t * 30 * sp * (0.5 + r3) * U, range) - s;
      const x = r1 * W + Math.sin(t * 0.8 * sp + r4 * 6) * 30 * U;
      g.fillStyle = `rgba(${cr},${cg},${cb},${b.pAlpha * (0.4 + r3 * 0.5)})`;
      heartPath(g, x, y, s); g.fill();
    }
  }
  g.restore();
}

/* ---------- text ---------- */
function font(size, { family, weight = 400, italic = false } = {}) {
  const fam = family || S.design.font;
  return `${italic ? 'italic ' : ''}${weight} ${Math.round(size)}px "${fam}", "Gowun Batang", serif`;
}
function text(g, s, x, y, size, o = {}) {
  s = String(s ?? ''); if (!s) return 0;
  const lines = s.split('\n'), lh = (o.lh || 1.4) * size;
  g.save();
  g.globalAlpha *= (o.alpha ?? 1);
  g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
  g.fillStyle = o.color || S.design.textColor;
  if (o.shadow !== false) { g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 14 * U; g.shadowOffsetY = 2 * U; }
  let sz = size; g.font = font(sz, o);
  if (o.maxW) { const w = Math.max(...lines.map(l => g.measureText(l).width)); if (w > o.maxW) { sz = size * o.maxW / w; g.font = font(sz, o); } }
  const top = y - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => g.fillText(l, x, top + i * lh));
  g.restore();
  return lines.length * lh;
}

/* ---------- photo slot with transitions ---------- */
function drawPhotoSlot(g, x, y, s, t, clip, rot = 0) {
  const info = photoAt(t);
  g.save(); clip(g); g.clip();
  const cx = x + s / 2, cy = y + s / 2;
  if (rot) { g.translate(cx, cy); g.rotate(rot); g.translate(-cx, -cy); }
  const base = g.globalAlpha;
  const put = (src, alpha, dx = 0, scale = 1) => {
    if (alpha <= 0) return; g.globalAlpha = base * alpha;
    const w = s * scale; g.drawImage(src, cx - w / 2 + dx, cy - w / 2, w, w);
  };
  if (!info) put(placeholder(), 1);
  else {
    const kb = i => S.photo.kenburns ? 1.02 + 0.08 * (i === info.i ? info.local : 1) : 1;
    const cur = photoCanvas(S.photos[info.i]);
    if (info.prev < 0) put(cur, 1, 0, kb(info.i));
    else {
      const prev = photoCanvas(S.photos[info.prev]), k = ease(info.k);
      switch (S.photo.transition) {
        case 'slide': put(prev, 1, -k * s, kb(info.prev)); put(cur, 1, (1 - k) * s, kb(info.i)); break;
        case 'zoom': put(prev, 1, 0, kb(info.prev)); put(cur, k, 0, 1.25 - 0.25 * k); break;
        default: put(prev, 1, 0, kb(info.prev)); put(cur, k, 0, kb(info.i));
      }
    }
  }
  g.restore();
}
const rr = (x, y, w, h, r) => g => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
const circ = (x, y, r) => g => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };

/* ---------- players ---------- */
function playerSize(A) {
  const p = S.design.player;
  if (p === 'cd') return { w: A * 1.41, h: A };
  if (p === 'polaroid') return { w: A, h: A * 1.2 };
  return { w: A, h: A };
}
function shadowOn(g, k = 1) { g.shadowColor = `rgba(0,0,0,${0.55 * S.design.shadow * k})`; g.shadowBlur = 40 * U; g.shadowOffsetY = 16 * U; }
function drawDisc(g, cx, cy, R, ang, t, vinyl) {
  g.save(); shadowOn(g, 0.7);
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2);
  if (vinyl) { g.fillStyle = '#121014'; g.fill(); }
  else { const gr = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R); gr.addColorStop(0, '#f4f4f6'); gr.addColorStop(1, '#cfd0d6'); g.fillStyle = gr; g.fill(); }
  g.restore();
  g.save(); g.translate(cx, cy); g.rotate(ang);
  if (vinyl) {
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1.2 * U;
    for (let r = R * 0.42; r < R * 0.97; r += R * 0.025) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    const sh = g.createLinearGradient(-R, -R, R, R); sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.10)'); sh.addColorStop(0.65, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  } else if (g.createConicGradient) {
    const cg = g.createConicGradient(0, 0, 0);
    ['rgba(255,170,200,.35)', 'rgba(170,210,255,.35)', 'rgba(200,255,210,.3)', 'rgba(255,240,170,.35)', 'rgba(255,170,200,.35)'].forEach((c, i, a) => cg.addColorStop(i / (a.length - 1), c));
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, R * 0.98, 0, Math.PI * 2); g.arc(0, 0, R * 0.4, 0, Math.PI * 2, true); g.fill();
  }
  g.restore();
  const lr = R * (vinyl ? 0.38 : 0.36);
  drawPhotoSlot(g, cx - lr, cy - lr, lr * 2, t, circ(cx, cy, lr), ang);
  g.save();
  g.fillStyle = vinyl ? '#1a161c' : 'rgba(235,236,240,1)'; g.beginPath(); g.arc(cx, cy, R * 0.07, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#000'; g.globalAlpha *= 0.85; g.beginPath(); g.arc(cx, cy, R * 0.025, 0, Math.PI * 2); g.fill();
  g.restore();
}
function drawPlayer(g, cx, top, A, t) {
  const d = S.design, spin = t * d.spin * Math.PI * 2 / 5;
  if (d.player === 'cd') {
    const x0 = cx - A * 0.705;
    drawDisc(g, x0 + A * 0.95, top + A / 2, A * 0.46, spin, t, false);
    g.save(); shadowOn(g); g.fillStyle = '#000'; rr(x0, top, A, A, 6 * U)(g); g.fill(); g.restore();
    drawPhotoSlot(g, x0, top, A, t, rr(x0, top, A, A, 6 * U));
    g.save(); const sh = g.createLinearGradient(x0, top, x0 + A * 0.08, top); sh.addColorStop(0, 'rgba(255,255,255,.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.fillRect(x0, top, A * 0.08, A); g.restore();
  } else if (d.player === 'vinyl') {
    drawDisc(g, cx, top + A / 2, A / 2, spin, t, true);
    // tonearm
    g.save(); g.translate(cx + A * 0.5, top + A * 0.02); g.rotate(0.2 + Math.sin(t * 0.3) * 0.01);
    g.strokeStyle = '#d8d3cf'; g.lineWidth = 7 * U; g.lineCap = 'round'; shadowOn(g, 0.6);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, A * 0.5); g.lineTo(-A * 0.06, A * 0.6); g.stroke();
    g.fillStyle = '#e8e4e0'; g.beginPath(); g.arc(0, 0, 20 * U, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2b272d'; g.fillRect(-A * 0.06 - 12 * U, A * 0.58, 24 * U, 40 * U);
    g.restore();
  } else if (d.player === 'polaroid') {
    const tilt = Math.sin(t * 0.35) * 0.02, h = A * 1.2;
    g.save(); g.translate(cx, top + h / 2); g.rotate(tilt); g.translate(-cx, -(top + h / 2));
    g.save(); shadowOn(g); g.fillStyle = '#fbfaf7'; rr(cx - A / 2, top, A, h, 4 * U)(g); g.fill(); g.restore();
    const pad = A * 0.06, ps = A - pad * 2;
    drawPhotoSlot(g, cx - ps / 2, top + pad, ps, t, rr(cx - ps / 2, top + pad, ps, ps, 2 * U));
    const info = photoAt(t); const cap = info ? S.photos[info.i].caption : '';
    text(g, fill(cap || '{날짜}'), cx, top + pad + ps + (h - pad - ps) / 2, 42 * U, { family: 'Nanum Pen Script', color: '#3a3238', shadow: false, maxW: ps });
    g.restore();
  } else {
    g.save(); shadowOn(g); g.fillStyle = '#000'; rr(cx - A / 2, top, A, A, 22 * U)(g); g.fill(); g.restore();
    drawPhotoSlot(g, cx - A / 2, top, A, t, rr(cx - A / 2, top, A, A, 22 * U));
    g.save(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2 * U; rr(cx - A / 2, top, A, A, 22 * U)(g); g.stroke(); g.restore();
  }
  return playerSize(A).h;
}
function drawProgress(g, x, y, w, t) {
  const d = D(), p = clamp(t / d, 0, 1), col = S.design.textColor;
  g.save();
  g.fillStyle = rgba(col, 0.3); rr(x, y - 3 * U, w, 6 * U, 3 * U)(g); g.fill();
  g.fillStyle = S.design.accent; rr(x, y - 3 * U, Math.max(6 * U, w * p), 6 * U, 3 * U)(g); g.fill();
  g.beginPath(); g.arc(x + w * p, y, 9 * U, 0, Math.PI * 2); g.fillStyle = col; g.fill();
  g.restore();
  text(g, fmt(t), x, y + 30 * U, 22 * U, { align: 'left', family: 'Noto Sans KR', alpha: 0.75 });
  text(g, fmt(d), x + w, y + 30 * U, 22 * U, { align: 'right', family: 'Noto Sans KR', alpha: 0.75 });
}

/* ---------- lyrics ---------- */
function lineFx(ln, elapsed, remaining) {
  const fx = ln.fx || S.lyrics.fx, p = ease(elapsed / 0.6);
  const o = { alpha: 1, dy: 0, scale: 1, text: ln.text, blur: 0 };
  if (fx === 'fade') o.alpha = p;
  else if (fx === 'up') { o.alpha = p; o.dy = (1 - p) * 36 * U; }
  else if (fx === 'type') { const n = [...ln.text]; o.text = n.slice(0, Math.ceil(n.length * clamp(elapsed / Math.max(0.6, n.length * 0.07), 0, 1))).join(''); }
  else if (fx === 'zoom') { o.alpha = p; o.scale = 0.86 + 0.14 * p; }
  else if (fx === 'blur') { o.alpha = p; o.blur = (1 - p) * 10 * U; }
  if (remaining != null && remaining < 0.45) o.alpha *= clamp(remaining / 0.45, 0, 1);
  return o;
}
function drawLyricPre(g, cx, y, maxW, t) {
  const L = S.lyrics, st = songT(t), ls = lyricState(st, t), size = L.size * U;
  if (ls.line) {
    const f = lineFx(ls.line, ls.elapsed, ls.remaining);
    g.save(); g.translate(cx, y + f.dy); g.scale(f.scale, f.scale); if (f.blur) g.filter = `blur(${f.blur}px)`;
    text(g, f.text, 0, 0, size, { color: L.color, alpha: f.alpha, maxW });
    g.restore();
    if (L.showNext && ls.next && ls.next.t - st < L.maxHold + 1) {
      text(g, ls.next.text, cx, y + size * 1.45, size * 0.62, { color: L.color, alpha: L.dim * clamp(ls.elapsed / 0.6, 0, 1) * (ls.remaining < 0.45 ? ls.remaining / 0.45 : 1), maxW });
    }
  } else if (ls.interlude > 0) {
    text(g, fill(S.scenes.interlude.text), cx, y, size * 0.72, { color: L.color, alpha: ls.interlude * 0.9, maxW });
    text(g, '♪', cx, y - size * 1.05, size * 0.6, { color: S.design.accent, alpha: ls.interlude * (0.6 + 0.4 * Math.sin(t * 3)) });
  }
}
function drawLyricList(g, x, cy, w, t) {
  const L = S.lyrics, st = songT(t), ls = lyricState(st, t), lines = ls.lines, size = L.size * U;
  if (!lines.length) return;
  const lh = size * 1.75;
  let scroll;
  if (ls.idx < 0) scroll = -1;
  else scroll = ls.idx - 1 + ease((st - lines[ls.idx].t) / 0.5);
  const from = Math.max(0, Math.floor(scroll) - 4), to = Math.min(lines.length - 1, Math.ceil(scroll) + 5);
  for (let i = from; i <= to; i++) {
    const dy = (i - scroll - 1) * lh; const dist = Math.abs(dy) / lh;
    if (dist > 4.2) continue;
    const isCur = i === ls.idx && !!ls.line;
    const edge = clamp(1 - (dist - 2.2) / 2, 0, 1);
    const a = (isCur ? 1 : L.dim) * edge;
    text(g, lines[i].text, x, cy + dy, isCur ? size * 0.95 : size * 0.78, { align: 'left', color: isCur ? L.color : L.color, alpha: a, maxW: w, weight: isCur ? 700 : 400 });
  }
  if (ls.interlude > 0) text(g, '♪ ' + fill(S.scenes.interlude.text), x, cy - lh * 2.6, size * 0.55, { align: 'left', color: S.design.accent, alpha: ls.interlude, maxW: w });
}

/* ---------- layouts ---------- */
function drawMain(g, t) {
  const d = S.design, L = S.lyrics;
  if (S.mode === 'pre') {
    const A = 470 * U * d.albumSize, ps = playerSize(A), cx = BX + BW / 2;
    let h = ps.h;
    if (d.showTitle) h += 34 * U + 92 * U;
    if (d.showProgress) h += 64 * U;
    h += 60 * U + L.size * U * 1.4;
    let y = BY + (BH - h) / 2 + d.layoutY * U;
    drawPlayer(g, cx, y, A, t); y += ps.h;
    if (d.showTitle) {
      y += 34 * U;
      text(g, fill(S.music.title), cx, y + 26 * U, 44 * U, { weight: 700, maxW: BW * 0.7 });
      text(g, fill(S.music.artist), cx, y + 72 * U, 26 * U, { alpha: 0.75, maxW: BW * 0.7 });
      y += 92 * U;
    }
    if (d.showProgress) { y += 26 * U; const w = Math.max(ps.w, A * 1.2); drawProgress(g, cx - w / 2, y, w, t); y += 38 * U; }
    y += 60 * U;
    drawLyricPre(g, cx, y + L.offsetY * U, BW * 0.86, t);
  } else {
    const A = 450 * U * d.albumSize, ps = playerSize(A), cx = BX + BW * 0.28;
    let h = ps.h + (d.showTitle ? 120 * U : 0) + (d.showProgress ? 70 * U : 0);
    let y = BY + (BH - h) / 2 + d.layoutY * U;
    drawPlayer(g, cx, y, A, t); y += ps.h;
    const w = Math.max(ps.w, A * 1.1);
    if (d.showTitle) {
      text(g, fill(S.music.title), cx - w / 2, y + 56 * U, 40 * U, { weight: 700, align: 'left', maxW: w });
      text(g, fill(S.music.artist), cx - w / 2, y + 100 * U, 25 * U, { alpha: 0.75, align: 'left', maxW: w });
      y += 120 * U;
    }
    if (d.showProgress) drawProgress(g, cx - w / 2, y + 30 * U, w, t);
    drawLyricList(g, BX + BW * 0.56, BY + BH / 2 + L.offsetY * U, BW * 0.38, t);
  }
}
function drawTitleScene(g, sc, a, t, r) {
  const cx = BX + BW / 2, cy = BY + BH / 2, local = t - r[0];
  const st = k => a * ease((local - k) / 1.0);
  const sA = r[0] === 0 ? st : () => a;
  text(g, fill(sc.small), cx, cy - 120 * U, 64 * U, { family: S.design.script, color: S.design.accent, alpha: sA(0), italic: S.design.script === 'Cormorant Garamond' });
  text(g, fill(sc.title), cx, cy, 92 * U, { weight: 700, alpha: sA(0.35), maxW: BW * 0.86 });
  text(g, fill(sc.sub), cx, cy + 104 * U, 34 * U, { alpha: sA(0.7) * 0.85, maxW: BW * 0.86 });
}
function drawInfoScene(g, a) {
  const cx = BX + BW / 2, cy = BY + BH / 2, sc = S.scenes.info;
  text(g, fill(sc.small), cx, cy - 150 * U, 58 * U, { family: S.design.script, color: S.design.accent, alpha: a, italic: S.design.script === 'Cormorant Garamond' });
  g.save(); g.globalAlpha *= a * 0.5; g.fillStyle = S.design.textColor; g.fillRect(cx - 40 * U, cy - 92 * U, 80 * U, 2 * U); g.restore();
  text(g, fill(sc.text), cx, cy + 20 * U, 50 * U, { alpha: a, lh: 1.6, maxW: BW * 0.86 });
}
function render(t) {
  const g = CTX;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
  drawBackground(g, t);
  drawParticles(g, t);
  const r = scenesRange();
  const aO = sceneAlpha(r.open, t, 0, 1), aI = sceneAlpha(r.info, t), aE = sceneAlpha(r.end, t, 1, 0);
  const mainA = 1 - Math.max(aO, aI, aE);
  if (mainA > 0.002) { g.save(); g.globalAlpha = mainA; drawMain(g, t); g.restore(); }
  if (aO > 0) drawTitleScene(g, S.scenes.opening, aO, t, r.open);
  if (aI > 0) drawInfoScene(g, aI);
  if (aE > 0) drawTitleScene(g, S.scenes.ending, aE, t, [1, 0]);
  if (S.design.fadeEdges) {
    const d = D(), k = Math.max(1 - t / 1.0, (t - (d - 1.6)) / 1.6);
    if (k > 0) { g.fillStyle = `rgba(0,0,0,${clamp(k, 0, 1)})`; g.fillRect(0, 0, W, H); }
  }
}

/* ---------- audio engine ---------- */
function actx() {
  if (!AE.ctx) {
    AE.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AE.gain = AE.ctx.createGain(); AE.gain.connect(AE.ctx.destination);
  }
  return AE.ctx;
}
function now() {
  if (!AE.playing) return AE.off;
  const el = AE.buf ? AE.ctx.currentTime - AE.t0 : performance.now() / 1000 - AE.t0;
  return AE.off + Math.max(0, el);
}
function stopSrc() { if (AE.src) { try { AE.src.onended = null; AE.src.stop(); } catch (e) { /* already stopped */ } AE.src.disconnect(); AE.src = null; } }
function play(from) {
  const d = D(); from = clamp(from ?? AE.off, 0, d); if (from >= d - 0.05) from = 0;
  stopSrc(); AE.off = from;
  if (AE.buf) {
    const c = actx(); c.resume();
    const s = c.createBufferSource(); s.buffer = AE.buf; s.connect(AE.gain);
    AE.gain.gain.cancelScheduledValues(c.currentTime); AE.gain.gain.setValueAtTime(gainAt(from), c.currentTime);
    const when = c.currentTime + 0.04; s.start(when, S.music.start + from); AE.t0 = when; AE.src = s;
  } else AE.t0 = performance.now() / 1000;
  AE.playing = true; updatePlayBtn();
}
function pause() { AE.off = now(); stopSrc(); AE.playing = false; updatePlayBtn(); dirty = true; }
function seek(t) { t = clamp(t, 0, D()); if (AE.playing) play(t); else { AE.off = t; dirty = true; } }
function gainAt(t) {
  const m = S.music, d = D();
  let k = 1; if (m.fadeIn > 0) k = Math.min(k, t / m.fadeIn); if (m.fadeOut > 0) k = Math.min(k, (d - t) / m.fadeOut);
  return clamp(k, 0, 1) * m.volume;
}
async function loadAudioBytes(bytes, name, mime) {
  const c = actx();
  const buf = await new Promise((res, rej) => {
    const p = c.decodeAudioData(bytes.slice(0), res, rej); if (p && p.then) p.then(res, rej);
  });
  pause(); AE.buf = buf; AE.bytes = bytes; AE.name = name; AE.mime = mime || 'audio/mpeg';
  S.music.name = name;
  if (!(S.music.end > 0) || S.music.end > buf.duration) S.music.end = Math.round(buf.duration * 10) / 10;
  if (S.music.start >= S.music.end) S.music.start = 0;
  AE.off = 0;
}
function updatePlayBtn() { const b = $('#btnPlay'); b.textContent = AE.playing ? '❚❚' : '▶'; b.setAttribute('aria-label', AE.playing ? '일시정지' : '재생'); }

/* ---------- loop ---------- */
let lastUI = { t: -1, line: -2, photo: -2 };
function loop() {
  let t = now(); const d = D();
  if (AE.playing && t >= d) {
    if (EXP) { finishExport(); t = d; }
    else { pause(); AE.off = d; t = d; }
  }
  if (AE.playing && AE.buf) AE.gain.gain.setTargetAtTime(gainAt(t), AE.ctx.currentTime, 0.02);
  if (AE.playing || dirty) { render(t); dirty = false; }
  if (Math.abs(t - lastUI.t) > 0.05 || lastUI.d !== d) {
    lastUI.t = t; lastUI.d = d;
    const sk = $('#seek'); sk.max = d.toFixed(2); if (!seekDrag) sk.value = t;
    $('#timeLabel').textContent = `${fmt(t)} / ${fmt(d)}`;
    const ls = lyricState(songT(t), t); const id = ls.line ? ls.line.id : null;
    if (id !== lastUI.line) { lastUI.line = id; $$('.line').forEach(el => el.classList.toggle('now', el.dataset.id === id)); }
    const pi = photoAt(t)?.i ?? -1;
    if (pi !== lastUI.photo) { lastUI.photo = pi; $$('.ph').forEach((el, i) => el.classList.toggle('now', i === pi)); }
    if (EXP) { const p = clamp(t / d, 0, 1); $('#expBar').style.width = (p * 100).toFixed(1) + '%'; $('#expText').textContent = `녹화 중 ${fmt(t)} / ${fmt(d)} (${Math.round(p * 100)}%)`; }
  }
  requestAnimationFrame(loop);
}

/* ---------- persistence ---------- */
const DB = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open('wedding-reel', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async put(k, v) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
  async get(k) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('kv', 'readonly'); const r = tx.objectStore('kv').get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
};
let saveT = null, audioDirty = false;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    try {
      await DB.put('state', JSON.parse(JSON.stringify(S)));
      if (audioDirty) { await DB.put('audio', AE.bytes ? { bytes: AE.bytes, name: AE.name, mime: AE.mime } : null); audioDirty = false; }
    } catch (e) { console.warn('autosave failed', e); }
  }, 700);
}
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
function ensureImages() {
  for (const p of S.photos) if (!IMG.has(p.id)) { const i = new Image(); i.onload = () => { phCache.delete(p.id); dirty = true; }; i.src = p.src; IMG.set(p.id, i); }
  for (const id of [...IMG.keys()]) if (!S.photos.find(p => p.id === id)) { IMG.delete(id); phCache.delete(id); }
  if (S.bg.image) { if (!BG_IMG || BG_IMG.src !== S.bg.image) { BG_IMG = new Image(); BG_IMG.onload = () => { bgCache.key = ''; dirty = true; }; BG_IMG.src = S.bg.image; } }
  else BG_IMG = null;
}
async function fileToDataURL(file, max = 1800) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url); const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.9);
  } finally { URL.revokeObjectURL(url); }
}
const b64 = buf => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const bin = atob(s); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a.buffer; };
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function saveProjectFile() {
  const data = { app: 'wedding-reel', v: 1, state: S, audio: AE.bytes ? { name: AE.name, mime: AE.mime, data: b64(AE.bytes) } : null };
  const name = `${S.info.groom}-${S.info.bride}-${S.mode === 'pre' ? '식전영상' : '축가영상'}.json`.replace(/[\\/:*?"<>|]/g, '');
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), name);
  toast('작업 파일을 저장했어요');
}
async function loadProjectFile(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'wedding-reel' || !data.state) throw new Error('형식이 다른 파일');
    pause();
    S = deepMerge(defaults(), data.state);
    AE.buf = null; AE.bytes = null; AE.name = '';
    if (data.audio) await loadAudioBytes(unb64(data.audio.data), data.audio.name, data.audio.mime);
    audioDirty = true; afterStateReplace(); toast('작업 파일을 불러왔어요');
  } catch (e) { console.error(e); toast('이 파일은 불러올 수 없어요. 웨딩 릴 스튜디오에서 저장한 .json 파일인지 확인해주세요.'); }
}
function afterStateReplace() {
  IMG.clear(); phCache.clear(); bgCache.key = ''; ensureImages(); setupCanvas(); buildPanels(); seek(0); save(); loadFonts();
}

/* ---------- export ---------- */
function pickMime() {
  const list = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4',
    'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  if (!window.MediaRecorder) return null;
  return list.find(m => MediaRecorder.isTypeSupported(m)) || '';
}
async function startExport() {
  if (EXP) return;
  const mime = pickMime();
  if (mime === null || !CV.captureStream) { toast('이 브라우저는 영상 녹화를 지원하지 않아요. PC 크롬에서 열어주세요.'); return; }
  pause(); await loadFonts();
  const modal = $('#exportModal'); modal.hidden = false;
  $('#expLink').hidden = true; $('#expDone').hidden = true; $('#expCancel').hidden = false; $('#exportTitle').textContent = '영상 만드는 중';
  $('#expBar').style.width = '0%'; $('#expText').textContent = '준비 중…';
  const fps = +S.out.fps, stream = CV.captureStream(fps), tracks = [...stream.getVideoTracks()];
  let dest = null;
  if (AE.buf) {
    const c = actx(); await c.resume();
    dest = c.createMediaStreamDestination(); AE.gain.connect(dest); tracks.push(...dest.stream.getAudioTracks());
    if (!S.out.monitor) AE.gain.disconnect(c.destination);
  }
  const opts = { videoBitsPerSecond: Math.round(S.out.bitrate * 1e6 * (H / 1080) * (W / H) / (16 / 9)), audioBitsPerSecond: 192000 };
  if (mime) opts.mimeType = mime;
  let rec;
  try { rec = new MediaRecorder(new MediaStream(tracks), opts); }
  catch (e) { console.error(e); toast('녹화를 시작하지 못했어요. 해상도를 720p로 낮춰 다시 시도해주세요.'); cleanupExport(dest); modal.hidden = true; return; }
  const chunks = [];
  EXP = { rec, chunks, dest, mime: rec.mimeType || mime, cancelled: false };
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const ex = EXP; cleanupExport(ex.dest); EXP = null;
    if (ex.cancelled) { modal.hidden = true; toast('영상 만들기를 취소했어요'); return; }
    const type = ex.mime || 'video/webm', ext = type.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: type.split(';')[0] });
    const name = `${S.info.groom}-${S.info.bride}-${S.mode === 'pre' ? '식전영상' : '축가영상'}.${ext}`.replace(/[\\/:*?"<>|]/g, '');
    download(blob, name);
    const link = $('#expLink'); link.href = URL.createObjectURL(blob); link.download = name; link.hidden = false;
    $('#exportTitle').textContent = '영상이 완성됐어요';
    $('#expText').innerHTML = `<b>${esc(name)}</b> (${(blob.size / 1048576).toFixed(1)}MB) 파일을 내려받았어요.` + (ext === 'webm' ? '<br>이 브라우저는 MP4 녹화를 지원하지 않아 WebM으로 저장됐어요. 예식장에서 MP4를 요구하면 변환 사이트에서 바꿔주세요.' : '');
    $('#expBar').style.width = '100%'; $('#expCancel').hidden = true; $('#expDone').hidden = false;
  };
  seek(0); render(0);
  rec.start(1000);
  setTimeout(() => play(0), 150);
}
function finishExport() { if (!EXP) return; pause(); try { EXP.rec.stop(); } catch (e) { /* ignore */ } }
function cancelExport() { if (!EXP) return; EXP.cancelled = true; finishExport(); }
function cleanupExport(dest) {
  if (dest && AE.gain) { try { AE.gain.disconnect(dest); } catch (e) { /* ignore */ } }
  if (AE.gain && AE.ctx && !S.out.monitor) { try { AE.gain.connect(AE.ctx.destination); } catch (e) { /* ignore */ } }
}

/* ---------- fonts ---------- */
async function loadFonts() {
  if (!document.fonts) return;
  const fams = new Set([S.design.font, S.design.script, 'Nanum Pen Script', 'Noto Sans KR', 'Great Vibes']);
  try {
    await Promise.all([...fams].flatMap(f => [document.fonts.load(`400 40px "${f}"`, '가나A'), document.fonts.load(`700 40px "${f}"`, '가나A'), document.fonts.load(`italic 500 40px "${f}"`, 'Aa')]));
  } catch (e) { /* fall back silently */ }
  placeholderC = null; dirty = true;
}

/* ================= UI ================= */
const TABS = [['info', '기본 정보'], ['music', '음악'], ['photos', '사진'], ['bg', '배경'], ['lyrics', '가사'], ['scenes', '장면 문구'], ['design', '디자인'], ['out', '내보내기']];
let curTab = 'info';
try { curTab = localStorage.getItem('wr-tab') || 'info'; } catch (e) { /* storage blocked */ }

const fid = k => 'f-' + k.replace(/\./g, '-');
const F = {
  text: (k, label, ph = '') => `<div class="field"><label for="${fid(k)}">${label}</label><input type="text" id="${fid(k)}" data-k="${k}" placeholder="${esc(ph)}"></div>`,
  area: (k, label, rows = 3, ph = '') => `<div class="field"><label for="${fid(k)}">${label}</label><textarea id="${fid(k)}" data-k="${k}" rows="${rows}" placeholder="${esc(ph)}"></textarea></div>`,
  num: (k, label, min, max, step = 1) => `<div class="field"><label for="${fid(k)}">${label}</label><input type="number" id="${fid(k)}" data-k="${k}" min="${min}" max="${max}" step="${step}"></div>`,
  range: (k, label, min, max, step, unit = '', show = '') => `<div class="row"${show ? ` data-show="${show}"` : ''}><label for="${fid(k)}">${label}</label><div class="rng"><input type="range" id="${fid(k)}" data-k="${k}" min="${min}" max="${max}" step="${step}"><output data-o="${k}" data-unit="${unit}"></output></div></div>`,
  sel: (k, label, opts, show = '') => `<div class="row"${show ? ` data-show="${show}"` : ''}><label for="${fid(k)}">${label}</label><select id="${fid(k)}" data-k="${k}">${opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>`,
  color: (k, label, show = '') => `<div class="row"${show ? ` data-show="${show}"` : ''}><label for="${fid(k)}">${label}</label><div class="color"><input type="color" id="${fid(k)}" data-k="${k}"><code data-o="${k}"></code></div></div>`,
  check: (k, label, show = '') => `<label class="check"${show ? ` data-show="${show}"` : ''}><input type="checkbox" id="${fid(k)}" data-k="${k}"> ${label}</label>`,
  group: (title, body, show = '') => `<div class="group"${show ? ` data-show="${show}"` : ''}><h3>${title}</h3>${body}</div>`,
};
const PH_CHIPS = `<div class="chips">${['{신랑}', '{신부}', '{날짜}', '{시간}', '{장소}', '{제목}'].map(c => `<span class="chip">${c}</span>`).join('')}</div><p class="tip">위 표시를 넣으면 기본 정보에 적은 내용으로 자동으로 바뀌어요. 줄을 바꾸면 영상에서도 줄이 바뀌어요.</p>`;

const PANELS = {
  info: () => `
    <h2>기본 정보 <small>영상 곳곳에 들어가는 이름과 예식 정보예요</small></h2>
    <div class="grid2">${F.text('info.groom', '신랑 이름')}${F.text('info.bride', '신부 이름')}</div>
    <div class="grid2">${F.text('info.date', '예식 날짜', '2026. 5. 23. 토요일')}${F.text('info.time', '예식 시간', '오후 1시')}</div>
    ${F.text('info.venue', '예식장', '○○웨딩홀 3층 그랜드홀')}
    ${F.group('예식장 스크린 비율', `
      <div class="opts" id="aspectOpts">${ASPECTS.map(([k, a, b, note]) => `<button type="button" class="opt" data-aspect="${k}">
        <span class="shape" style="width:${k === 'custom' ? 30 : Math.min(54, 18 * a / b)}px;${k === 'custom' ? 'border-style:dashed' : ''}"></span>${k === 'custom' ? '직접 입력' : k}<small>${note || '&nbsp;'}</small></button>`).join('')}</div>
      <div class="grid2" data-show="info.aspect=custom">${F.num('info.cw', '가로 비율', 1, 64, 0.1)}${F.num('info.ch', '세로 비율', 1, 64, 0.1)}</div>
      <p class="tip">예식장에 <b>식전영상 스크린 비율(또는 해상도)</b>을 꼭 물어보세요. 사진과 가사는 가운데 16:9 영역에 그대로 있고, 남는 양옆은 배경으로 채워져요.</p>`)}`,
  music: () => `
    <h2>음악 <small>영상 길이는 음악 길이에 맞춰져요</small></h2>
    <label class="drop" id="audioDrop" for="audioFile"><strong>음악 파일 올리기</strong><span>MP3 · M4A · WAV 파일을 끌어다 놓거나 눌러서 선택하세요</span></label>
    <input type="file" id="audioFile" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" hidden>
    <div class="audio-info" data-show="$audio"><span id="audioName"></span><button type="button" class="btn small danger" id="audioRemove">빼기</button></div>
    <div class="grid2">${F.text('music.title', '곡 제목 (영상에 표시)')}${F.text('music.artist', '부른 사람 (영상에 표시)')}</div>
    ${F.group('구간 · 소리', `
      ${F.range('music.start', '시작 지점', 0, 600, 0.1, 's', '$audio')}
      ${F.range('music.end', '끝 지점', 0, 600, 0.1, 's', '$audio')}
      ${F.range('music.fadeIn', '페이드 인', 0, 8, 0.1, 's')}
      ${F.range('music.fadeOut', '페이드 아웃', 0, 10, 0.1, 's')}
      ${F.range('music.volume', '볼륨', 0, 1.5, 0.05, '%')}
      ${F.range('music.noAudioDur', '영상 길이', 10, 600, 1, 's', '!$audio')}
    `)}
    <p class="tip">🎤 축가 MR은 가수가 부른 <b>원곡으로 가사 타이밍을 먼저 맞춘 뒤</b> 음악만 MR로 바꾸면 쉬워요. 음악을 바꿔도 가사 타이밍은 그대로 남아요.</p>`,
  photos: () => `
    <h2>사진 <small id="photoCount"></small></h2>
    <label class="drop" id="photoDrop" for="photoFiles"><strong>사진 올리기</strong><span>여러 장을 한 번에 선택할 수 있어요 · 최대 60장</span></label>
    <input type="file" id="photoFiles" accept="image/*" multiple hidden>
    <p class="tip" id="photoRec"></p>
    <div class="photos" id="photoGrid"></div>
    <p class="tip">사진을 <b>누르면</b> 위치 · 크기 · 회전 · 색감을 바꿀 수 있고, <b>끌어서</b> 순서를 바꿀 수 있어요.</p>
    ${F.group('사진 넘김', `
      ${F.sel('photo.transition', '전환 효과', [['fade', '천천히 겹치기'], ['slide', '옆으로 밀기'], ['zoom', '확대되며 등장'], ['none', '바로 바꾸기']])}
      ${F.range('photo.transDur', '전환 시간', 0.2, 2.5, 0.1, 's')}
      ${F.check('photo.kenburns', '사진이 천천히 확대되는 효과')}
    `)}
    <button type="button" class="btn danger small" id="photoClear" style="justify-self:start">사진 모두 지우기</button>`,
  bg: () => `
    <h2>배경 <small>사진 · 가사 뒤에 깔리는 화면이에요</small></h2>
    <div class="opts four" id="bgTypeOpts">${[['color', '단색'], ['gradient', '그라데이션'], ['image', '내 사진'], ['photo', '앨범 사진 흐리게']].map(([v, l]) => `<button type="button" class="opt" data-bgtype="${v}">${l}</button>`).join('')}</div>
    <div data-show="bg.type=color|image" class="group">${F.color('bg.color', '배경색')}</div>
    <div data-show="bg.type=gradient" class="group">
      ${F.color('bg.grad1', '시작 색')}${F.color('bg.grad2', '끝 색')}
      ${F.sel('bg.gradStyle', '모양', [['linear', '직선'], ['radial', '원형 (가운데부터)']])}
      ${F.range('bg.gradAngle', '각도', 0, 360, 1, '°', 'bg.gradStyle=linear')}
    </div>
    <div data-show="bg.type=image" class="group">
      <h3>배경 사진</h3>
      <label class="drop" for="bgFile"><strong id="bgFileLabel">배경 사진 올리기</strong><span>사진 편집 화면의 [배경으로 쓰기]로도 고를 수 있어요</span></label>
      <input type="file" id="bgFile" accept="image/*" hidden>
      ${F.sel('bg.fit', '맞춤', [['cover', '화면 가득 채우기'], ['contain', '사진 전체 보이기']])}
    </div>
    ${F.group('사진 조정', `
      ${F.range('bg.scale', '크기', 0.5, 3, 0.01, 'x')}
      ${F.range('bg.x', '가로 위치', -1, 1, 0.01, '')}
      ${F.range('bg.y', '세로 위치', -1, 1, 0.01, '')}
      ${F.range('bg.blur', '흐림', 0, 60, 1, 'px')}
      ${F.range('bg.bright', '밝기', 20, 160, 1, '%')}
      ${F.range('bg.sat', '채도', 0, 200, 1, '%')}
    `, 'bg.type=image|photo')}
    ${F.group('덮개 · 테두리 어둡게', `
      ${F.color('bg.overlay', '덮개 색')}
      ${F.range('bg.overlayAlpha', '덮개 진하기', 0, 0.9, 0.01, '%')}
      ${F.range('bg.vignette', '테두리 어둡게', 0, 1, 0.01, '%')}
    `)}
    ${F.group('움직이는 효과', `
      ${F.sel('bg.particles', '종류', [['none', '없음'], ['bokeh', '보케 (빛망울)'], ['petal', '꽃잎'], ['snow', '눈'], ['sparkle', '반짝임'], ['heart', '하트']])}
      ${F.range('bg.pCount', '개수', 5, 150, 1, '', 'bg.particles!=none')}
      ${F.range('bg.pSize', '크기', 0.3, 3, 0.05, 'x', 'bg.particles!=none')}
      ${F.range('bg.pSpeed', '속도', 0, 3, 0.05, 'x', 'bg.particles!=none')}
      ${F.range('bg.pAlpha', '진하기', 0.05, 1, 0.01, '%', 'bg.particles!=none')}
      ${F.color('bg.pColor', '색', 'bg.particles!=none')}
    `)}`,
  lyrics: () => `
    <h2>가사 <small>줄마다 나올 시간을 맞춰요</small></h2>
    ${F.area('lyrics.raw', '가사 붙여넣기 (한 줄 = 화면 한 줄)', 6, '첫 번째 줄\n두 번째 줄\n…')}
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" class="btn primary" id="lyApply">가사 목록에 적용</button>
      <span class="tip" style="padding:8px 10px">이미 맞춘 시간은 줄 순서대로 그대로 남아요</span>
    </div>
    <div class="sync-bar">
      <div class="next" id="syncInfo"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary" id="syncStart">타이밍 맞추기 시작</button>
        <button type="button" class="btn" id="syncUndo" hidden>한 줄 되돌리기</button>
        <button type="button" class="btn" id="syncStop" hidden>그만하기</button>
      </div>
      <button type="button" class="btn primary block tap" id="syncTap" hidden>지금! (스페이스바)</button>
    </div>
    <div class="lines" id="lyList"></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      <span class="tip" style="padding:6px 10px">전체 시간 옮기기</span>
      ${[-0.5, -0.1, 0.1, 0.5].map(v => `<button type="button" class="btn small" data-shift="${v}">${v > 0 ? '+' : ''}${v}초</button>`).join('')}
      <button type="button" class="btn small ghost" id="lyAdd">+ 줄 추가</button>
    </div>
    ${F.group('가사 모양', `
      ${F.sel('lyrics.fx', '기본 효과', FX)}
      ${F.range('lyrics.size', '글자 크기', 24, 90, 1, 'px')}
      ${F.color('lyrics.color', '글자 색')}
      ${F.range('lyrics.dim', '다른 줄 진하기', 0, 1, 0.01, '%')}
      ${F.range('lyrics.offsetY', '위아래 위치', -300, 300, 1, 'px')}
      ${F.check('lyrics.showNext', '다음 줄 미리 보여주기 (식전영상)')}
    `)}
    ${F.group('간주', `
      ${F.range('lyrics.maxHold', '한 줄 최대 시간', 2, 20, 0.5, 's')}
      ${F.range('lyrics.interludeGap', '간주로 볼 공백', 4, 40, 1, 's')}
      <p class="tip">가사 사이가 이 시간보다 길면 간주로 보고 [장면 문구]의 간주 문구를 보여줘요.</p>
    `)}`,
  scenes: () => `
    <h2>장면 문구 <small>오프닝 · 예식 정보 · 간주 · 엔딩</small></h2>
    ${PH_CHIPS}
    ${F.group('오프닝', `${F.check('scenes.opening.on', '오프닝 보여주기')}
      ${F.range('scenes.opening.dur', '길이', 2, 20, 0.5, 's')}
      ${F.text('scenes.opening.small', '작은 영문 문구')}${F.text('scenes.opening.title', '큰 제목')}${F.text('scenes.opening.sub', '아래 문구')}`)}
    ${F.group('예식 정보', `${F.check('scenes.info.on', '예식 정보 보여주기')}
      ${F.range('scenes.info.at', '나오는 시점', 0, 600, 0.5, 's')}
      ${F.range('scenes.info.dur', '길이', 2, 20, 0.5, 's')}
      <button type="button" class="btn small" id="infoHere" style="justify-self:start">지금 재생 위치로 맞추기</button>
      ${F.text('scenes.info.small', '작은 영문 문구')}${F.area('scenes.info.text', '내용', 3)}`)}
    ${F.group('간주', `${F.check('scenes.interlude.on', '간주에 문구 보여주기')}${F.text('scenes.interlude.text', '간주 문구')}`)}
    ${F.group('엔딩', `${F.check('scenes.ending.on', '엔딩 보여주기')}
      ${F.range('scenes.ending.dur', '길이', 2, 20, 0.5, 's')}
      ${F.text('scenes.ending.small', '작은 영문 문구')}${F.text('scenes.ending.title', '큰 제목')}${F.text('scenes.ending.sub', '아래 문구')}`)}`,
  design: () => `
    <h2>디자인 <small>플레이어 모양과 글꼴</small></h2>
    <div class="opts four" id="playerOpts">${[['cd', 'CD 케이스'], ['vinyl', 'LP 레코드'], ['polaroid', '폴라로이드'], ['frame', '사진 액자']].map(([v, l]) => `<button type="button" class="opt" data-player="${v}">${playerGlyph(v)}${l}</button>`).join('')}</div>
    ${F.group('크기 · 위치', `
      ${F.range('design.albumSize', '앨범 크기', 0.6, 1.4, 0.01, 'x')}
      ${F.range('design.layoutY', '전체 위아래', -200, 200, 1, 'px')}
      ${F.range('design.spin', '회전 속도', 0, 3, 0.05, 'x', 'design.player=cd|vinyl')}
      ${F.range('design.shadow', '그림자', 0, 1, 0.01, '%')}
      ${F.check('design.showTitle', '곡 제목 · 부른 사람 보여주기')}
      ${F.check('design.showProgress', '재생 막대 보여주기')}
      ${F.check('design.fadeEdges', '처음과 끝을 검은 화면으로 부드럽게')}
    `)}
    ${F.group('글꼴 · 색', `
      ${F.sel('design.font', '한글 글꼴', FONTS)}
      ${F.sel('design.script', '영문 장식 글꼴', SCRIPTS)}
      ${F.color('design.textColor', '글자 색')}
      ${F.color('design.accent', '포인트 색')}
    `)}`,
  out: () => `
    <h2>내보내기 <small>완성된 영상을 파일로 받아요</small></h2>
    ${F.group('영상 설정', `
      ${F.sel('out.res', '해상도', [['1080', '1080p (권장)'], ['720', '720p (빠르고 가벼움)']])}
      ${F.sel('out.fps', '초당 프레임', [['30', '30fps (권장)'], ['24', '24fps'], ['60', '60fps (고사양 PC)']])}
      ${F.sel('out.bitrate', '화질', [['8', '보통'], ['12', '좋음 (권장)'], ['20', '아주 좋음 (파일 큼)']])}
      ${F.check('out.monitor', '만드는 동안 소리 들으며 확인하기')}
      <p class="tip" id="outInfo"></p>
    `)}
    <div class="group">
      <h3>만들기 전에 확인하세요</h3>
      <ul id="checklist" style="margin:0;padding-left:18px;display:grid;gap:4px"></ul>
      <button type="button" class="btn primary block" id="btnExport">영상 만들기</button>
      <p class="tip">영상은 <b>실제 길이만큼 재생하면서</b> 녹화돼요. 4분짜리 영상은 4분 걸려요. PC 크롬 브라우저를 권장해요.</p>
    </div>
    ${F.group('작업 저장', `
      <p class="tip" style="margin:0">작업은 이 브라우저에 자동 저장돼요. 다른 컴퓨터에서 이어 하려면 파일로 저장한 뒤 그 컴퓨터에서 불러오세요. (사진 · 음악이 함께 들어가요)</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn" data-act="save">작업 파일 저장</button>
        <button type="button" class="btn" data-act="load">작업 파일 불러오기</button>
        <button type="button" class="btn danger" id="btnReset">처음부터 새로 만들기</button>
      </div>
    `)}`,
};
function playerGlyph(v) {
  const c = 'currentColor';
  const g = {
    cd: `<svg class="glyph" viewBox="0 0 40 40"><circle cx="26" cy="20" r="11" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="26" cy="20" r="3" fill="${c}"/><rect x="4" y="8" width="24" height="24" rx="2" fill="${c}" opacity=".85"/></svg>`,
    vinyl: `<svg class="glyph" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="${c}" opacity=".85"/><circle cx="20" cy="20" r="6" fill="none" stroke="var(--bg)" stroke-width="2"/><circle cx="20" cy="20" r="1.5" fill="var(--bg)"/></svg>`,
    polaroid: `<svg class="glyph" viewBox="0 0 40 40"><rect x="8" y="4" width="24" height="30" rx="1.5" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="11" y="7" width="18" height="18" fill="${c}" opacity=".85"/></svg>`,
    frame: `<svg class="glyph" viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="6" fill="${c}" opacity=".85"/></svg>`,
  };
  return g[v];
}

function buildPanels() {
  $('#tabs').innerHTML = TABS.map(([k, l], i) => `<button type="button" role="tab" id="tab-${k}" data-tab="${k}" aria-selected="${k === curTab}"><b>${String(i + 1).padStart(2, '0')}</b>${l}</button>`).join('');
  $('#panels').innerHTML = TABS.map(([k]) => `<div class="panel" role="tabpanel" data-panel="${k}" aria-labelledby="tab-${k}" ${k === curTab ? '' : 'hidden'}>${PANELS[k]()}${navButtons(k)}</div>`).join('');
  $$('.mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === S.mode));
  renderPhotoGrid(); renderLyricList(); refreshForm();
}
function navButtons(k) {
  const i = TABS.findIndex(t => t[0] === k);
  const prev = TABS[i - 1], next = TABS[i + 1];
  return `<div style="display:flex;justify-content:space-between;gap:8px">${prev ? `<button type="button" class="btn ghost" data-go="${prev[0]}">← ${prev[1]}</button>` : '<span></span>'}${next ? `<button type="button" class="btn primary" data-go="${next[0]}">다음: ${next[1]} →</button>` : ''}</div>`;
}
function showTab(k) {
  curTab = k; try { localStorage.setItem('wr-tab', k); } catch (e) { /* ignore */ }
  $$('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k));
  $$('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== k);
  refreshForm();
}
function fmtOut(k, v) {
  const el = $(`output[data-o="${k}"]`); if (!el) return;
  const u = el.dataset.unit;
  if (u === '%') el.textContent = Math.round(v * (k.includes('bright') || k.includes('sat') ? 1 : 100)) + '%';
  else if (u === 's' && (k === 'music.start' || k === 'music.end' || k === 'scenes.info.at')) el.textContent = fmt(v) + (v % 1 ? '.' + Math.round((v % 1) * 10) : '');
  else if (u === 's') el.textContent = (+v).toFixed(1) + '초';
  else el.textContent = (Math.round(v * 100) / 100) + u;
}
function evalShow(expr) {
  return expr.split('&').every(part => {
    if (part === '$audio') return !!AE.buf;
    if (part === '!$audio') return !AE.buf;
    let m = part.match(/^([\w.]+)!=(.+)$/); if (m) return !m[2].split('|').includes(String(getPath(S, m[1])));
    m = part.match(/^([\w.]+)=(.+)$/); if (m) return m[2].split('|').includes(String(getPath(S, m[1])));
    return !!getPath(S, part);
  });
}
function refreshForm() {
  const act = document.activeElement;
  $$('[data-k]').forEach(el => {
    const v = getPath(S, el.dataset.k);
    if (el === act && (el.type === 'text' || el.tagName === 'TEXTAREA' || el.type === 'number')) return;
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? '';
    if (el.type === 'range') fmtOut(el.dataset.k, v);
    if (el.type === 'color') { const o = $(`code[data-o="${el.dataset.k}"]`); if (o) o.textContent = v; }
  });
  $$('[data-show]').forEach(el => el.hidden = !evalShow(el.dataset.show));
  $$('[data-aspect]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aspect === S.info.aspect));
  $$('[data-bgtype]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bgtype === S.bg.type));
  $$('[data-player]').forEach(b => b.setAttribute('aria-pressed', b.dataset.player === S.design.player));
  const d = D();
  if (AE.buf) { ['music.start', 'music.end'].forEach(k => { const el = $('#' + fid(k)); if (el) el.max = AE.buf.duration.toFixed(1); }); }
  const ia = $('#' + fid('scenes.info.at')); if (ia) ia.max = Math.floor(d);
  const an = $('#audioName'); if (an) an.textContent = AE.buf ? `${AE.name} · ${fmt(AE.buf.duration)}` : '';
  const rec = Math.max(3, Math.round(d / 6));
  const pc = $('#photoCount'); if (pc) pc.textContent = `${S.photos.length}장 · 한 장당 약 ${S.photos.length ? (d / S.photos.length).toFixed(1) : '-'}초`;
  const pr = $('#photoRec'); if (pr) pr.innerHTML = `영상 길이 <b>${fmt(d)}</b> 기준으로 <b>${rec}장 안팎</b>을 추천해요 (한 장에 5~7초).`;
  const bl = $('#bgFileLabel'); if (bl) bl.textContent = S.bg.image ? '배경 사진 바꾸기' : '배경 사진 올리기';
  const oi = $('#outInfo'); if (oi) { const m = pickMime(); oi.innerHTML = `출력 크기 <b>${W}×${H}</b> · 저장 형식 <b>${m == null ? '지원 안 됨' : (m.includes('mp4') ? 'MP4' : 'WebM')}</b>`; }
  const cl = $('#checklist'); if (cl) {
    const items = [
      [!!AE.buf, '음악을 올렸어요'], [S.photos.length >= 3, `사진을 3장 이상 올렸어요 (지금 ${S.photos.length}장)`],
      [syncedLines().length > 0, `가사 타이밍을 맞췄어요 (${syncedLines().length}줄)`], [!S.lyrics.lines.some(l => l.text.startsWith('(예시)')), '예시 가사를 내 가사로 바꿨어요'],
    ];
    cl.innerHTML = items.map(([ok, l]) => `<li style="color:${ok ? 'var(--ink)' : 'var(--muted)'}">${ok ? '✓' : '○'} ${l}</li>`).join('');
  }
  $('#stageMeta').innerHTML = `${S.mode === 'pre' ? '식전영상' : '축가영상'} · 전체 길이 <b>${fmt(d)}</b> · 사진 <b>${S.photos.length}</b>장 · 가사 <b>${syncedLines().length}</b>줄 · ${W}×${H}`;
  renderSyncInfo();
}
const RESIZE_KEYS = ['info.aspect', 'info.cw', 'info.ch', 'out.res'];
function onChange(k) {
  if (RESIZE_KEYS.includes(k)) setupCanvas();
  if (k === 'design.font' || k === 'design.script') loadFonts();
  if (k.startsWith('bg.')) bgCache.key = '';
  if (k === 'music.start' || k === 'music.end') { if (S.music.end > 0 && S.music.start > S.music.end - 5) S.music.start = Math.max(0, S.music.end - 5); seek(Math.min(now(), D())); }
  dirty = true; save(); refreshForm();
}

/* ---------- photo grid & editor ---------- */
function renderPhotoGrid() {
  const g = $('#photoGrid'); if (!g) return;
  g.innerHTML = S.photos.length ? S.photos.map((p, i) => `<button type="button" class="ph" draggable="true" data-pid="${p.id}" aria-label="${i + 1}번 사진 편집"><img src="${p.src}" alt=""><span class="n">${i + 1}</span></button>`).join('')
    : `<div class="empty" style="grid-column:1/-1">아직 사진이 없어요. 위에서 사진을 올려주세요.</div>`;
  lastUI.photo = -2;
}
async function addPhotos(files) {
  const list = [...files].filter(f => f.type.startsWith('image/')).slice(0, Math.max(0, 60 - S.photos.length));
  if (!list.length) { toast(S.photos.length >= 60 ? '사진은 60장까지 넣을 수 있어요' : '이미지 파일을 골라주세요'); return; }
  toast(`사진 ${list.length}장을 불러오는 중…`);
  for (const f of list) {
    try { S.photos.push({ id: uid(), src: await fileToDataURL(f), zoom: 1, x: 0, y: 0, rot: 0, fit: 'cover', fill: '#ffffff', filter: 'none', bright: 100, contrast: 100, sat: 100, caption: '' }); }
    catch (e) { console.warn('skip', f.name, e); }
  }
  ensureImages(); renderPhotoGrid(); refreshForm(); dirty = true; save(); toast(`사진 ${list.length}장을 추가했어요`);
}
let editPid = null;
const PCTL = () => `
  ${R2('zoom', '확대', 0.3, 4, 0.01, 'x')}${R2('x', '가로 위치', -2, 2, 0.01, '')}${R2('y', '세로 위치', -2, 2, 0.01, '')}
  <div class="row"><label for="pe-rot">회전</label><select id="pe-rot" data-pk="rot">${[0, 90, 180, 270].map(v => `<option value="${v}">${v}°</option>`).join('')}</select></div>
  <div class="row"><label for="pe-fit">맞춤</label><select id="pe-fit" data-pk="fit"><option value="cover">꽉 채우기</option><option value="contain">사진 전체 보이기</option></select></div>
  <div class="row"><label for="pe-fill">빈 곳 색</label><div class="color"><input type="color" id="pe-fill" data-pk="fill"></div></div>
  <div class="row"><label for="pe-filter">색감</label><select id="pe-filter" data-pk="filter">${FILTERS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
  ${R2('bright', '밝기', 40, 160, 1, '%')}${R2('contrast', '대비', 40, 160, 1, '%')}${R2('sat', '채도', 0, 200, 1, '%')}
  <div class="field"><label for="pe-caption">폴라로이드 아래 글씨</label><input type="text" id="pe-caption" data-pk="caption" placeholder="비워두면 예식 날짜"></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap">
    <button type="button" class="btn small" id="peReset">원래대로</button>
    <button type="button" class="btn small" id="peAsBg">배경으로 쓰기</button>
    <button type="button" class="btn small" id="peApplyAll">이 색감을 모든 사진에</button>
  </div>`;
const R2 = (k, l, min, max, step, unit) => `<div class="row"><label for="pe-${k}">${l}</label><div class="rng"><input type="range" id="pe-${k}" data-pk="${k}" min="${min}" max="${max}" step="${step}"><output data-po="${k}">${unit}</output></div></div>`;
function openPhoto(pid) {
  editPid = pid; const p = S.photos.find(x => x.id === pid); if (!p) return;
  $('#photoCtl').innerHTML = PCTL();
  $('#photoTitle').textContent = `사진 편집 · ${S.photos.indexOf(p) + 1} / ${S.photos.length}`;
  $('#photoModal').hidden = false; syncPhotoCtl();
  // jump preview to this photo
  const seg = D() / S.photos.length; seek(S.photos.indexOf(p) * seg + Math.min(seg / 2, S.photo.transDur + 0.2));
}
function syncPhotoCtl() {
  const p = S.photos.find(x => x.id === editPid); if (!p) return;
  $$('[data-pk]').forEach(el => { const v = p[el.dataset.pk]; if (document.activeElement !== el || el.type !== 'text') el.value = v; });
  $$('[data-po]').forEach(o => { const k = o.dataset.po, v = p[k]; o.textContent = ['bright', 'contrast', 'sat'].includes(k) ? v + '%' : k === 'zoom' ? (+v).toFixed(2) + 'x' : (+v).toFixed(2); });
  drawPhotoPreview(p);
}
function drawPhotoPreview(p) {
  const c = $('#photoCanvas'), g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height); g.drawImage(photoCanvas(p), 0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.setLineDash([6, 6]);
  for (const f of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(c.width * f, 0); g.lineTo(c.width * f, c.height); g.moveTo(0, c.height * f); g.lineTo(c.width, c.height * f); g.stroke(); }
  g.setLineDash([]);
}
function photoChanged() { dirty = true; save(); syncPhotoCtl(); }

/* ---------- lyrics UI ---------- */
function renderLyricList() {
  const box = $('#lyList'); if (!box) return;
  const L = S.lyrics.lines;
  box.innerHTML = L.length ? L.map((l, i) => `<div class="line${SYNC.on && i === SYNC.idx ? ' next-sync' : ''}" data-id="${l.id}" data-i="${i}">
      <button type="button" data-lplay="${i}" aria-label="${i + 1}번 줄부터 듣기" title="이 줄부터 듣기">▶</button>
      <input class="t${l.t == null ? ' unset' : ''}" data-lt="${i}" value="${fmtL(l.t)}" aria-label="${i + 1}번 줄 시간">
      <input data-ltext="${i}" value="${esc(l.text)}" aria-label="${i + 1}번 줄 가사">
      <select data-lfx="${i}" aria-label="${i + 1}번 줄 효과"><option value="">기본 효과</option>${FX.map(([v, n]) => `<option value="${v}"${l.fx === v ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <button type="button" data-ldel="${i}" aria-label="${i + 1}번 줄 삭제" title="삭제">✕</button>
    </div>`).join('') : '<div class="empty">가사를 붙여넣고 [가사 목록에 적용]을 눌러주세요.</div>';
  lastUI.line = -2;
}
function applyLyrics() {
  const rows = S.lyrics.raw.split('\n').map(s => s.trim()).filter(Boolean);
  if (!rows.length) { toast('먼저 가사를 붙여넣어 주세요'); return; }
  const old = S.lyrics.lines.filter(l => !l.text.startsWith('(예시)'));
  S.lyrics.lines = rows.map((text, i) => ({ id: uid(), text, t: old[i] ? old[i].t : null, fx: old[i] ? old[i].fx : '' }));
  renderLyricList(); refreshForm(); dirty = true; save(); toast(`가사 ${rows.length}줄을 적용했어요. 이제 타이밍을 맞춰주세요.`);
}
function renderSyncInfo() {
  const el = $('#syncInfo'); if (!el) return;
  const L = S.lyrics.lines;
  $('#syncStart').hidden = SYNC.on; $('#syncUndo').hidden = !SYNC.on; $('#syncStop').hidden = !SYNC.on; $('#syncTap').hidden = !SYNC.on;
  if (!SYNC.on) {
    const n = syncedLines().length;
    el.innerHTML = `음악을 들으며 <b>가사가 시작될 때마다 스페이스바</b>(또는 아래 버튼)를 누르세요. 지금 ${n} / ${L.length}줄 맞춤.` + (AE.buf ? '' : '<br>먼저 [음악]에서 음악을 올려주세요.');
  } else {
    const cur = L[SYNC.idx];
    el.innerHTML = cur ? `다음 줄 (${SYNC.idx + 1}/${L.length}): <b>${esc(cur.text)}</b>` : '모든 줄을 맞췄어요!';
  }
}
function startSync() {
  if (!S.lyrics.lines.length) { toast('먼저 가사를 적용해주세요'); return; }
  let i = S.lyrics.lines.findIndex(l => l.t == null); if (i < 0) i = 0;
  const firstUnsetSelected = i;
  SYNC = { on: true, idx: firstUnsetSelected };
  const prev = S.lyrics.lines[i - 1];
  seek(prev && prev.t != null ? Math.max(0, prev.t - S.music.start - 2) : 0);
  play(); renderLyricList(); renderSyncInfo();
}
function tapSync() {
  if (!SYNC.on) return;
  const L = S.lyrics.lines, ln = L[SYNC.idx]; if (!ln) return;
  ln.t = Math.round(songT(now()) * 100) / 100; SYNC.idx++;
  if (SYNC.idx >= L.length) { SYNC.on = false; toast('모든 가사 타이밍을 맞췄어요!'); }
  renderLyricList(); renderSyncInfo(); dirty = true; save();
  const row = $(`.line[data-i="${Math.min(SYNC.idx, L.length - 1)}"]`); if (row) row.scrollIntoView({ block: 'nearest' });
}
function undoSync() {
  if (!SYNC.on || SYNC.idx === 0) return;
  SYNC.idx--; const ln = S.lyrics.lines[SYNC.idx]; const back = ln.t;
  ln.t = null; seek(Math.max(0, (back ?? songT(now())) - S.music.start - 3));
  renderLyricList(); renderSyncInfo(); dirty = true; save();
}
function stopSync() { SYNC.on = false; pause(); renderLyricList(); renderSyncInfo(); refreshForm(); }

/* ---------- events ---------- */
function bindEvents() {
  $$('.mode button').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; $$('.mode button').forEach(x => x.setAttribute('aria-pressed', x === b)); onChange('mode'); }));
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
  const P = $('#panels');
  const handle = e => {
    const el = e.target; const k = el.dataset.k; if (!k) return;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'range' || el.type === 'number') { v = parseFloat(el.value); if (!isFinite(v)) return; }
    else if (el.tagName === 'SELECT' && /^(out\.res|out\.fps|out\.bitrate)$/.test(k)) v = +el.value;
    else v = el.value;
    setPath(S, k, v); onChange(k);
  };
  P.addEventListener('input', handle); P.addEventListener('change', handle);
  P.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.go) { showTab(t.dataset.go); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (t.dataset.aspect) { S.info.aspect = t.dataset.aspect; onChange('info.aspect'); }
    else if (t.dataset.bgtype) { S.bg.type = t.dataset.bgtype; onChange('bg.type'); }
    else if (t.dataset.player) { S.design.player = t.dataset.player; onChange('design.player'); }
    else if (t.dataset.pid) openPhoto(t.dataset.pid);
    else if (t.dataset.lplay != null) { const l = S.lyrics.lines[+t.dataset.lplay]; seek(l.t != null ? Math.max(0, l.t - S.music.start - 1) : now()); play(); }
    else if (t.dataset.ldel != null) { S.lyrics.lines.splice(+t.dataset.ldel, 1); renderLyricList(); onChange('lyrics'); }
    else if (t.dataset.shift) { const d = +t.dataset.shift; S.lyrics.lines.forEach(l => { if (l.t != null) l.t = Math.max(0, Math.round((l.t + d) * 100) / 100); }); renderLyricList(); onChange('lyrics'); toast(`모든 가사를 ${d > 0 ? '+' : ''}${d}초 옮겼어요`); }
    else if (t.dataset.act === 'save') saveProjectFile();
    else if (t.dataset.act === 'load') $('#fileProject').click();
    else switch (t.id) {
      case 'audioRemove': pause(); AE.buf = null; AE.bytes = null; AE.name = ''; S.music.name = ''; audioDirty = true; seek(0); onChange('music'); break;
      case 'photoClear':
        if (t.dataset.armed) { S.photos = []; ensureImages(); renderPhotoGrid(); onChange('photos'); delete t.dataset.armed; t.textContent = '사진 모두 지우기'; }
        else { t.dataset.armed = '1'; t.textContent = '정말 모두 지울까요? 한 번 더 누르세요'; setTimeout(() => { if (t.isConnected) { delete t.dataset.armed; t.textContent = '사진 모두 지우기'; } }, 4000); }
        break;
      case 'lyApply': applyLyrics(); break;
      case 'lyAdd': S.lyrics.lines.push({ id: uid(), t: null, text: '새 가사', fx: '' }); renderLyricList(); onChange('lyrics'); break;
      case 'syncStart': startSync(); break;
      case 'syncTap': tapSync(); break;
      case 'syncUndo': undoSync(); break;
      case 'syncStop': stopSync(); break;
      case 'infoHere': S.scenes.info.at = Math.round(now() * 2) / 2; onChange('scenes.info.at'); break;
      case 'btnExport': startExport(); break;
      case 'btnReset':
        if (t.dataset.armed) { pause(); S = defaults(); AE.buf = null; AE.bytes = null; AE.name = ''; audioDirty = true; afterStateReplace(); toast('새 작업을 시작했어요'); }
        else { t.dataset.armed = '1'; t.textContent = '지금 작업이 사라져요. 한 번 더 누르면 초기화'; setTimeout(() => { if (t.isConnected) { delete t.dataset.armed; t.textContent = '처음부터 새로 만들기'; } }, 4000); }
        break;
    }
  });
  // lyric line edits
  P.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.lt != null) { const l = S.lyrics.lines[+el.dataset.lt]; l.t = parseT(el.value); el.value = fmtL(l.t); el.classList.toggle('unset', l.t == null); onChange('lyrics'); }
    if (el.dataset.ltext != null) { S.lyrics.lines[+el.dataset.ltext].text = el.value; onChange('lyrics'); }
    if (el.dataset.lfx != null) { S.lyrics.lines[+el.dataset.lfx].fx = el.value; onChange('lyrics'); }
    if (el.id === 'audioFile' && el.files[0]) { onAudioFile(el.files[0]); el.value = ''; }
    if (el.id === 'photoFiles' && el.files.length) { addPhotos(el.files); el.value = ''; }
    if (el.id === 'bgFile' && el.files[0]) { fileToDataURL(el.files[0], 2600).then(src => { S.bg.image = src; S.bg.type = 'image'; ensureImages(); onChange('bg.image'); }); el.value = ''; }
  });
  // drag & drop files
  P.addEventListener('dragover', e => { const d = e.target.closest('.drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
  P.addEventListener('dragleave', e => { const d = e.target.closest('.drop'); if (d) d.classList.remove('over'); });
  P.addEventListener('drop', e => {
    const d = e.target.closest('.drop'); if (!d || !e.dataTransfer.files.length) return;
    e.preventDefault(); d.classList.remove('over'); const fs = e.dataTransfer.files;
    if (d.id === 'audioDrop') onAudioFile(fs[0]); else if (d.id === 'photoDrop') addPhotos(fs);
    else { fileToDataURL(fs[0], 2600).then(src => { S.bg.image = src; S.bg.type = 'image'; ensureImages(); onChange('bg.image'); }); }
  });
  // photo reorder
  let dragPid = null;
  P.addEventListener('dragstart', e => { const ph = e.target.closest('.ph'); if (ph) { dragPid = ph.dataset.pid; ph.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; } });
  P.addEventListener('dragend', e => { const ph = e.target.closest('.ph'); if (ph) ph.classList.remove('dragging'); dragPid = null; });
  P.addEventListener('dragover', e => { if (dragPid && e.target.closest('.ph')) e.preventDefault(); });
  P.addEventListener('drop', e => {
    const ph = e.target.closest('.ph'); if (!dragPid || !ph) return; e.preventDefault();
    const from = S.photos.findIndex(p => p.id === dragPid), to = S.photos.findIndex(p => p.id === ph.dataset.pid);
    if (from < 0 || to < 0 || from === to) return;
    const [m] = S.photos.splice(from, 1); S.photos.splice(to, 0, m); renderPhotoGrid(); onChange('photos');
  });

  // photo modal
  const M = $('#photoModal');
  M.addEventListener('click', e => { if (e.target === M || e.target.closest('[data-close]')) { M.hidden = true; editPid = null; } });
  const pHandle = e => {
    const el = e.target, k = el.dataset.pk; if (!k) return; const p = S.photos.find(x => x.id === editPid); if (!p) return;
    p[k] = ['zoom', 'x', 'y', 'bright', 'contrast', 'sat', 'rot'].includes(k) ? parseFloat(el.value) : el.value; photoChanged();
  };
  $('#photoCtl').addEventListener('input', pHandle); $('#photoCtl').addEventListener('change', pHandle);
  $('#photoCtl').addEventListener('click', e => {
    const p = S.photos.find(x => x.id === editPid); if (!p) return;
    if (e.target.id === 'peReset') { Object.assign(p, { zoom: 1, x: 0, y: 0, rot: 0, fit: 'cover', fill: '#ffffff', filter: 'none', bright: 100, contrast: 100, sat: 100 }); photoChanged(); }
    if (e.target.id === 'peAsBg') { S.bg.image = p.src; S.bg.type = 'image'; ensureImages(); bgCache.key = ''; onChange('bg.image'); toast('이 사진을 배경으로 정했어요. [배경] 탭에서 흐림 · 밝기를 조절할 수 있어요.'); }
    if (e.target.id === 'peApplyAll') { S.photos.forEach(o => Object.assign(o, { filter: p.filter, bright: p.bright, contrast: p.contrast, sat: p.sat })); photoChanged(); toast('모든 사진에 같은 색감을 적용했어요'); }
  });
  const step = d => { const i = S.photos.findIndex(x => x.id === editPid); const n = S.photos[i + d]; if (n) openPhoto(n.id); };
  $('#phPrev').addEventListener('click', () => step(-1)); $('#phNext').addEventListener('click', () => step(1));
  $('#phDelete').addEventListener('click', () => {
    const i = S.photos.findIndex(x => x.id === editPid); if (i < 0) return;
    S.photos.splice(i, 1); ensureImages(); renderPhotoGrid(); onChange('photos');
    const n = S.photos[Math.min(i, S.photos.length - 1)]; if (n) openPhoto(n.id); else { M.hidden = true; editPid = null; }
    toast('사진을 삭제했어요');
  });
  const pc = $('#photoCanvas'); let drag = null;
  pc.addEventListener('pointerdown', e => { const p = S.photos.find(x => x.id === editPid); if (!p) return; drag = { x: e.clientX, y: e.clientY, px: p.x, py: p.y }; pc.setPointerCapture(e.pointerId); });
  pc.addEventListener('pointermove', e => {
    if (!drag) return; const p = S.photos.find(x => x.id === editPid); const r = pc.getBoundingClientRect();
    p.x = clamp(drag.px + (e.clientX - drag.x) / (r.width / 2), -2, 2); p.y = clamp(drag.py + (e.clientY - drag.y) / (r.height / 2), -2, 2);
    p.x = Math.round(p.x * 100) / 100; p.y = Math.round(p.y * 100) / 100; photoChanged();
  });
  pc.addEventListener('pointerup', () => { drag = null; });
  pc.addEventListener('wheel', e => { const p = S.photos.find(x => x.id === editPid); if (!p) return; e.preventDefault(); p.zoom = clamp(Math.round((p.zoom - e.deltaY * 0.001) * 100) / 100, 0.3, 4); photoChanged(); }, { passive: false });

  // transport
  $('#btnPlay').addEventListener('click', () => AE.playing ? pause() : play());
  $('#btnRewind').addEventListener('click', () => seek(0));
  $('#btnFull').addEventListener('click', () => { const w = $('#stageWrap'); (document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen?.())?.catch?.(() => toast('전체화면을 열 수 없어요')); });
  const sk = $('#seek');
  sk.addEventListener('pointerdown', () => { seekDrag = true; });
  sk.addEventListener('input', () => { seekDrag = true; const t = parseFloat(sk.value); if (!AE.playing) { AE.off = t; dirty = true; } $('#timeLabel').textContent = `${fmt(t)} / ${fmt(D())}`; });
  sk.addEventListener('change', () => { seekDrag = false; seek(parseFloat(sk.value)); });

  // header
  $('#btnSaveFile').addEventListener('click', saveProjectFile);
  $('#btnLoadFile').addEventListener('click', () => $('#fileProject').click());
  $('#fileProject').addEventListener('change', e => { const f = e.target.files[0]; if (f) loadProjectFile(f); e.target.value = ''; });

  // export modal
  $('#expCancel').addEventListener('click', cancelExport);
  $('#expDone').addEventListener('click', () => { $('#exportModal').hidden = true; });

  // keyboard
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.repeat) return;
    const tg = e.target, typing = tg.matches('input[type="text"], input[type="number"], input:not([type]), textarea, select, [contenteditable]');
    if (typing && !SYNC.on) return;
    if (typing && SYNC.on && tg.matches('input[type="text"], input:not([type]), textarea')) return;
    if (EXP) return;
    e.preventDefault();
    if (tg.matches('button')) tg.blur();
    if (SYNC.on) tapSync(); else (AE.playing ? pause() : play());
  });
  document.addEventListener('visibilitychange', () => { if (EXP && document.hidden) toast('녹화 중에는 이 탭을 계속 열어두세요'); });
  window.addEventListener('beforeunload', e => { if (EXP) { e.preventDefault(); e.returnValue = ''; } });
}
let seekDrag = false;
async function onAudioFile(f) {
  if (!f.type.startsWith('audio/') && !/\.(mp3|m4a|wav|aac|ogg|flac)$/i.test(f.name)) { toast('음악 파일(MP3, M4A, WAV)을 골라주세요'); return; }
  try {
    toast('음악을 불러오는 중…');
    const sameSong = S.music.name && S.music.name !== f.name;
    S.music.end = 0; if (!sameSong) S.music.start = 0;
    await loadAudioBytes(await f.arrayBuffer(), f.name, f.type);
    audioDirty = true;
    if (S.scenes.info.at > D() - S.scenes.info.dur) S.scenes.info.at = Math.max(0, Math.round(D() * 0.35));
    onChange('music'); seek(0); toast(`'${f.name}'을(를) 불러왔어요 · ${fmt(AE.buf.duration)}`);
  } catch (e) { console.error(e); toast('이 음악 파일은 열 수 없어요. MP3나 M4A로 바꿔서 올려주세요.'); }
}

/* ---------- boot ---------- */
async function boot() {
  try {
    const st = await DB.get('state');
    if (st) S = deepMerge(defaults(), st);
    const au = await DB.get('audio');
    if (au && au.bytes) await loadAudioBytes(au.bytes, au.name, au.mime);
  } catch (e) { console.warn('restore failed', e); }
  ensureImages(); setupCanvas(); buildPanels(); bindEvents(); updatePlayBtn();
  await loadFonts();
  requestAnimationFrame(loop);
}
boot();
