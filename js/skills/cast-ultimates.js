/**
 * Execução das 15 Ultimates.
 */
import { TAU, dist, rand } from '../core/utils.js';

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const ultimateSkills = {
  // ---------------------------------------------------------------- Cavaleiro
  sk_relentless(a, src, S) {
    const g = this.g;
    this.addBoon('relentless', { t: S.dur, name: S.name, color: '#ff3a1a', dmgUp: S.dmgUp, dr: S.dr, regen: S.regen, steady: true });
    g.explosionFx(this.x, this.y, 90, '#ff3a1a'); g.sound.play('roar');
  },
  sk_last_bastion(a, src, S) {
    const g = this.g;
    this.addBoon('last_bastion', { t: S.dur, name: S.name, color: '#ffe08a', dr: S.dr, steady: true });
    this.heal(this.maxHp * S.heal);
    g.effects.push({ type: 'pillar', x: this.x, y: this.y, r: 44, t: 0.9, max: 0.9, color: '#ffe08a', light: 1 }, { type: 'ring', x: this.x, y: this.y, r0: 90, r1: 24, t: 0.5, max: 0.5, color: '#ffe08a', w: 12, light: 1 });
    g.sound.play('shield'); g.sound.play('heal');
  },
  sk_blade_judgement(a, src, S) {
    const g = this.g, x = this.x + Math.cos(a) * 95, y = this.y + Math.sin(a) * 95; this.pose(0.5, true);
    g.effects.push({ type: 'glyph', x, y, r: S.r * 0.8, t: 0.6, max: 0.6, color: '#ffd24a', light: 1 }, { type: 'fallTool', tool: 'sword', x, y, t: 0.9, max: 0.9, color: '#ffe9a8', size: 3 });
    g.later(0.45, () => {
      g.effects.push({ type: 'crack', x, y, r: S.r * 0.9, a, t: 1.3, max: 1.3, color: '#ffd24a' }); g.explosionFx(x, y, S.r, '#ffd24a');
      g.dust(x, y, 40, '#a0906a'); g.sound.play('quake'); g.sound.play('explode'); g.shake(18);
      this.ultimateArea(x, y, S.r, S.mult, { knock: 380, stun: 0.8, color: '#ffe9a8' });
    });
  },
  sk_colossal_charge(a, src, S) {
    const g = this.g;
    this.dash = { t: 0.62, a, speed: 820, hit: new Set(), mult: S.mult, width: 34, big: true }; this.iframes = Math.max(this.iframes, 0.68);
    g.sound.play('horn'); g.sound.play('dash'); g.shake(8);
  },
  sk_guardian_wrath(a, src, S) {
    const g = this.g; this.pose(0.34, true);
    this.addBoon('guardian_wrath', { t: S.dur, name: S.name, color: '#8fc8ff', dr: S.dr, steady: true });
    for (let k = 0; k < 3; k++) g.later(k * 0.1, () => g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 12, r1: S.r - k * 40, t: 0.5, max: 0.5, color: '#8fc8ff', w: 16 - k * 4, light: 1 }));
    g.sound.play('shield'); g.sound.play('thunder'); g.shake(14);
    this.ultimateArea(this.x, this.y, S.r, S.mult, { stun: S.stun, knock: 260, color: '#cfe6ff' });
  },
  // Ultimates atingem mais alvos que as habilidades comuns, mas também têm limite
  ultimateArea(x, y, r, mult, o) { return this.g.areaHit(x, y, r, mult, Object.assign({ max: 24 }, o)); },
  // ---------------------------------------------------------------- Mago
  sk_drain_circle(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.24, true);
    g.addField({ type: 'drain', x: p.x, y: p.y, t: S.dur, r: S.r, S, light: S.r }); g.sound.play('totem'); g.sound.play('soul');
  },
  sk_meteor_rain(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.24, true);
    g.addField({ type: 'meteors', x: p.x, y: p.y, t: S.dur + 0.6, r: S.r, S, left: S.count, light: S.r }); g.sound.play('meteor');
  },
  sk_arcane_collapse(a, src, S) {
    const g = this.g;
    g.addField({ type: 'collapse', top: true, x: this.x, y: this.y, t: 0.75, r: S.r, S, light: S.r }); g.sound.play('gravity');
  },
  sk_dimensional_abyss(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.24, true);
    g.addField({ type: 'abyss', x: p.x, y: p.y, t: S.dur, r: S.r, S, light: S.r }); g.sound.play('gravity'); g.sound.play('thunder');
  },
  sk_elemental_avatar(a, src, S) {
    const g = this.g;
    this.addBoon('elemental_avatar', { t: S.dur, name: S.name, color: '#c8a8ff', dmgUp: S.dmgUp, element: 0 });
    for (const [i, c] of ['#ff7a2a', '#7fd8ff', '#ffe04a'].entries()) g.later(i * 0.12, () => g.explosionFx(this.x, this.y, 60 + i * 25, c));
    g.sound.play('thunder'); g.sound.play('fire'); g.sound.play('ice');
  },
  // ---------------------------------------------------------------- Arqueiro
  sk_arrow_storm(a, src, S) {
    const g = this.g;
    for (let w = 0; w < S.waves; w++) g.later(w * S.dur / S.waves, () => {
      if (this.dead) return; const off = w * 0.11; this.pose(0.16);
      for (let i = 0; i < S.arrows; i++) this.skillShot(off + i / S.arrows * TAU, S, { speed: 640, r: 5, kind: 'storm', life: 0.65, fx: { color: '#c9e27a', noEcho: true } });
      g.sound.play('arrow');
    });
    g.sound.play('wind');
  },
  sk_extermination_rain(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.24, true);
    g.addField({ type: 'rainfall', look: 'arrow', color: '#ffd24a', x: p.x, y: p.y, t: S.dur, r: S.r, S, drops: 28, max: 24, shake: 2, light: S.r }); g.sound.play('horn'); g.sound.play('arrow');
  },
  sk_horizon_shot(a, src, S) {
    const g = this.g;
    g.effects.push({ type: 'beam', x: this.x, y: this.y - 4, a, len: 900, t: 0.6, max: 0.6, color: '#ffe9a8', r: 160, light: 1 });
    this.skillShot(a, S, { speed: 1500, r: 22, kind: 'horizon', life: 0.9, pierce: 99, fx: { knock: 300, color: '#ffe9a8', trail: '#ffd24a' } });
    g.sound.play('crit'); g.sound.play('thunder'); g.shake(14); this.pose(0.3, true); this.kb.x -= Math.cos(a) * 180; this.kb.y -= Math.sin(a) * 180;
  },
  sk_phantom_hunter(a, src, S) {
    const g = this.g;
    this.addBoon('phantom_hunter', { t: S.dur, name: S.name, color: '#8fb8ff', echo: S.echo, copies: S.copies });
    for (let k = 0; k < S.copies; k++) { const o = this.phantomSpot(k, S.copies); g.spawnFx(o.x, o.y, '#8fb8ff'); }
    g.sound.play('soul'); g.sound.play('summon');
  },
  phantomSpot(k, n) { const an = this.aim + Math.PI / 2 + (k + 0.5 - n / 2) * Math.PI / Math.max(1, n - 1 || 1); return { x: this.x + Math.cos(an) * 34, y: this.y + Math.sin(an) * 26 }; },
  // as cópias repetem cada disparo do herói, mirando no mesmo ponto
  echoShot(o) {
    const g = this.g, b = this.boon('phantom_hunter'); if (!b) return;
    const D = g.dungeon, tx = this.x + Math.cos(o.a) * 320, ty = this.y + Math.sin(o.a) * 320;
    for (let k = 0; k < b.copies; k++) {
      const s = this.phantomSpot(k, b.copies); if (D.solidAt(s.x, s.y)) continue;
      g.shoot(Object.assign({}, o, { x: s.x, y: s.y - 2, a: Math.atan2(ty - s.y, tx - s.x), dmg: o.dmg * b.echo, burn: (o.burn || 0) * b.echo, fx: Object.assign({}, o.fx, { noEcho: true, ghost: true }) }));
    }
  },
  sk_perfect_execution(a, src, S) {
    const g = this.g, D = g.dungeon;
    const list = g.enemies.filter(e => !e.dead && e.alpha >= 0.3 && dist(this.x, this.y, e.x, e.y) < S.range && D.isVisibleAt(e.x, e.y) && D.los(this.x, this.y, e.x, e.y))
      .sort((p, q) => dist(this.x, this.y, p.x, p.y) - dist(this.x, this.y, q.x, q.y)).slice(0, S.max);
    if (!list.length) { g.toast('Nenhum alvo ao alcance', 'warn'); g.sound.play('error'); return false; }
    for (const e of list) { e.st.mark = Math.max(e.st.mark, 3); g.effects.push({ type: 'target', e, x: e.x, y: e.y, t: 1.4, max: 1.4, color: '#ffd24a' }); }
    // uma flecha por marca; com poucos alvos, até 2 flechas em cada um
    const shots = Math.min(S.max, list.length * 2);
    for (let i = 0; i < shots; i++) g.later(0.45 + i * 0.09, () => {
      if (this.dead) return; const e = list[i % list.length].dead ? list.find(q => !q.dead) : list[i % list.length]; if (!e) return;
      const an = Math.atan2(e.y - this.y, e.x - this.x); this.aim = an; this.aimHold = 0.3; this.pose(0.09);
      this.skillShot(an + rand(-0.15, 0.15), S, { speed: 900, r: 7, kind: 'snipe', life: 1, fx: { homing: 16, target: e, color: '#ffd24a' } }); g.sound.play('arrow'); g.shake(3);
    });
  },
};
