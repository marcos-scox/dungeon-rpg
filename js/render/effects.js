/**
 * Efeitos visuais: partículas, textos flutuantes, avisos de ataque, zonas e tremor de tela.
 */
import { TAU, chance, dist, rand } from '../core/utils.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const effectMethods = {
  updateEffects(dt) {
    const p = this.player;
    for (const f of this.effects) {
      f.t -= dt;
      if (f.type === 'wave') {
        f.r += f.speed * dt;
        if (!f.hit && !p.dead && Math.abs(dist(p.x, p.y, f.x, f.y) - f.r) < 14 + p.r * 0.5 && !(p.iframes > 0 && (p.dodge || p.dash))) {
          if (this.damagePlayer(f.dmg, f.src || { name: 'Onda de Choque' }, { knock: 220, ang: Math.atan2(p.y - f.y, p.x - f.x) })) f.hit = true;
        }
        if (f.r > f.maxR) f.t = 0;
      }
    }
    if (this.effects.some(f => f.t <= 0)) this.effects = this.effects.filter(f => f.t > 0);
  },
  telegraph(o) { o.max = o.t; this.telegraphs.push(o); },
  updateTelegraphs(dt) {
    for (const t of this.telegraphs) {
      if (t.done) continue;
      if (t.follow) {
        const f = t.follow;
        if (f.dead || (t.wind && f.windT <= 0 && !(f.chargeWind > 0))) { t.done = true; continue; }
        t.x = f.x; t.y = f.y;
      }
      t.t -= dt; if (t.t <= 0) { t.done = true; if (t.onEnd) t.onEnd(); }
    }
    if (this.telegraphs.some(t => t.done)) this.telegraphs = this.telegraphs.filter(t => !t.done);
  },
  updateZones(dt) {
    const p = this.player;
    for (const z of this.zones) {
      z.t -= dt; z.tick -= dt;
      if (z.tick <= 0) {
        z.tick = 0.25;
        for (let i = 0; i < 6; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * z.r; this.effects.push({ type: 'fallArrow', x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, t: 0.22, max: 0.22 }); }
        for (const e of this.enemies) if (!e.dead && dist(e.x, e.y, z.x, z.y) < z.r + e.r) { const r = p.rollDmg(0.75); this.hitEnemy(e, r.dmg, { crit: r.crit }); }
        this.sound.play('arrow');
      }
    }
    if (this.zones.some(z => z.t <= 0)) this.zones = this.zones.filter(z => z.t > 0);
  },
  particle(x, y, vx, vy, life, size, color, grav) { if (this.particles.length > 750) return; this.particles.push({ x, y, vx, vy, t: life, max: life, s: size, c: color, gr: grav || 0 }); },
  updateParticles(dt) {
    const f = Math.max(0, 1 - dt * 3);
    for (const q of this.particles) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.gr * dt; q.vx *= f; q.vy *= f; }
    if (this.particles.length) this.particles = this.particles.filter(q => q.t > 0);
    for (const t of this.texts) { t.t -= dt; t.y += t.vy * dt; t.vy *= Math.max(0, 1 - dt * 2.5); }
    if (this.texts.length) this.texts = this.texts.filter(t => t.t > 0);
  },
  addText(x, y, txt, col, size, crit) { if (this.texts.length > 80) this.texts.shift(); this.texts.push({ x: x + rand(-7, 7), y, txt: String(txt), c: col, s: size || 13, t: 0.95, max: 0.95, vy: -48, crit: !!crit }); },
  sparks(x, y, col, n) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(40, 140); this.particle(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.15, 0.35), rand(1.5, 2.5), col); } },
  blood(x, y, col, n) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(30, 150); this.particle(x, y, Math.cos(a) * s, Math.sin(a) * s - 30, rand(0.3, 0.7), rand(1.5, 3.5), col, 220); } },
  dust(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(60, 220); this.particle(x + Math.cos(a) * 10, y + Math.sin(a) * 10, Math.cos(a) * s, Math.sin(a) * s * 0.6, rand(0.4, 0.9), rand(3, 6), col || '#8a7a6a'); } },
  spawnFx(x, y, col) { this.effects.push({ type: 'spawn', x, y, t: 0.6, max: 0.6, color: col }); for (let i = 0; i < 14; i++) { const a = rand(0, TAU); this.particle(x + Math.cos(a) * 18, y + Math.sin(a) * 18, -Math.cos(a) * 40, -Math.sin(a) * 40 - 20, 0.5, 3, col); } },
  explosionFx(x, y, r, col) {
    this.effects.push({ type: 'ring', x, y, r0: r * 0.2, r1: r, t: 0.35, max: 0.35, color: col, w: 10, light: 1 });
    this.effects.push({ type: 'flash', x, y, r, t: 0.25, max: 0.25, color: col, light: 1 });
    for (let i = 0; i < 26; i++) { const a = rand(0, TAU), s = rand(60, 260); this.particle(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.3, 0.7), rand(2, 5), chance(0.5) ? col : '#ffd24a'); }
  },
  shake(n) { this.shakeA = Math.min(18, Math.max(this.shakeA, n)); },
};
