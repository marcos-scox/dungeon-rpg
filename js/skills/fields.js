/**
 * Criações do herói no mapa: totem, golem, torreta, espírito, armadilhas, círculos, tempestades e ações com atraso.
 */
import { TAU, chance, dist, lerp, rand } from '../core/utils.js';

const MAX_FIELDS = 60;

const tickEvery = (f, dt, every, fn) => { f.tick -= dt; let n = 0; while (f.tick <= 0 && n++ < 4) { f.tick += every; fn(); } };
const inside = (f, a, m) => (a.x - f.x) ** 2 + (a.y - f.y) ** 2 < (f.r + (m || 0)) ** 2;

// comportamento de cada tipo: (g = jogo, f = criação, dt, p = herói). f.t zera quando ela termina.
const FIELD_UPDATE = {
  timer(g, f) { if (f.t <= 0) f.fn(); },
  // ---------------------------------------------------------------- áreas contínuas
  totem(g, f, dt, p) {
    tickEvery(f, dt, f.S.tick, () => {
      const { hits, total } = g.areaHit(f.x, f.y, f.r, f.S.mult, { color: '#ff9a9a', max: 8 });
      for (const e of hits) g.effects.push({ type: 'stream', from: { x: e.x, y: e.y - 6 }, to: { x: f.x, y: f.y - 22 }, t: 0.35, max: 0.35, color: '#ff4a4a' });
      if (total > 0 && !p.dead) { p.heal(Math.min(total * f.S.heal, p.maxHp * f.S.healCap)); g.effects.push({ type: 'stream', from: { x: f.x, y: f.y - 22 }, to: p, t: 0.35, max: 0.35, color: '#6dff7a' }); }
    });
  },
  rainfall(g, f, dt) {
    if (f.shake) g.shake(f.shake);
    tickEvery(f, dt, f.S.tick, () => {
      for (let i = 0; i < f.drops; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * f.r; g.effects.push({ type: 'fall', look: f.look, x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, t: 0.24, max: 0.24, color: f.color }); }
      g.areaHit(f.x, f.y, f.r, f.S.mult, { slow: f.slow, color: f.color, max: f.max }); g.sound.play('arrow');
    });
  },
  storm(g, f, dt) {
    tickEvery(f, dt, f.S.tick, () => {
      const { hits } = g.areaHit(f.x, f.y, f.r, f.S.mult, { stun: 0.15, color: '#bfe2ff' });
      const spots = hits.slice(0, 3); while (spots.length < 2) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * f.r; spots.push({ x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r }); }
      for (const s of spots) g.effects.push({ type: 'skybolt', x: s.x, y: s.y, r: 60, t: 0.22, max: 0.22, color: '170,210,255', light: 1 });
      g.sound.play('zap'); g.shake(2);
    });
  },
  drain(g, f, dt, p) {
    tickEvery(f, dt, f.S.tick, () => {
      const { hits, total } = g.areaHit(f.x, f.y, f.r, f.S.mult, { color: '#ff9ab0', max: 24 });
      for (const e of hits.slice(0, 8)) g.effects.push({ type: 'stream', from: { x: e.x, y: e.y - 6 }, to: p, t: 0.5, max: 0.5, color: '#ff4a7a' });
      if (total > 0 && !p.dead) p.heal(Math.min(total * f.S.heal, p.maxHp * f.S.healCap));
    });
  },
  meteors(g, f, dt) {
    f.next = (f.next || 0) - dt;
    if (f.left > 0 && f.next <= 0) {
      f.left--; f.next = f.S.dur / f.S.count;
      // metade dos meteoros procura um inimigo dentro da área; o resto cai ao acaso
      const near = g.enemiesIn(f.x, f.y, f.r), e = near.length && f.left % 2 ? near[f.left % near.length] : null, a = rand(0, TAU), r = Math.sqrt(Math.random()) * f.r;
      const x = e ? e.x : f.x + Math.cos(a) * r, y = e ? e.y : f.y + Math.sin(a) * r;
      g.effects.push({ type: 'meteor', x, y, r: f.S.blast, t: 0.5, max: 0.5, color: '#ff7a2a' });
      g.later(0.5, () => { g.explosionFx(x, y, f.S.blast, '#ff7a2a'); g.sound.play('explode'); g.shake(6); g.areaHit(x, y, f.S.blast, f.S.mult, { burn: 0.1, knock: 120 }); });
    }
  },
  gravity(g, f, dt) {
    const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
    if (!g.dungeon.solidAt(nx, ny)) { f.x = nx; f.y = ny; }
    f.vx *= 1 - dt * 0.6; f.vy *= 1 - dt * 0.6;
    for (const e of g.enemiesIn(f.x, f.y, f.r)) g.pullEnemy(e, f.x, f.y, 150);
    if (Math.random() < dt * 40) { const a = rand(0, TAU); g.particle(f.x + Math.cos(a) * f.r * 0.8, f.y + Math.sin(a) * f.r * 0.8, -Math.cos(a) * 180, -Math.sin(a) * 180, 0.5, 3, '#b48cff'); }
    tickEvery(f, dt, f.S.tick, () => g.areaHit(f.x, f.y, f.r * 0.6, f.S.mult, { color: '#d2b8ff' }));
    if (f.t <= 0) { g.explosionFx(f.x, f.y, f.r * 0.75, '#9a6aff'); g.sound.play('explode'); g.shake(6); g.areaHit(f.x, f.y, f.r * 0.75, f.S.burst, { knock: 120, color: '#d2b8ff' }); }
  },
  abyss(g, f, dt) {
    for (const e of g.enemiesIn(f.x, f.y, f.r, 24)) g.pullEnemy(e, f.x, f.y, 190);
    if (Math.random() < dt * 60) { const a = rand(0, TAU); g.particle(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, -Math.cos(a) * 240 - Math.sin(a) * 90, -Math.sin(a) * 240 + Math.cos(a) * 90, 0.6, 3.5, chance(0.5) ? '#c77dff' : '#5a2aa0'); }
    tickEvery(f, dt, f.S.tick, () => { g.areaHit(f.x, f.y, f.r * 0.7, f.S.mult, { color: '#d9a8ff', max: 24, slow: 0.6 }); g.shake(3); });
  },
  collapse(g, f, dt, p) {
    f.x = p.x; f.y = p.y;
    if (Math.random() < dt * 90) { const a = rand(0, TAU); g.particle(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, -Math.cos(a) * 420, -Math.sin(a) * 420, 0.5, 4, '#b48cff'); }
    if (f.t <= 0 && !p.dead) {
      g.explosionFx(f.x, f.y, f.r, '#b48cff'); g.effects.push({ type: 'arcs', x: f.x, y: f.y, r: f.r, t: 0.5, max: 0.5, color: '190,150,255' });
      g.sound.play('explode'); g.sound.play('quake'); g.shake(18); p.ultimateArea(f.x, f.y, f.r, f.S.mult, { stun: f.S.stun, knock: 340, color: '#e0d0ff' });
    }
  },
  forge(g, f, dt, p) {
    if (!p.dead && inside(f, p)) p.addBoon('arcane_forge', { t: 0.25, name: 'Forja Arcana', color: '#ff9a3a', dmgUp: f.S.dmgUp, dr: f.S.dr, quiet: true });
    tickEvery(f, dt, 0.25, () => { for (const e of g.enemiesIn(f.x, f.y, f.r)) { e.st.slow = Math.max(e.st.slow, 0.5 * (e.isBoss ? 0.5 : 1)); e.st.weak = Math.max(e.st.weak || 0, 0.6); } });
    if (Math.random() < dt * 24) { const a = rand(0, TAU), r = Math.random() * f.r; g.particle(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 0, rand(-60, -25), 0.7, 2.5, chance(0.5) ? '#ffb24a' : '#ff7a2a'); }
  },
  // ---------------------------------------------------------------- armadilhas e runas no chão
  trap(g, f, dt) {
    if ((f.arm -= dt) > 0) return;
    const e = g.enemiesIn(f.x, f.y, 24, 1)[0]; if (!e) return;
    f.t = 0; g.effects.push({ type: 'jaws', x: f.x, y: f.y, t: 0.7, max: 0.7, r: 34 }, { type: 'ring', x: f.x, y: f.y, r0: 10, r1: f.r, t: 0.3, max: 0.3, color: '#c7ccd4', w: 8, light: 1 });
    g.sound.play('chains'); g.sound.play('heavy'); g.shake(7); g.areaHit(f.x, f.y, f.r, f.S.mult, { stun: f.S.stun });
  },
  mine(g, f, dt) {
    if ((f.arm -= dt) > 0) return;
    if (!g.enemiesIn(f.x, f.y, 34, 1).length) return;
    f.t = 0; g.detonateRune(f, '#ffae3a');
  },
  runeBomb(g, f, dt) {
    if ((f.arm -= dt) > 0) return;
    if (f.t <= 0 || g.enemiesIn(f.x, f.y, 26, 1).length) { f.t = 0; g.detonateRune(f, '#ff8a3a'); }
  },
  afterimage(g, f) {
    if (f.t > 0) return;
    g.explosionFx(f.x, f.y, f.S.r, '#5affc8'); g.sound.play('soul'); g.shake(4); g.areaHit(f.x, f.y, f.S.r, f.S.mult, { knock: 140, color: '#9affd8' });
  },
  prison(g, f) { if (f.target.dead || f.target.st.stun <= 0) f.t = 0; else { f.x = f.target.x; f.y = f.target.y; } if (f.t <= 0) g.dust(f.x, f.y, 6, '#8a7a5a'); },
  soulLink(g, f, dt, p) {
    f.link.t = f.t; f.x = p.x; f.y = p.y; const alive = f.link.targets.filter(e => !e.dead);
    if (alive.length < 2) f.t = 0;
    if (f.t <= 0) for (const e of f.link.targets) if (e.soulLink === f.link) e.soulLink = null;
  },
  // ---------------------------------------------------------------- aliados
  spirit(g, f, dt, p) {
    f.age = (f.age || 0) + dt;
    const e = g.nearestEnemy(p.x, p.y, f.S.range + 60);
    if (f.lunge) {   // ataque: atravessa o alvo e volta
      f.lunge.t -= dt; const L = f.lunge, k = Math.min(1, dt * 14); f.x = lerp(f.x, L.e.x, k); f.y = lerp(f.y, L.e.y - 10, k);
      if (L.t <= 0) { f.lunge = null; if (!L.e.dead) { const r = p.rollDmg(f.S.mult); g.hitEnemy(L.e, r.dmg, { crit: r.crit, color: '#c8a8ff' }); g.effects.push({ type: 'wisp', x: L.e.x, y: L.e.y - 10, t: 0.5, max: 0.5, color: '#a87aff' }); } }
      return;
    }
    const an = f.age * 1.8, k = Math.min(1, dt * 5); f.x = lerp(f.x, p.x + Math.cos(an) * 32, k); f.y = lerp(f.y, p.y - 16 + Math.sin(an) * 14, k);
    f.tick -= dt; if (e && f.tick <= 0) { f.tick = f.S.tick; f.lunge = { e, t: 0.22 }; g.sound.play('soul'); }
  },
  golem(g, f, dt, p) {
    f.anim = (f.anim || 0) + dt; f.punch = Math.max(0, (f.punch || 0) - dt); f.tick -= dt;
    const e = g.nearestEnemy(f.x, f.y, f.S.range), far = dist(f.x, f.y, p.x, p.y) > 300, goal = !far && e ? e : p, d = dist(f.x, f.y, goal.x, goal.y), stop = goal === p ? 46 : goal.r + 24;
    if (dist(f.x, f.y, p.x, p.y) > 560) { const s = g.findSpotAround(p.x, p.y, 12); if (s) { f.x = s.x; f.y = s.y; g.dust(f.x, f.y, 10, '#8a8274'); } }
    f.moving = d > stop;
    if (f.moving) { const a = Math.atan2(goal.y - f.y, goal.x - f.x); g.move(f, Math.cos(a) * 135 * dt, Math.sin(a) * 135 * dt); f.face = Math.cos(a) < 0 ? -1 : 1; }
    else if (goal !== p && f.tick <= 0) {
      f.tick = f.S.tick; f.punch = 0.3; f.face = goal.x < f.x ? -1 : 1;
      g.sound.play('heavy'); g.shake(3); g.effects.push({ type: 'ring', x: goal.x, y: goal.y, r0: 6, r1: 42, t: 0.25, max: 0.25, color: '#ffae3a', w: 7, light: 1 });
      g.areaHit(goal.x, goal.y, 40, f.S.mult, { stun: 0.35, max: 4 });
    }
    if (f.t <= 0) g.dust(f.x, f.y, 24, '#8a8274');
  },
  turret(g, f, dt, p) {
    f.recoil = Math.max(0, (f.recoil || 0) - dt * 6); f.tick -= dt;
    const e = g.nearestEnemy(f.x, f.y, f.S.range);
    if (e) f.a = Math.atan2(e.y - f.y, e.x - f.x);
    if (e && f.tick <= 0) {
      f.tick = f.S.tick; f.recoil = 1; const r = p.rollDmg(f.S.mult);
      g.shoot({ x: f.x + Math.cos(f.a) * 16, y: f.y - 8 + Math.sin(f.a) * 16, a: f.a, speed: 760, r: 4, dmg: r.dmg, crit: r.crit, owner: 'p', kind: 'steelbolt', life: 0.6, fx: { noEcho: true, color: '#ffd28a' } }); g.sound.play('arrow');
    }
    if (f.t <= 0) { g.sparks(f.x, f.y - 6, '#ffd24a', 14); g.dust(f.x, f.y, 10, '#6a5a4a'); }
  },
};

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const fieldMethods = {
  // o: type, x, y, t (duração), r, S (dados da habilidade), stand (desenhado em ordem de profundidade), top (acima das criaturas), light
  addField(o) {
    const f = Object.assign({ tick: 0, r: 0 }, o, { max: o.t }), game = this;
    if (f.stand) f.draw = g => game.drawField(g, f);
    if (this.fields.length >= MAX_FIELDS) { const i = this.fields.findIndex(q => q.type !== 'timer'); if (i >= 0) this.fields.splice(i, 1); }
    this.fields.push(f); return f;
  },
  // executa fn depois de t segundos de jogo (respeita a pausa e é descartado ao trocar de mapa)
  later(t, fn) { if (t <= 0) fn(); else this.addField({ type: 'timer', x: 0, y: 0, t, fn }); },
  // mantém no máximo "keep" criações do mesmo tipo, removendo as mais antigas
  limitFields(type, keep) { const same = this.fields.filter(f => f.type === type); for (const f of same.slice(0, Math.max(0, same.length - keep))) f.gone = true; if (same.length > keep) this.fields = this.fields.filter(f => !f.gone); },
  updateFields(dt) {
    const p = this.player, list = this.fields;
    for (const f of list) { if (f.gone) continue; f.t -= dt; FIELD_UPDATE[f.type](this, f, dt, p); if (this.fields !== list && this.state !== 'play') return; }
    if (this.fields.some(f => f.t <= 0 || f.gone)) this.fields = this.fields.filter(f => f.t > 0 && !f.gone);
  },
  detonateRune(f, color) {
    this.explosionFx(f.x, f.y, f.r, color); this.effects.push({ type: 'glyph', x: f.x, y: f.y, r: f.r * 0.8, t: 0.4, max: 0.4, color, light: 1 });
    this.sound.play('rune'); this.sound.play('explode'); this.shake(6); this.areaHit(f.x, f.y, f.r, f.S.mult, { knock: 200, color: '#ffd28a' });
  },
  // Golem de Pedra por perto: fração do dano que ele tira do herói
  golemGuard() { const p = this.player, f = this.fields.find(q => q.type === 'golem' && q.t > 0 && dist(q.x, q.y, p.x, p.y) < 130); return f ? f.S.share : 0; },
};
