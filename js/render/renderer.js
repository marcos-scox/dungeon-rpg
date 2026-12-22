/**
 * Renderização do quadro: câmera, mundo, iluminação, neblina, efeitos e minimapa.
 */
import { TAU, clamp, easeOut, lerp, rand, rgba } from '../core/utils.js';
import { TILE, TS, isWallTile } from '../dungeon/tiles.js';
import { circ, ln, tri } from './draw-utils.js';
import { drawChest, drawDoor, drawGround, drawPortal, drawStairs, drawTorch } from './dungeon-render.js';
import { drawHero } from './hero-sprite.js';
import { drawWorldMinimap, renderOpenWorld } from '../world/world-render.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const rendererMethods = {
  updateCamera(dt) {
    const p = this.player, D = this.dungeon;
    const tx = p.x - this.viewW / 2, ty = p.y - this.viewH / 2, k = Math.min(1, dt * 7);
    this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k;
    const mw = D.W * TS, mh = D.H * TS;
    this.cam.x = mw > this.viewW ? clamp(this.cam.x, 0, mw - this.viewW) : (mw - this.viewW) / 2;
    this.cam.y = mh > this.viewH ? clamp(this.cam.y, 0, mh - this.viewH) : (mh - this.viewH) / 2;
    if (this.shakeA > 0) this.shakeA = Math.max(0, this.shakeA - dt * 32);
  },
  // ------------------------------------------------------------ renderização
  render(dt) {
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (!this.dungeon || (this.state !== 'play' && this.state !== 'dead')) { this.renderBackdrop(dt); return; }
    const D = this.dungeon, p = this.player, z = this.zoom * this.dpr, t = this.time;
    const live = this.state === 'play' && !this.paused && !this.modal;
    const sx = live ? (Math.random() - 0.5) * this.shakeA * 2 : 0, sy = live ? (Math.random() - 0.5) * this.shakeA * 2 : 0;
    const cx = this.cam.x + sx, cy = this.cam.y + sy;
    const inView = (x, y, m) => x > cx - m && x < cx + this.viewW + m && y > cy - m && y < cy + this.viewH + m;
    g.fillStyle = '#000'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(z, 0, 0, z, -cx * z, -cy * z);
    g.imageSmoothingEnabled = false;
    if (D.isOpenWorld) {
      renderOpenWorld(this, g, cx, cy, z);
      this.drawFloatingTexts(g, inView);
      g.imageSmoothingEnabled = true;
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.drawRealmTransition(g);
      this.drawIndicators(g, cx, cy);
      this.drawDamageVignette(g);
      if (live) { this.mmT = (this.mmT || 0) + dt; if (this.mmT > 0.1) { this.mmT = 0; this.drawMinimap(this.mmctx, this.mm.width, false); } }
      else if (!this.mmFor) this.drawMinimap(this.mmctx, this.mm.width, false);
      return;
    }
    const x0 = Math.max(0, Math.floor(cx / TS) - 1), y0 = Math.max(0, Math.floor(cy / TS) - 1);
    const x1 = Math.min(D.W - 1, Math.ceil((cx + this.viewW) / TS) + 1), y1 = Math.min(D.H - 1, Math.ceil((cy + this.viewH) / TS) + 1);
    const sw = (x1 - x0 + 1) * TS, sh = (y1 - y0 + 1) * TS;
    g.drawImage(D.canvas, x0 * TS, y0 * TS, sw, sh, x0 * TS, y0 * TS, sw, sh);
    g.imageSmoothingEnabled = true;
    const seen = (x, y) => D.explored[D.idx(Math.floor(x / TS), Math.floor(y / TS))];
    for (const d of D.doors) if (d.x >= x0 && d.x <= x1 && d.y >= y0 && d.y <= y1 && D.explored[D.idx(d.x, d.y)]) drawDoor(g, D, d, t);
    for (const tc of D.torches) if (inView(tc.x, tc.y, 40) && D.explored[D.idx(tc.tx, tc.ty)]) drawTorch(g, tc, t);
    if (D.stairs && seen(D.stairs.x, D.stairs.y) && inView(D.stairs.x, D.stairs.y, 40)) drawStairs(g, D.stairs, t);
    if (D.portal && inView(D.portal.x, D.portal.y, 60)) drawPortal(g, D.portal, t);
    for (const c of D.chests) if (inView(c.x, c.y, 30) && seen(c.x, c.y)) drawChest(g, c, t);
    for (const d of this.drops) if (inView(d.x, d.y, 70) && seen(d.x, d.y)) drawGround(g, d, t);
    for (const z2 of this.zones) this.drawZone(g, z2);
    this.drawHazards(g, 'ground');
    for (const tg of this.telegraphs) this.drawTelegraph(g, tg);
    const list = [];
    for (const e of this.enemies) if (!e.dead && inView(e.x, e.y, 80) && D.isVisibleAt(e.x, e.y)) list.push(e);
    if (this.npcs) for (const n of this.npcs) if (inView(n.x, n.y, 60) && D.isVisibleAt(n.x, n.y)) list.push(n);
    list.push(p); list.sort((a, b) => a.y - b.y);
    for (const e of list) e.draw(g);
    for (const pr of this.projectiles) if (inView(pr.x, pr.y, 30)) this.drawProjectile(g, pr);
    this.drawHazards(g, 'top');
    for (const f of this.effects) this.drawEffect(g, f);
    this.drawParticles(g, inView);
    this.drawFog(g, x0, y0, x1, y1);
    this.drawLighting(cx, cy, z);
    // brilho quente das tochas
    g.setTransform(z, 0, 0, z, -cx * z, -cy * z);
    g.globalCompositeOperation = 'lighter';
    for (const tc of D.torches) {
      if (!inView(tc.x, tc.y, 120) || !D.isVisible(tc.tx, tc.ty)) continue;
      const fl = 1 + Math.sin(t * 11 + tc.ph) * 0.08, gr = g.createRadialGradient(tc.x, tc.y - 6, 2, tc.x, tc.y - 6, 95 * fl);
      gr.addColorStop(0, `rgba(${D.theme.light},0.22)`); gr.addColorStop(1, `rgba(${D.theme.light},0)`); g.fillStyle = gr; g.fillRect(tc.x - 100, tc.y - 106, 200, 200);
    }
    g.globalCompositeOperation = 'source-over';
    this.drawFloatingTexts(g, inView);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawIndicators(g, cx, cy);
    this.drawDamageVignette(g);
    if (live) { this.mmT = (this.mmT || 0) + dt; if (this.mmT > 0.1) { this.mmT = 0; this.drawMinimap(this.mmctx, this.mm.width, false); } }
    else if (!this.mmFor) this.drawMinimap(this.mmctx, this.mm.width, false);
  },
  drawParticles(g, inView) {
    g.save();
    for (const q of this.particles) {
      if (!inView(q.x, q.y, 10)) continue;
      g.globalAlpha = clamp(q.t / q.max, 0, 1); g.fillStyle = q.c; g.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s);
    }
    g.restore();
  },
  drawFloatingTexts(g, inView) {
    g.save(); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const tx of this.texts) {
      if (!inView(tx.x, tx.y, 30)) continue;
      const a = clamp(tx.t / tx.max * 1.6, 0, 1), s = tx.crit ? tx.s * (1 + Math.max(0, tx.t - 0.75) * 2) : tx.s;
      g.globalAlpha = a; g.font = `bold ${s.toFixed(1)}px Georgia,"Times New Roman",serif`;
      g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 3; g.strokeText(tx.txt, tx.x, tx.y); g.fillStyle = tx.c; g.fillText(tx.txt, tx.x, tx.y);
    }
    g.restore();
  },
  drawRealmTransition(g) {
    const r = this.realmTransition; if (!r || this.mode !== 'survival') return;
    const k = clamp(r.t / r.max, 0, 1), a = k * .72, W = this.cssW, H = this.cssH;
    g.save(); g.globalAlpha = a; g.strokeStyle = r.accent; g.lineWidth = 5;
    g.strokeRect(3, 3, W - 6, H - 6); g.globalAlpha = a * .18; g.fillStyle = r.accent;
    g.fillRect(0, 0, W, 5); g.fillRect(0, H - 5, W, 5); g.fillRect(0, 0, 5, H); g.fillRect(W - 5, 0, 5, H);
    g.globalAlpha = a; g.textAlign = 'center'; g.font = 'bold 16px Georgia,serif'; g.fillStyle = '#fff1cd';
    g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText(r.name, W / 2, 34); g.restore();
  },
  drawDamageVignette(g) {
    const p = this.player;
    if (!(this.hurtFlash > 0 || (p.hp / p.maxHp < 0.3 && !p.dead))) return;
    const a = Math.max(this.hurtFlash * 0.55, p.hp / p.maxHp < 0.3 ? 0.22 + Math.sin(this.realTime * 5) * 0.08 : 0);
    const W = this.cssW, H = this.cssH, gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, `rgba(150,0,0,${clamp(a, 0, 0.45)})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  },
  drawFog(g, x0, y0, x1, y1) {
    const D = this.dungeon, W = D.W;
    g.fillStyle = '#000'; g.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!D.explored[y * W + x]) g.rect(x * TS - 0.5, y * TS - 0.5, TS + 1, TS + 1);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.58)'; g.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (D.explored[i] && D.visible[i] !== D.stamp) g.rect(x * TS, y * TS, TS, TS); }
    g.fill();
  },
  drawLighting(cx, cy, z) {
    const L = this.light, l = this.lctx, s = z / 2, D = this.dungeon, p = this.player, t = this.time;
    l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, L.width, L.height);
    l.fillStyle = `rgba(${D.theme.dark},0.86)`; l.fillRect(0, 0, L.width, L.height);
    l.globalCompositeOperation = 'destination-out';
    const add = (wx, wy, r, inten) => {
      const x = (wx - cx) * s, y = (wy - cy) * s, rr = r * s;
      if (x < -rr || y < -rr || x > L.width + rr || y > L.height + rr) return;
      const gr = l.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, `rgba(0,0,0,${inten})`); gr.addColorStop(0.55, `rgba(0,0,0,${inten * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = gr; l.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    };
    add(p.x, p.y, 300 + Math.sin(t * 7) * 4, 1);
    for (const tc of D.torches) if (D.explored[D.idx(tc.tx, tc.ty)]) add(tc.x, tc.y, 140 + Math.sin(t * 11 + tc.ph) * 6, D.isVisible(tc.tx, tc.ty) ? 0.85 : 0.35);
    if (D.portal) add(D.portal.x, D.portal.y, 160, 0.8);
    if (D.stairs && D.explored[D.idx(D.stairs.tx, D.stairs.ty)]) add(D.stairs.x, D.stairs.y, 70, 0.5);
    for (const pr of this.projectiles) if (pr.kind === 'fireball' || pr.kind === 'fireballE' || pr.kind === 'efire' || pr.kind === 'arcane' || pr.kind === 'pierce' || pr.kind === 'snipe') add(pr.x, pr.y, pr.kind === 'fireball' ? 110 : 60, 0.6);
    for (const f of this.effects) if (f.light) add(f.x || (f.pts && f.pts[1].x) || 0, f.y || (f.pts && f.pts[1].y) || 0, (f.r1 || f.r || 120) * 1.3, 0.8 * f.t / f.max);
    for (const e of this.enemies) if (e.isBoss && e.awake) add(e.x, e.y, 120, 0.4);
    for (const d of this.drops) if (d.item && d.item.rarity >= 3) add(d.x, d.y, 50, 0.5);
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.drawImage(L, 0, 0, this.cv.width, this.cv.height);
  },
  drawIndicators(g, cx, cy) {
    const W = this.cssW, H = this.cssH, z = this.zoom, m = 34;
    for (const e of this.enemies) {
      if (e.dead || !(e.alerted || (e.isBoss && e.awake))) continue;
      const sx = (e.x - cx) * z, sy = (e.y - cy) * z;
      if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
      const a = Math.atan2(sy - H / 2, sx - W / 2), c = Math.cos(a), s = Math.sin(a);
      const k = Math.min((W / 2 - m) / Math.abs(c || 1e-6), (H / 2 - m) / Math.abs(s || 1e-6));
      const ex = W / 2 + c * k, ey = H / 2 + s * k, sz = e.isBoss ? 13 : 8;
      g.save(); g.translate(ex, ey); g.rotate(a);
      g.fillStyle = e.isBoss ? 'rgba(255,170,60,.9)' : 'rgba(255,70,50,.8)'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(sz, 0); g.lineTo(-sz * 0.7, -sz * 0.75); g.lineTo(-sz * 0.7, sz * 0.75); g.closePath(); g.stroke(); g.fill();
      g.restore();
    }
  },
  drawProjectile(g, pr) {
    g.save(); g.translate(pr.x, pr.y);
    const glow = (col, r) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, rgba(col, 0.75)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); };
    switch (pr.kind) {
      case 'arrow': case 'arrowE':
        g.rotate(pr.a); g.strokeStyle = '#d9cfb4'; g.lineWidth = 1.6; ln(g, -10, 0, 4, 0);
        g.fillStyle = '#c7ccd4'; tri(g, 4, -2.5, 9, 0, 4, 2.5); g.fillStyle = pr.kind === 'arrowE' ? '#6a2a2a' : '#b33333'; tri(g, -10, 0, -13, -2.5, -8, 0); tri(g, -10, 0, -13, 2.5, -8, 0); break;
      case 'snipe': g.rotate(pr.a); glow('#ffd24a', 15); g.strokeStyle = '#fff6d8'; g.lineWidth = 2.2; ln(g, -16, 0, 6, 0); g.fillStyle = '#ffd24a'; tri(g, 6, -3.5, 13, 0, 6, 3.5); break;
      case 'pierce': g.rotate(pr.a); glow('#8fffd0', 14); g.strokeStyle = '#eafff6'; g.lineWidth = 2.5; ln(g, -14, 0, 6, 0); g.fillStyle = '#8fffd0'; tri(g, 6, -4, 13, 0, 6, 4); break;
      case 'arcane': glow('#7fb8ff', 13); g.fillStyle = '#e6f3ff'; circ(g, 0, 0, 4); break;
      case 'fireball': glow('#ff6a1a', 20); g.fillStyle = '#ffb84a'; circ(g, 0, 0, 7); g.fillStyle = '#fff3c0'; circ(g, 0, 0, 3.5); break;
      case 'efire': glow('#ff4a1a', 14); g.fillStyle = '#ffb84a'; circ(g, 0, 0, 5); g.fillStyle = '#fff0b0'; circ(g, 0, 0, 2.2); break;
      case 'bone': glow('#6fe3ff', 11); g.rotate(pr.spin || 0); g.fillStyle = '#ece4cc'; g.fillRect(-5, -1.3, 10, 2.6); circ(g, -5, -1.5, 1.8); circ(g, -5, 1.5, 1.8); circ(g, 5, -1.5, 1.8); circ(g, 5, 1.5, 1.8); break;
      case 'dark': glow('#b05cff', 13); g.fillStyle = '#ecd6ff'; circ(g, 0, 0, 4.2); break;
      case 'venom': glow('#9aff4a', 12); g.fillStyle = '#d8ffb0'; circ(g, 0, 0, 4.2); break;
      case 'web': g.rotate(pr.spin || 0); g.strokeStyle = 'rgba(245,245,245,.9)'; g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); ln(g, -10, 0, 10, 0); } g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.stroke(); break;
      case 'rock': g.rotate(pr.spin || 0); g.fillStyle = '#6e5e4e'; circ(g, 0, 0, 6.5); g.fillStyle = '#8f7e6c'; circ(g, -1.5, -1.5, 3); break;
      case 'fireballE': glow('#ff4a1a', 24); g.fillStyle = '#ff7a2a'; circ(g, 0, 0, 8.5); g.fillStyle = '#ffd36a'; circ(g, 0, 0, 5); g.fillStyle = '#fff6d0'; circ(g, -1, -1, 2.2); break;
      case 'water': g.rotate(pr.a); glow('#5ee8e0', 9); g.fillStyle = 'rgba(150,250,240,.9)'; g.beginPath(); g.ellipse(0, 0, 6.5, 3.2, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; circ(g, 1.5, -0.8, 1.1); break;
      case 'bubble': glow('#7ff5e0', 12); g.strokeStyle = 'rgba(200,255,250,.95)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, pr.r, 0, TAU); g.stroke(); g.fillStyle = 'rgba(120,230,220,.25)'; g.fill(); g.fillStyle = '#ffffff'; circ(g, -pr.r * 0.35, -pr.r * 0.35, 1.6); break;
      case 'airball': {
        glow('#e8fbff', pr.r * 1.6); g.rotate(pr.spin || 0);
        g.fillStyle = 'rgba(220,248,255,.35)'; circ(g, 0, 0, pr.r);
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, pr.r * (0.4 + i * 0.25), i * 2, i * 2 + 3.6); g.stroke(); }
        break;
      }
      case 'windblade': g.rotate(pr.a); glow('#c8f0ff', 11); g.strokeStyle = 'rgba(235,252,255,.95)'; g.lineWidth = 2.4; g.beginPath(); g.arc(-4, 0, 8, -1.1, 1.1); g.stroke(); break;
      default: g.fillStyle = '#fff'; circ(g, 0, 0, pr.r);
    }
    g.restore();
  },
  drawEffect(g, f) {
    const k = clamp(f.t / f.max, 0, 1);
    switch (f.type) {
      case 'slash': {
        const prog = easeOut(Math.min(1, (1 - k) * 1.7));
        const a0 = f.a - f.arc / 2, a1 = f.a + f.arc / 2;
        let s0, s1; if (f.dir > 0) { s0 = a0; s1 = a0 + (a1 - a0) * prog; } else { s1 = a1; s0 = a1 - (a1 - a0) * prog; }
        g.save(); g.translate(f.x, f.y); g.globalCompositeOperation = 'lighter';
        g.lineCap = 'round';
        g.strokeStyle = rgba(f.color, 0.7 * k); g.lineWidth = f.w; g.beginPath(); g.arc(0, 0, f.range * 0.74, s0, s1); g.stroke();
        g.strokeStyle = `rgba(255,255,255,${0.85 * k})`; g.lineWidth = Math.max(1.2, f.w * 0.28); g.beginPath(); g.arc(0, 0, f.range * 0.9, s0, s1); g.stroke();
        g.restore(); break;
      }
      case 'ring': {
        const r = lerp(f.r0, f.r1, easeOut(1 - k));
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = rgba(f.color, 0.8 * k); g.lineWidth = f.w * k + 1; g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.stroke();
        g.fillStyle = rgba(f.color, 0.1 * k); g.fill(); g.restore(); break;
      }
      case 'flash': { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); gr.addColorStop(0, `rgba(255,240,200,${0.8 * k})`); gr.addColorStop(0.4, rgba(f.color, 0.5 * k)); gr.addColorStop(1, rgba(f.color, 0)); g.fillStyle = gr; g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); g.restore(); break; }
      case 'wave': { g.save(); g.globalAlpha = clamp(1 - f.r / f.maxR, 0.2, 1); g.strokeStyle = rgba(f.color, 0.8); g.lineWidth = 9; g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.stroke(); g.restore(); break; }
      case 'bolt': {
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
        const path = () => { g.beginPath(); g.moveTo(f.pts[0].x, f.pts[0].y); for (let i = 1; i < f.pts.length; i++) { const a = f.pts[i - 1], b = f.pts[i]; for (let s = 1; s <= 5; s++) { const q = s / 5; const j = s < 5 ? rand(-9, 9) : 0; g.lineTo(lerp(a.x, b.x, q) + j, lerp(a.y, b.y, q) + j); } } };
        path(); g.strokeStyle = `rgba(${f.color || '110,180,255'},${0.7 * k})`; g.lineWidth = 6; g.stroke();
        path(); g.strokeStyle = `rgba(240,250,255,${k})`; g.lineWidth = 2; g.stroke();
        g.restore(); break;
      }
      case 'ghost': { g.save(); g.globalAlpha = 0.3 * k; g.translate(f.x, f.y); drawHero(g, f.cls, { t: 0, aim: f.aim, swing: -1, race: f.race, look: f.look, weapon: f.weapon === undefined ? null : f.weapon }); g.restore(); break; }
      case 'spawn': { g.save(); g.translate(f.x, f.y); g.rotate((1 - k) * 6); g.strokeStyle = rgba(f.color, 0.8 * k); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 22 * (1.2 - k * 0.6), 10 * (1.2 - k * 0.6), 0, 0, TAU); g.stroke(); g.restore(); break; }
      case 'fallArrow': { const off = 46 * k; g.save(); g.translate(f.x + off * 0.4, f.y - off); g.strokeStyle = '#e8dfc4'; g.lineWidth = 1.6; ln(g, 0, -12, 0, 0); g.fillStyle = '#c7ccd4'; tri(g, -2.5, 0, 2.5, 0, 0, 5); g.restore(); if (k < 0.2) { g.fillStyle = 'rgba(200,190,160,.5)'; circ(g, f.x, f.y, 3); } break; }
    }
  },
  drawTelegraph(g, tg) {
    const k = 1 - clamp(tg.t / tg.max, 0, 1), pulse = 0.55 + Math.sin(this.realTime * 18) * 0.2;
    g.save();
    if (tg.kind === 'circle') {
      g.fillStyle = `rgba(255,40,20,${0.1 + 0.1 * k})`; circ(g, tg.x, tg.y, tg.r);
      g.fillStyle = `rgba(255,70,30,${0.18 + 0.15 * k})`; circ(g, tg.x, tg.y, tg.r * k);
      g.strokeStyle = `rgba(255,90,50,${pulse})`; g.lineWidth = 2; g.beginPath(); g.arc(tg.x, tg.y, tg.r, 0, TAU); g.stroke();
    } else if (tg.kind === 'cone') {
      g.translate(tg.x, tg.y); g.fillStyle = `rgba(255,40,20,${0.14 + 0.22 * k})`;
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, tg.r, tg.a - tg.arc / 2, tg.a + tg.arc / 2); g.closePath(); g.fill();
    } else if (tg.kind === 'line') {
      g.translate(tg.x, tg.y); g.rotate(tg.a);
      g.fillStyle = `rgba(255,40,20,${0.12 + 0.15 * k})`; g.fillRect(0, -tg.w / 2, tg.len, tg.w);
      g.fillStyle = `rgba(255,80,40,${0.25 + 0.1 * k})`; g.fillRect(0, -tg.w / 2, tg.len * k, tg.w);
    }
    g.restore();
  },
  drawZone(g, z) {
    g.save(); g.strokeStyle = 'rgba(220,240,150,.55)'; g.lineWidth = 2; g.setLineDash([8, 6]); g.lineDashOffset = -this.time * 30;
    g.beginPath(); g.arc(z.x, z.y, z.r, 0, TAU); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(200,230,120,.08)'; g.fill(); g.restore();
  },
  drawMinimap(g, size, big) {
    const D = this.dungeon; if (!D) return;
    if (D.isOpenWorld) { drawWorldMinimap(g, size, this, big); return; }
    const s = size / D.W;
    if (big || D.minimapDirty || this.mmFor !== D || this.mmDirty) {
      const b = big ? document.createElement('canvas') : this.mmBase, bg = b.getContext('2d');
      b.width = size; b.height = size; bg.clearRect(0, 0, size, size);
      for (let y = 0; y < D.H; y++) for (let x = 0; x < D.W; x++) {
        const i = y * D.W + x; if (!D.explored[i]) continue; const t = D.tiles[i];
        bg.fillStyle = isWallTile(t) ? '#3a3028' : t === TILE.DOOR ? (D.locked[i] ? '#c03020' : '#c08040') : t === TILE.OPEN ? '#8a6a40' : '#6e6252';
        bg.fillRect(x * s, y * s, Math.ceil(s), Math.ceil(s));
      }
      if (!big) { D.minimapDirty = false; this.mmFor = D; this.mmDirty = false; }
      g.clearRect(0, 0, size, size); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, size, size); g.drawImage(b, 0, 0);
    } else { g.clearRect(0, 0, size, size); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, size, size); g.drawImage(this.mmBase, 0, 0); }
    const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x / TS * s, y / TS * s, r, 0, TAU); g.fill(); };
    const ds = Math.max(1.6, s * 0.75);
    for (const c of D.chests) if (!c.open && D.explored[D.idx(c.tx, c.ty)]) dot(c.x, c.y, ds, '#ffd24a');
    if (D.stairs && D.explored[D.idx(D.stairs.tx, D.stairs.ty)]) dot(D.stairs.x, D.stairs.y, ds * 1.4, '#5fe0ff');
    if (D.portal) dot(D.portal.x, D.portal.y, ds * 1.6, '#c77dff');
    for (const e of this.enemies) if (!e.dead && (D.isVisibleAt(e.x, e.y) || (e.isBoss && e.awake))) dot(e.x, e.y, e.isBoss ? ds * 2 : ds, e.isBoss ? '#ff9a3a' : '#ff4a3a');
    const p = this.player;
    g.save(); g.translate(p.x / TS * s, p.y / TS * s); g.rotate(p.aim); g.fillStyle = '#ffffff'; g.strokeStyle = '#000'; g.lineWidth = 1;
    const q = Math.max(3, s * 1.4); g.beginPath(); g.moveTo(q * 1.2, 0); g.lineTo(-q * 0.8, -q * 0.8); g.lineTo(-q * 0.4, 0); g.lineTo(-q * 0.8, q * 0.8); g.closePath(); g.fill(); g.stroke();
    g.restore();
  },
  renderBackdrop(dt) {
    const g = this.ctx, W = this.cv.width, H = this.cv.height, dpr = this.dpr, camp = this.state === 'camp';
    g.setTransform(1, 0, 0, 1, 0, 0);
    const gr = g.createRadialGradient(W / 2, H * 0.85, 10, W / 2, H * 0.6, Math.max(W, H) * 0.85);
    gr.addColorStop(0, camp ? '#4a200c' : '#2a140c'); gr.addColorStop(0.4, '#120b09'); gr.addColorStop(1, '#030203');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    const pw = Math.max(40, W * 0.06);
    for (const px of [W * 0.06, W * 0.94 - pw]) { g.fillRect(px, H * 0.12, pw, H); g.fillRect(px - pw * 0.25, H * 0.1, pw * 1.5, pw * 0.4); }
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H * 0.08); g.quadraticCurveTo(W / 2, H * 0.2, 0, H * 0.08); g.closePath(); g.fill();
    if (camp) {
      const fx = W / 2, fy = H * 0.97, fl = 1 + Math.sin(this.realTime * 9) * 0.05 + Math.sin(this.realTime * 23) * 0.03;
      const fg = g.createRadialGradient(fx, fy, 5, fx, fy, H * 0.5 * fl); fg.addColorStop(0, 'rgba(255,150,50,0.35)'); fg.addColorStop(1, 'rgba(255,100,30,0)'); g.fillStyle = fg; g.fillRect(0, 0, W, H);
    }
    if (this.embers.length < 80 && Math.random() < 0.6) this.embers.push({ x: W / 2 + rand(-W * 0.35, W * 0.35), y: H + 10, vx: rand(-15, 15) * dpr, vy: -rand(30, 90) * dpr, t: rand(3, 7), s: rand(1, 2.6) * dpr });
    for (const e of this.embers) {
      e.t -= dt; e.x += (e.vx + Math.sin(this.realTime * 2 + e.y * 0.01) * 12 * dpr) * dt; e.y += e.vy * dt;
      g.fillStyle = `rgba(255,${130 + (e.s * 25 | 0)},40,${clamp(e.t / 2, 0, 1) * 0.85})`; g.fillRect(e.x, e.y, e.s, e.s);
    }
    this.embers = this.embers.filter(e => e.t > 0 && e.y > -10);
  },
};
