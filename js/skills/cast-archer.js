/**
 * Execução das habilidades das cinco raças para o Arqueiro (projéteis, armadilhas e áreas à distância).
 */
import { TAU, rand } from '../core/utils.js';

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const archerSkills = {
  // ---------------------------------------------------------------- Troll
  sk_brutal_arrow(a, src, S) {
    this.skillShot(a, S, { speed: 640, r: 12, kind: 'brutal', life: 1, pierce: 99, fx: { knock: 340, color: '#a8d67a', trail: '#8fd06a' } });
    this.g.sound.play('arrow'); this.g.sound.play('heavy'); this.g.shake(5); this.pose(0.24, true);
  },
  sk_thorn_rain(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.2);
    g.addField({ type: 'rainfall', look: 'thorn', color: '#8fd06a', x: p.x, y: p.y, t: S.dur, r: S.r, S, slow: 1.2, drops: 7 }); g.sound.play('arrow');
  },
  sk_wild_hunt(a, src, S) {
    const g = this.g;
    this.addBoon('wild_hunt', { t: S.dur, name: S.name, color: '#8fd06a', dmgUp: S.dmgUp, aspdUp: S.aspdUp });
    g.effects.push({ type: 'claws', x: this.x, y: this.y - 8, t: 0.6, max: 0.6, color: '#a8ff6a' }, { type: 'ring', x: this.x, y: this.y, r0: 10, r1: 60, t: 0.4, max: 0.4, color: '#8fd06a', w: 6, light: 1 });
    g.sound.play('roar');
  },
  // ---------------------------------------------------------------- Ogro
  sk_crusher_shot(a, src, S) {
    const g = this.g;
    this.skillShot(a, S, { speed: 560, r: 11, kind: 'boulder', life: 1, explode: S.r, fx: { knock: 420, stun: S.stun, color: '#c8a878', trail: '#a08a68', sound: 'quake' } });
    g.sound.play('heavy'); g.shake(4); this.pose(0.24, true);
  },
  sk_colossal_trap(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.2);
    g.limitFields('trap', S.max - 1);
    g.addField({ type: 'trap', x: p.x, y: p.y, t: S.dur, r: S.r, S, arm: 0.5 }); g.dust(p.x, p.y, 8, '#8a7a5a'); g.sound.play('chains');
  },
  sk_demolisher(a, src, S) {
    const g = this.g;
    this.skillShot(a, S, { speed: 500, r: 9, kind: 'bomb', life: 0.95, explode: S.r, burn: 0, fx: { knock: 240, color: '#ff8a2a', trail: '#ffb04a' } });
    g.sound.play('fire'); g.sound.play('arrow'); g.shake(4); this.pose(0.22, true);
  },
  // ---------------------------------------------------------------- Elfo
  sk_soul_arrow(a, src, S) {
    const g = this.g;
    this.skillShot(a, S, { speed: 820, r: 8, kind: 'soul', life: 1, pierce: 99, fx: { color: '#7dffca', trail: '#5affc8', necro: S.necro } });
    g.sound.play('arrow'); g.sound.play('soul'); this.pose(0.2);
  },
  sk_ghost_step(a, src, S) {
    const g = this.g, D = g.dungeon, m = g.input.moveVec(), an = m.x || m.y ? Math.atan2(m.y, m.x) : a, r = Math.min(this.r, 13);
    const from = { x: this.x, y: this.y }; let x = this.x, y = this.y;
    for (let d = 8; d <= S.range; d += 8) { const nx = from.x + Math.cos(an) * d, ny = from.y + Math.sin(an) * d; if (D.collides(nx, ny, r)) break; if (!(D.isLavaAt && D.isLavaAt(nx, ny))) { x = nx; y = ny; } }
    if (Math.hypot(x - from.x, y - from.y) < 24) { g.toast('Sem espaço para o Passo Fantasma', 'warn'); g.sound.play('error'); return false; }
    this.x = x; this.y = y; this.iframes = Math.max(this.iframes, 0.3); g.fovDirty = true;
    g.addField({ type: 'afterimage', stand: true, x: from.x, y: from.y, t: 0.9, S, aim: this.aim, light: 60 });
    g.effects.push({ type: 'stream', from: { x: from.x, y: from.y }, to: this, t: 0.35, max: 0.35, color: '#7dffca' }); g.sound.play('teleport'); g.sound.play('soul');
  },
  sk_spirit_rain(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.2);
    g.addField({ type: 'rainfall', look: 'spirit', color: '#5affc8', x: p.x, y: p.y, t: S.dur, r: S.r, S, drops: 7, light: S.r }); g.sound.play('soul');
  },
  // ---------------------------------------------------------------- Anão
  sk_piercing_bolt(a, src, S) {
    this.skillShot(a, S, { speed: 1150, r: 6, kind: 'steelbolt', life: 0.8, pierce: 99, fx: { knock: 90, color: '#ffd28a', trail: '#c7ccd4' } });
    this.g.sound.play('arrow'); this.g.sound.play('anvil'); this.g.shake(3); this.pose(0.18);
  },
  sk_rune_mine(a, src, S) {
    const g = this.g; g.limitFields('mine', S.max - 1);
    g.addField({ type: 'mine', x: this.x, y: this.y + 4, t: S.dur, r: S.r, S, arm: 0.6, light: 40 }); g.sound.play('anvil');
  },
  sk_turret(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, 60); g.limitFields('turret', 0);
    g.addField({ type: 'turret', stand: true, x: p.x, y: p.y, t: S.dur, S, tick: 0.5, a, light: 50 }); g.dust(p.x, p.y, 10, '#8a8274'); g.sparks(p.x, p.y, '#ffd24a', 12); g.sound.play('anvil');
  },
  // ---------------------------------------------------------------- Viking
  sk_hunter_arrow(a, src, S) {
    this.skillShot(a, S, { speed: 980, r: 7, kind: 'hunter', life: 0.85, mark: S.mark, fx: { color: '#ff5a3a', trail: '#ff8a5a', onHit: e => this.g.effects.push({ type: 'target', e, x: e.x, y: e.y, t: 0.8, max: 0.8, color: '#ff5a3a' }) } });
    this.g.sound.play('arrow'); this.g.sound.play('horn'); this.pose(0.2);
  },
  sk_nordic_harpoon(a, src, S) {
    const g = this.g;
    this.skillShot(a, S, { speed: 760, r: 9, kind: 'harpoon', life: 0.62, fx: { knock: 0, slow: S.slow, color: '#c7ccd4', rope: true, onHit: e => {
      g.effects.push({ type: 'rope', from: this, to: e, t: 0.45, max: 0.45 }); g.sound.play('chains');
      if (e.isBoss) { g.addText(e.x, e.y - 40, 'Pesado demais', '#d9cfb4', 12); return; }
      const d = Math.hypot(this.x - e.x, this.y - e.y) || 1, k = (d - this.r - e.r - 10) / d; g.pullEnemy(e, e.x + (this.x - e.x) * k, e.y + (this.y - e.y) * k, 2600);
    } } });
    g.sound.play('heavy'); g.sound.play('arrow'); this.pose(0.22, true);
  },
  sk_raven_rain(a, src, S) {
    const g = this.g; this.pose(0.24); g.sound.play('raven');
    for (let i = 0; i < S.count; i++) g.later(i * 0.07, () => {
      const an = a + (i - (S.count - 1) / 2) * 0.32 + rand(-0.1, 0.1);
      this.skillShot(an, S, { x: this.x, y: this.y - 14, speed: 330, r: 7, kind: 'raven', life: 2.2, fx: { homing: 7, seek: 420, color: '#8f9ac8', trail: '#3a3f5a', phase: i / S.count * TAU, noEcho: true } });
    });
  },
};
