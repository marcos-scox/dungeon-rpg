/**
 * Sprites dos inimigos e chefes desenhados em canvas.
 */
import { shade } from '../core/utils.js';
import { FL, circ, ell, fs, ln, rrect, shadow, ss, tri } from './draw-utils.js';

const REFERENCE = {
  goblin: new URL('../../assets/enemies/goblin.png', import.meta.url).href,
  skeleton: new URL('../../assets/enemies/skeleton.png', import.meta.url).href,
  spider: new URL('../../assets/enemies/spider.png', import.meta.url).href,
  orc: new URL('../../assets/enemies/orc.png', import.meta.url).href,
  demon: new URL('../../assets/enemies/demon.png', import.meta.url).href,
  knight: new URL('../../assets/enemies/knight.png', import.meta.url).href,
  lich: new URL('../../assets/enemies/lich.png', import.meta.url).href,
  spiderQueen: new URL('../../assets/enemies/spiderQueen.png', import.meta.url).href,
  warlord: new URL('../../assets/enemies/warlord.png', import.meta.url).href,
  archdemon: new URL('../../assets/enemies/archdemon.png', import.meta.url).href,
  fallenKing: new URL('../../assets/enemies/fallenKing.png', import.meta.url).href,
};
const referenceCache = new Map();

function drawReference(g, e) {
  const key = e.isBoss ? e.def.id : e.type;
  const src = REFERENCE[key];
  if (!src) return false;
  let entry = referenceCache.get(key);
  if (!entry) {
    const image = new Image();
    entry = { image, ready: false, failed: false };
    image.onload = () => { entry.ready = true; };
    image.onerror = () => { entry.failed = true; };
    image.src = src;
    referenceCache.set(key, entry);
  }
  if (entry.failed) return false;
  if (!entry.ready || !entry.image.naturalWidth) return true;
  shadow(g, e.isBoss ? 13 : 10, 12);
  const size = e.isBoss ? 54 : 48;
  g.save(); g.scale(e.face || 1, 1); g.imageSmoothingEnabled = false;
  g.drawImage(entry.image, -size / 2, -size + 8, size, size);
  g.restore();
  return true;
}

export const SPR = {
  goblin(g, e, t) {
    if (drawReference(g, e)) return;
    const w = e.moving ? Math.sin(t * 16) : 0;
    shadow(g, 9, 10);
    g.save(); g.scale(e.face, 1);
    fs(g, '#3d5a22'); g.fillRect(-5, 3, 3, 7 + w * 1.5); g.fillRect(2, 3, 3, 7 - w * 1.5);
    fs(g, '#557f2f'); ell(g, 0, 0, 7, 6.5);
    fs(g, '#6b4a2a'); g.fillRect(-7, 1.5, 14, 3.5);
    fs(g, '#6f9e3e'); circ(g, 1, -9, 6.5);
    tri(g, -4, -11, -13, -16, -5, -7); tri(g, 5, -11, 13, -17, 6, -6);
    fs(g, '#ffe14a'); circ(g, 4, -10, 1.7); circ(g, 0, -10, 1.5);
    fs(g, '#1a0a00'); circ(g, 4.4, -10, 0.7); circ(g, 0.4, -10, 0.6);
    fs(g, '#2a1a0e'); g.fillRect(1, -6.5, 5, 1.4); fs(g, '#eeeeee'); g.fillRect(2, -6.5, 1, 1); g.fillRect(4, -6.5, 1, 1);
    g.save(); g.translate(6, 0); g.rotate(e.windT > 0 ? -2.3 : (e.swingFx > 0 ? 0.7 : -0.5 + w * 0.15));
    fs(g, '#5a3a1e'); g.fillRect(-1, -1, 2, 4); fs(g, '#c9ced6'); tri(g, -2, -1, 2, -1, 0, -11);
    g.restore(); g.restore();
  },
  skeleton(g, e, t) {
    if (drawReference(g, e)) return;
    const boss = e.isBoss, w = e.moving ? Math.sin(t * 12) : 0, bone = '#ddd6c1';
    shadow(g, boss ? 11 : 9, 12);
    g.save(); g.scale(e.face, 1);
    if (boss) {
      fs(g, '#2a1840'); g.beginPath(); g.moveTo(-8, -9); g.lineTo(-11, 12); g.lineTo(11, 12); g.lineTo(8, -9); g.closePath(); g.fill();
      fs(g, '#6fe3ff'); g.fillRect(-11, 10.5, 22, 1.5);
    } else { ss(g, bone, 2.2); ln(g, -3, 4, -4 + w * 2, 12); ln(g, 3, 4, 4 - w * 2, 12); }
    ss(g, bone, 2); ln(g, 0, -6, 0, 4);
    for (let i = 0; i < 3; i++) ln(g, -5 + i * 0.6, -4.5 + i * 2.6, 5 - i * 0.6, -4.5 + i * 2.6);
    fs(g, bone); ell(g, 0, 4.5, 4.5, 2);
    ss(g, bone, 1.8); ln(g, -4, -5, -7, 2 + w);
    fs(g, bone); circ(g, 0.5, -12, 6.5); g.fillRect(-3, -8, 7, 4);
    fs(g, '#1a1414'); circ(g, -1.5, -12.5, 1.9); circ(g, 3, -12.5, 1.9); g.fillRect(-1.5, -6.5, 5, 1.2);
    fs(g, boss ? '#6fe3ff' : '#ff4a3a'); circ(g, -1.5, -12.5, 0.9); circ(g, 3, -12.5, 0.9);
    if (boss) {
      fs(g, '#d4af37'); g.beginPath(); g.moveTo(-6, -17); g.lineTo(-6, -22); g.lineTo(-3, -19); g.lineTo(0.5, -24); g.lineTo(4, -19); g.lineTo(7, -22); g.lineTo(7, -17); g.closePath(); g.fill();
      fs(g, '#ff3a5a'); circ(g, 0.5, -19.5, 1.2);
      ss(g, '#4a3a5a', 2); ln(g, 8, 11, 10, -21);
      fs(g, '#6fe3ff'); circ(g, 10, -23.5, 3.2); fs(g, '#ffffff'); circ(g, 9.4, -24.3, 1.1);
    } else {
      g.save(); g.translate(6, -3);
      const pull = e.windT > 0 ? (1 - e.windT / e.def.windup) * 5 : 0;
      ss(g, '#6b4a2a', 2); g.beginPath(); g.arc(1, 0, 9, -1.2, 1.2); g.stroke();
      const bx = 1 + Math.cos(1.2) * 9, by = Math.sin(1.2) * 9;
      ss(g, '#cfc8b0', 0.8); g.beginPath(); g.moveTo(bx, -by); g.lineTo(bx - 2 - pull, 0); g.lineTo(bx, by); g.stroke();
      if (e.windT > 0) { ss(g, '#cfc8b0', 1); ln(g, bx - 2 - pull, 0, 13, 0); }
      ss(g, bone, 1.8); ln(g, -6, -2, bx - 2 - pull, 0);
      g.restore();
    }
    g.restore();
  },
  spider(g, e, t) {
    if (drawReference(g, e)) return;
    const boss = e.isBoss, ph = e.moving ? t * 22 : t * 3, cr = e.windT > 0 ? 0.82 : 1;
    shadow(g, 14, 6);
    g.save(); g.rotate(e.rot || 0); g.scale(cr, 1);
    ss(g, boss ? '#2a0f24' : '#18121b', 2.2);
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 4; i++) {
      const osc = Math.sin(ph + i * 1.9 + (s > 0 ? 0 : Math.PI)) * 0.22;
      const a = s * (0.75 + i * 0.55 + osc);
      const kx = Math.cos(a) * 10, ky = Math.sin(a) * 10, fa = a + s * (i < 2 ? -0.55 : 0.55);
      g.beginPath(); g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); g.lineTo(kx, ky); g.lineTo(kx + Math.cos(fa) * 8, ky + Math.sin(fa) * 8); g.stroke();
    }
    fs(g, boss ? '#3a1530' : '#2b2230'); ell(g, -8, 0, 9.5, 8);
    fs(g, boss ? '#b6ff5a' : '#9a1a22'); tri(g, -12, -3, -4, -3, -8, 0); tri(g, -12, 3, -4, 3, -8, 0);
    if (boss) { fs(g, '#d4af37'); for (let k = 0; k < 5; k++) circ(g, -14 + k * 3, -5.5 + (k % 2) * 11, 0.9); }
    fs(g, boss ? '#4a1d3e' : '#3a2e40'); ell(g, 3, 0, 5.5, 5);
    fs(g, '#ff3030'); circ(g, 7, -1.8, 1.1); circ(g, 7, 1.8, 1.1); circ(g, 8.3, -0.7, 0.8); circ(g, 8.3, 0.7, 0.8);
    fs(g, '#e8e0d0'); tri(g, 8, -2.5, 11.5, -1.2, 8.5, -0.8); tri(g, 8, 2.5, 11.5, 1.2, 8.5, 0.8);
    g.restore();
  },
  orc(g, e, t) {
    if (drawReference(g, e)) return;
    const boss = e.isBoss, w = e.moving ? Math.sin(t * 10) : 0, skin = boss ? '#566a2a' : '#667a35';
    shadow(g, 13, 14);
    g.save(); g.scale(e.face, 1);
    fs(g, '#3b2a1c'); g.fillRect(-7, 5, 5, 8 + w * 1.5); g.fillRect(2, 5, 5, 8 - w * 1.5);
    fs(g, '#2a1d14'); g.fillRect(-8, 12 + w * 1.5, 6, 2.5); g.fillRect(2, 12 - w * 1.5, 6, 2.5);
    fs(g, skin); rrect(g, -10, -9, 20, 16, 6);
    fs(g, '#5a3c22'); g.beginPath(); g.moveTo(-10, -6); g.lineTo(-6, -9); g.lineTo(10, 5); g.lineTo(6, 7); g.closePath(); g.fill();
    fs(g, '#4a3220'); g.fillRect(-10, 3, 20, 4);
    fs(g, '#7c7f86'); ell(g, -9, -8, 5, 4);
    fs(g, skin); circ(g, 2, -15, 7);
    fs(g, shade(skin, -0.3)); g.fillRect(-2, -19, 10, 2.5);
    fs(g, '#ff5a2a'); circ(g, 5, -16, 1.3);
    fs(g, '#efe6cf'); tri(g, 3, -11, 5, -11, 4, -15); tri(g, 7, -11, 9, -11, 8.5, -14.5);
    if (boss) {
      fs(g, '#5a5d66'); g.beginPath(); g.arc(2, -16, 7.6, Math.PI, 0); g.fill();
      fs(g, '#e8dcc0'); tri(g, -5, -18, -12, -29, -3, -21); tri(g, 9, -18, 15, -29, 7, -21);
      fs(g, '#b3242a'); g.fillRect(1, -14, 7, 1.3);
    }
    g.save(); g.translate(9, -3);
    let wa = -0.35 + w * 0.08; if (e.windT > 0) wa = -2.3 - (1 - e.windT / (e.windMax || 1)) * 0.5; else if (e.swingFx > 0) wa = 1.0;
    g.rotate(wa);
    fs(g, '#5a3a1e'); g.fillRect(-1.5, -20, 3, 25);
    fs(g, boss ? '#8a8f99' : '#a9aeb6');
    g.beginPath(); g.moveTo(1.5, -20); g.quadraticCurveTo(13, -21, 12, -9); g.quadraticCurveTo(7, -12, 1.5, -10); g.closePath(); g.fill();
    if (boss) { g.beginPath(); g.moveTo(-1.5, -20); g.quadraticCurveTo(-13, -21, -12, -9); g.quadraticCurveTo(-7, -12, -1.5, -10); g.closePath(); g.fill(); }
    g.restore(); g.restore();
  },
  demon(g, e, t) {
    if (drawReference(g, e)) return;
    const boss = e.isBoss, hover = Math.sin(t * 4) * 2, flap = Math.sin(t * 9);
    shadow(g, 11, 14);
    g.save(); g.translate(0, -3 + hover); g.scale(e.face, 1);
    fs(g, boss ? '#3a0a0c' : '#4a1014');
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(3, -7); g.lineTo(20, -16 - flap * 5); g.lineTo(18, -9 - flap * 3); g.lineTo(22, -4 - flap * 2); g.lineTo(15, -2); g.lineTo(16, 3); g.lineTo(5, 0); g.closePath(); g.fill(); g.restore(); }
    ss(g, '#7a1a1e', 2); g.beginPath(); g.moveTo(-3, 7); g.quadraticCurveTo(-12, 15, -15, 8); g.stroke();
    fs(g, '#7a1a1e'); tri(g, -18, 6, -13, 6, -16, 10.5);
    fs(g, boss ? '#8a1418' : '#9e2128'); rrect(g, -7, -9, 14, 17, 5);
    fs(g, '#6a0f12'); g.fillRect(-5, -2, 10, 1.2); g.fillRect(-4, 1, 8, 1.2);
    fs(g, boss ? '#a81c20' : '#b02a30'); circ(g, 1, -14, 6.2);
    const hl = boss ? 13 : 9;
    fs(g, '#e8dcc0'); tri(g, -4, -17, -9, -17 - hl, -1, -19); tri(g, 5, -17, 10, -17 - hl, 3, -19);
    fs(g, '#ffd23a'); circ(g, 3.5, -15, 1.4); circ(g, -0.5, -15, 1.2);
    fs(g, '#3a0505'); g.fillRect(0, -11, 5, 1.3);
    if ((e.windT > 0 || boss) && !FL) {
      const k = e.windT > 0 ? 1 - e.windT / (e.windMax || 1) : 0.4;
      const gr = g.createRadialGradient(9, -2, 0, 9, -2, 6 + k * 5); gr.addColorStop(0, 'rgba(255,230,120,.95)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
      g.fillStyle = gr; circ(g, 9, -2, 6 + k * 5);
    }
    g.restore();
  },
  knight(g, e, t) {
    if (drawReference(g, e)) return;
    const boss = e.isBoss, w = e.moving ? Math.sin(t * 10) : 0;
    shadow(g, 12, 14);
    g.save(); g.scale(e.face, 1);
    fs(g, boss ? '#3a1452' : '#2a1d36'); g.beginPath(); g.moveTo(-7, -9); g.lineTo(-11, 13); g.lineTo(-7, 10); g.lineTo(-4, 14); g.lineTo(-1, 10); g.lineTo(2, 13); g.lineTo(4, -9); g.closePath(); g.fill();
    fs(g, '#2f2e3a'); g.fillRect(-5, 5, 4, 8 + w * 1.5); g.fillRect(1, 5, 4, 8 - w * 1.5);
    fs(g, '#4b4a5e'); rrect(g, -8, -10, 16, 16, 4);
    fs(g, '#6a6980'); g.fillRect(-6, -8, 12, 4); fs(g, '#38374a'); g.fillRect(-8, 3, 16, 3);
    fs(g, '#5d5c72'); ell(g, -8, -8, 4, 3.4); ell(g, 8, -8, 4, 3.4);
    fs(g, '#55546a'); rrect(g, -5.5, -22, 11, 13, 4);
    fs(g, '#0d0a12'); g.fillRect(-1, -18, 6.5, 2.4); g.fillRect(1.5, -18, 2, 6);
    fs(g, '#d9a0ff'); g.fillRect(0, -17.5, 1.6, 1.4); g.fillRect(3.5, -17.5, 1.6, 1.4);
    if (boss) { fs(g, '#b08a3a'); g.beginPath(); g.moveTo(-6, -21); g.lineTo(-6, -27); g.lineTo(-3, -24); g.lineTo(0, -29); g.lineTo(3, -24); g.lineTo(6, -27); g.lineTo(6, -21); g.closePath(); g.fill(); }
    else { fs(g, '#5a1a2a'); ell(g, -3, -23, 4, 2); }
    fs(g, '#3a3948'); g.beginPath(); g.moveTo(-12, -7); g.lineTo(-4, -7); g.lineTo(-4, 3); g.lineTo(-8, 8); g.lineTo(-12, 3); g.closePath(); g.fill();
    fs(g, boss ? '#c77dff' : '#7a3aa8'); circ(g, -8, -1.5, 2);
    g.save(); g.translate(8, -2);
    let wa = -0.9 + w * 0.06; if (e.windT > 0) wa = -2.4; else if (e.swingFx > 0) wa = 0.8; else if (e.charge) wa = 0.2;
    g.rotate(wa);
    fs(g, '#2a2030'); g.fillRect(-1.5, -3, 3, 6); fs(g, '#8a7a9a'); g.fillRect(-4, -4, 8, 2);
    fs(g, boss ? '#c9b6e9' : '#9a9fb0'); g.beginPath(); g.moveTo(-1.6, -4); g.lineTo(-1.6, -24); g.lineTo(0, -27); g.lineTo(1.6, -24); g.lineTo(1.6, -4); g.closePath(); g.fill();
    g.restore(); g.restore();
  },
  harpy(g, e, t) {
    const flap = Math.sin(t * 9) * 5, walk = e.moving ? Math.sin(t * 13) * 2 : 0;
    shadow(g, 12, 6); g.save(); g.scale(e.face, 1);
    fs(g, '#315d74'); g.beginPath(); g.moveTo(-4, -8); g.quadraticCurveTo(-18, -20 - flap, -23, -6); g.quadraticCurveTo(-14, -3, -6, 2); g.moveTo(4, -8); g.quadraticCurveTo(18, -20 + flap, 23, -6); g.quadraticCurveTo(14, -3, 6, 2); g.fill();
    fs(g, '#8dbcc0'); ell(g, 0, -3, 7, 12); fs(g, '#557b8c'); tri(g, -5, 3, 5, 3, 0, 12 + walk);
    fs(g, '#e0bd7a'); circ(g, 0, -14, 6.2); fs(g, '#6e5140'); tri(g, -3, -19, -9, -25, -2, -21); tri(g, 3, -19, 9, -25, 2, -21);
    fs(g, '#efc84a'); tri(g, 3, -14, 11, -12, 3, -10); fs(g, '#172126'); circ(g, 2, -15, 1.1);
    ss(g, '#d5c28e', 2); ln(g, -3, 6, -6, 13 + walk); ln(g, 3, 6, 6, 13 - walk); g.restore();
  },
  tideSpirit(g, e, t) {
    const bob = Math.sin(t * 4) * 2; shadow(g, 12, 6); g.save(); g.translate(0, bob);
    g.globalAlpha = .82; fs(g, '#247f89'); g.beginPath(); g.moveTo(-10, -7); g.quadraticCurveTo(-15, -20, 0, -22); g.quadraticCurveTo(15, -20, 10, -7); g.lineTo(8, 5); g.quadraticCurveTo(13, 12, 8, 16); g.quadraticCurveTo(2, 10, 0, 16); g.quadraticCurveTo(-4, 10, -10, 16); g.quadraticCurveTo(-14, 9, -8, 3); g.closePath(); g.fill();
    g.globalAlpha = 1; fs(g, '#b6fff0'); g.beginPath(); g.arc(0, -12, 6, Math.PI, 0); g.fill(); fs(g, '#163d4b'); circ(g, -2.5, -12, 1); circ(g, 2.5, -12, 1);
    g.strokeStyle = '#a4fff0'; g.lineWidth = 1.4; g.beginPath(); g.arc(-11, -1, 3, 0, Math.PI * 1.8); g.arc(11, -9, 2, .2, Math.PI * 1.8); g.stroke(); g.restore();
  },
  stoneGolem(g, e, t) {
    const step = e.moving ? Math.sin(t * 8) * 2 : 0; shadow(g, 17, 7); g.save(); g.scale(e.face, 1);
    fs(g, '#514d49'); g.fillRect(-12, -10, 24, 19); fs(g, '#706b60'); g.fillRect(-10, -19, 20, 13); fs(g, '#60594e'); g.fillRect(-14, -8, 7, 16); g.fillRect(7, -8, 7, 16);
    fs(g, '#48433f'); g.fillRect(-10, 7, 7, 8 + step); g.fillRect(3, 7, 7, 8 - step); fs(g, '#817a6c'); g.fillRect(-7, 11 + step, 7, 2); g.fillRect(3, 11 - step, 7, 2);
    fs(g, '#a48345'); g.beginPath(); g.moveTo(-10, -18); g.lineTo(-7, -26); g.lineTo(-2, -21); g.lineTo(3, -27); g.lineTo(8, -19); g.closePath(); g.fill();
    g.strokeStyle = '#d6ad56'; g.lineWidth = 2; g.beginPath(); g.moveTo(-5, -15); g.lineTo(-2, -11); g.lineTo(2, -14); g.lineTo(5, -9); g.stroke(); fs(g, '#ffe486'); circ(g, -4, -16, 1.5); circ(g, 4, -16, 1.5); g.restore();
  },
  salamander(g, e, t) {
    const sway = Math.sin(t * 6) * 2, step = e.moving ? Math.sin(t * 12) * 2 : 0; shadow(g, 16, 6); g.save(); g.scale(e.face, 1);
    fs(g, '#923b2a'); g.beginPath(); g.moveTo(-12, -3); g.quadraticCurveTo(-20, 1 + sway, -23, 8); g.quadraticCurveTo(-15, 10, -9, 5); g.lineTo(8, 7); g.quadraticCurveTo(15, 3, 12, -5); g.quadraticCurveTo(2, -12, -12, -3); g.fill();
    fs(g, '#e26935'); ell(g, 0, -2, 10, 7); ell(g, 9, -9, 7, 6); fs(g, '#ffd06a'); tri(g, -7, -8, -5, -19 - sway, -1, -9); tri(g, 0, -8, 5, -21 + sway, 6, -7); tri(g, 7, -8, 13, -16, 10, -5);
    fs(g, '#f5c35c'); circ(g, 11, -10, 1.5); fs(g, '#251c17'); circ(g, 11.5, -10, .7); ss(g, '#632c26', 2); ln(g, -5, 3, -7, 9 + step); ln(g, 6, 3, 8, 9 - step); g.restore();
  },
};

const ELEMENTAL_PALETTES = {
  air: { core: '#c6f4ff', edge: '#49c9ed' },
  water: { core: '#a4fff0', edge: '#28a8b5' },
  earth: { core: '#f1d29b', edge: '#9c6737' },
  fire: { core: '#ffd06a', edge: '#ef4d26' },
};

export function drawElementalVariant(g, e, t) {
  const palette = ELEMENTAL_PALETTES[e.element];
  if (!palette) return;
  const pulse = 0.62 + Math.sin(t * 5 + e.anim) * 0.18, headY = -e.def.h * 0.5;
  g.save(); g.globalAlpha = pulse; g.strokeStyle = palette.edge; g.fillStyle = palette.core; g.lineWidth = 1.8;
  g.beginPath(); g.ellipse(0, 0, e.r * 1.3, e.r * 0.58, t * 0.4, 0, Math.PI * 2); g.stroke();
  if (e.element === 'air') {
    ss(g, palette.edge, 1.7);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3, headY + 5); g.quadraticCurveTo(s * 12, headY - 4, s * 18, headY + 1); g.quadraticCurveTo(s * 10, headY + 10, s * 3, headY + 5); g.stroke(); }
    circ(g, 0, headY - 1, 2.2);
  } else if (e.element === 'water') {
    circ(g, -e.r - 2, headY + 3 + Math.sin(t * 4) * 2, 2.4); circ(g, e.r + 3, headY - 1 + Math.cos(t * 3) * 2, 1.8);
    g.beginPath(); g.arc(0, headY + 1, 6, Math.PI, 0); g.stroke();
  } else if (e.element === 'earth') {
    tri(g, -7, headY + 7, -2, headY - 1, 2, headY + 7); tri(g, 2, headY + 6, 7, headY - 5, 10, headY + 6);
    circ(g, 0, headY + 3, 2.1);
  } else {
    tri(g, -6, headY + 7, -2, headY - 3 - Math.sin(t * 8) * 1.5, 1, headY + 7);
    tri(g, 1, headY + 7, 5, headY - 5 - Math.sin(t * 8 + 1) * 1.5, 8, headY + 7);
    circ(g, 0, headY + 3, 1.8);
  }
  g.restore();
}

// Variações nomeadas do modo Sobrevivência: cada criatura possui uma entrada SPR
// própria para poder receber arte dedicada sem alterar o renderer de masmorras.
Object.assign(SPR, {
  airScout: (g, e, t) => SPR.harpy(g, e, t), airFalcon: (g, e, t) => SPR.harpy(g, e, t), airSylph: (g, e, t) => SPR.harpy(g, e, t), airBat: (g, e, t) => SPR.harpy(g, e, t),
  waterJelly: (g, e, t) => SPR.tideSpirit(g, e, t), waterCoral: (g, e, t) => SPR.tideSpirit(g, e, t), waterEel: (g, e, t) => SPR.tideSpirit(g, e, t), waterDrowned: (g, e, t) => SPR.tideSpirit(g, e, t),
  earthBeetle: (g, e, t) => SPR.stoneGolem(g, e, t), earthClay: (g, e, t) => SPR.stoneGolem(g, e, t), earthFossil: (g, e, t) => SPR.stoneGolem(g, e, t), earthObsidian: (g, e, t) => SPR.stoneGolem(g, e, t),
  fireHound: (g, e, t) => SPR.salamander(g, e, t), fireSerpent: (g, e, t) => SPR.salamander(g, e, t), fireLarva: (g, e, t) => SPR.salamander(g, e, t), fireSalamander: (g, e, t) => SPR.salamander(g, e, t),
});
