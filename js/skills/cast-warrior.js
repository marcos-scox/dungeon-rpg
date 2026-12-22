/**
 * Execução das habilidades das cinco raças para o Cavaleiro (corpo a corpo).
 */
import { TAU, dist, rand } from '../core/utils.js';

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const warriorSkills = {
  // ---------------------------------------------------------------- Troll
  sk_seismic_fist(a, src, S) {
    const g = this.g, x = this.x + Math.cos(a) * S.reach, y = this.y + Math.sin(a) * S.reach;
    this.pose(0.3, true);
    g.effects.push({ type: 'crack', x, y, r: S.r, a, t: 0.9, max: 0.9, color: '#8fd06a' }, { type: 'ring', x, y, r0: 8, r1: S.r, t: 0.35, max: 0.35, color: '#a8d67a', w: 12, light: 1 });
    g.dust(x, y, 26, '#7a8a5a'); g.sound.play('quake'); g.sound.play('heavy'); g.shake(9);
    g.areaHit(x, y, S.r, S.mult, { knock: 260, ang: a });
  },
  sk_war_scar(a, src, S) {
    const g = this.g;
    this.addBoon('war_scar', { t: S.dur, name: S.name, color: '#c8482f', dr: S.dr, dmgUp: S.dmgUp });
    g.effects.push({ type: 'scars', x: this.x, y: this.y - 6, t: 0.6, max: 0.6, color: '#ff5a3a', light: 1, r: 60 });
    g.blood(this.x, this.y - 8, '#8fd06a', 14); g.sound.play('roar');
  },
  sk_regen_impact(a, src, S) {
    const g = this.g; this.pose(0.3, true);
    g.effects.push({ type: 'slash', x: this.x, y: this.y - 2, a, range: S.range, arc: 2.6, t: 0.3, max: 0.3, dir: this.swingDir, color: '#6dff7a', w: 16 });
    g.sound.play('heavy'); g.shake(6);
    const { hits, total } = g.areaHit(this.x, this.y, S.range, S.mult, { arc: 2.6, a, knock: 220 });
    if (!hits.length) return;
    for (const e of hits) g.effects.push({ type: 'stream', from: { x: e.x, y: e.y - 6 }, to: this, t: 0.5, max: 0.5, color: '#6dff7a' });
    this.heal(Math.min(total * S.heal, this.maxHp * S.healCap)); g.sound.play('heal');
  },
  // ---------------------------------------------------------------- Ogro
  sk_crushing_hammer(a, src, S) {
    const g = this.g, x = this.x + Math.cos(a) * S.reach, y = this.y + Math.sin(a) * S.reach;
    this.pose(0.36, true); g.sound.play('swing');
    g.effects.push({ type: 'fallTool', tool: 'hammer', x, y, t: 0.32, max: 0.32, color: '#c8a878', size: 1 });
    g.later(0.16, () => {
      g.effects.push({ type: 'crack', x, y, r: S.r, a, t: 0.8, max: 0.8, color: '#d0a060' }, { type: 'ring', x, y, r0: 14, r1: S.r, t: 0.35, max: 0.35, color: '#e0b070', w: 14, light: 1 });
      g.dust(x, y, 24, '#a08a68'); g.sound.play('quake'); g.shake(11);
      g.areaHit(x, y, S.r, S.mult, { stun: S.stun, knock: 120 });
    });
  },
  sk_flesh_wall(a, src, S) {
    const g = this.g;
    this.addBoon('flesh_wall', { t: S.dur, name: S.name, color: '#d8a078', dr: S.dr, steady: true });
    g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 40, r1: 14, t: 0.4, max: 0.4, color: '#d8a078', w: 12, light: 1 });
    g.dust(this.x, this.y, 14, '#a08a68'); g.sound.play('stone'); g.sound.play('shield');
  },
  sk_ogre_quake(a, src, S) {
    const g = this.g, x = this.x, y = this.y; this.pose(0.34, true);
    g.sound.play('quake'); g.shake(14); g.dust(x, y, 34, '#8a7a5a');
    for (let k = 0; k < 3; k++) g.later(k * 0.13, () => { g.effects.push({ type: 'ring', x, y: y + 8, r0: 20 + k * 40, r1: S.r * (0.6 + k * 0.2), t: 0.4, max: 0.4, color: '#c89a5a', w: 14 - k * 3, light: 1 }); });
    for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + 0.3; g.effects.push({ type: 'crack', x: x + Math.cos(an) * 80, y: y + Math.sin(an) * 80, r: 62, a: an, t: 1.1, max: 1.1, color: '#c89a5a' }); }
    g.areaHit(x, y, S.r, S.mult, { slow: S.slow, knock: 90 });
  },
  // ---------------------------------------------------------------- Elfo
  sk_spectral_blade(a, src, S) {
    const g = this.g; this.pose(0.26, true);
    g.effects.push({ type: 'slash', x: this.x, y: this.y - 2, a, range: S.range, arc: 2.5, t: 0.26, max: 0.26, dir: this.swingDir, color: '#5affc8', w: 13 },
      { type: 'slash', x: this.x + Math.cos(a) * 8, y: this.y - 2 + Math.sin(a) * 8, a, range: S.range * 1.12, arc: 2.1, t: 0.42, max: 0.42, dir: -this.swingDir, color: '#3a9a8a', w: 5 });
    g.sound.play('soul'); g.sound.play('swing');
    const { hits } = g.areaHit(this.x, this.y, S.range, S.mult, { arc: 2.5, a, necro: S.necro, knock: 120 });
    for (const e of hits) g.effects.push({ type: 'wisp', x: e.x, y: e.y - 10, t: 0.7, max: 0.7, color: '#7dffca' });
    if (hits.length) g.shake(4);
  },
  sk_soul_guardian(a, src, S) {
    const g = this.g;
    this.addBoon('soul_guardian', { t: S.dur, name: S.name, color: '#7dffca', shield: this.maxHp * S.shield, share: S.share });
    g.spawnFx(this.x, this.y, '#5affc8'); g.sound.play('soul'); g.sound.play('shield');
  },
  sk_reaper(a, src, S) {
    const g = this.g; this.pose(0.36, true);
    g.effects.push({ type: 'scythe', x: this.x, y: this.y - 2, a, range: S.range, dir: this.swingDir, t: 0.42, max: 0.42, color: '#5affc8', light: 1, r: S.range });
    g.sound.play('soul'); g.sound.play('heavy'); g.shake(5);
    g.areaHit(this.x, this.y, S.range, S.mult, { arc: 4.2, a, color: '#9affd8', bonus: e => this.executeBonus(e, S) });
  },
  // bônus de execução: alvos enfraquecidos sofrem mais (chefes, menos)
  executeBonus(e, S) {
    if (e.hp / e.maxHp >= S.below) return 1;
    this.g.addText(e.x, e.y - 46, 'EXECUÇÃO', '#ff6a4a', 13, true); this.g.effects.push({ type: 'wisp', x: e.x, y: e.y - 14, t: 0.7, max: 0.7, color: '#ff6a4a' });
    return e.isBoss ? S.execBoss : S.exec;
  },
  // ---------------------------------------------------------------- Anão
  sk_rune_hammer(a, src, S) {
    const g = this.g, x = this.x + Math.cos(a) * 52, y = this.y + Math.sin(a) * 52; this.pose(0.28, true);
    g.effects.push({ type: 'slash', x: this.x, y: this.y - 2, a, range: S.range, arc: 2.0, t: 0.24, max: 0.24, dir: this.swingDir, color: '#ffb24a', w: 12 }, { type: 'glyph', x, y, r: S.r * 0.75, t: 0.5, max: 0.5, color: '#ff9a3a', light: 1 });
    g.sound.play('anvil'); g.shake(5); g.sparks(x, y, '#ffd24a', 14);
    g.areaHit(this.x, this.y, S.range, S.mult, { arc: 2.0, a, knock: 80 });
    g.later(0.35, () => {
      g.explosionFx(x, y, S.r, '#ffae3a'); g.sound.play('rune'); g.shake(7);
      g.areaHit(x, y, S.r, S.burst, { knock: 200, color: '#ffd28a' });
    });
  },
  sk_forge_shield(a, src, S) {
    const g = this.g;
    this.addBoon('forge_shield', { t: S.dur, name: S.name, color: '#ff9a3a', dr: S.dr, steady: true });
    g.effects.push({ type: 'glyph', x: this.x, y: this.y + 6, r: 42, t: 0.6, max: 0.6, color: '#ff9a3a', light: 1 });
    g.sound.play('anvil'); g.sound.play('shield'); g.sparks(this.x, this.y - 6, '#ffd24a', 20);
  },
  sk_steel_counter(a, src, S) {
    const g = this.g;
    this.addBoon('steel_counter', { t: S.dur, name: S.name, color: '#dfe8f4', steady: true, counter: { hits: S.hits, block: S.block, mult: S.mult, r: S.r } });
    g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 34, r1: 18, t: 0.3, max: 0.3, color: '#dfe8f4', w: 7, light: 1 }); g.sound.play('shield');
  },
  // chamado por absorb() a cada golpe bloqueado
  counterStrike(c, attacker) {
    const g = this.g, a = attacker ? Math.atan2(attacker.y - this.y, attacker.x - this.x) : this.aim;
    this.pose(0.22, true); this.aim = a;
    g.effects.push({ type: 'slash', x: this.x, y: this.y - 2, a, range: c.r, arc: 3.4, t: 0.24, max: 0.24, dir: this.swingDir, color: '#dfe8f4', w: 14 });
    g.addText(this.x, this.y - 42, 'Contra-ataque!', '#dfe8f4', 13); g.sparks(this.x + Math.cos(a) * 18, this.y + Math.sin(a) * 18, '#ffffff', 12); g.shake(5);
    g.areaHit(this.x, this.y, c.r, c.mult, { stun: 0.6, knock: 180 });
  },
  // ---------------------------------------------------------------- Viking
  sk_berserk_cut(a, src, S) {
    const g = this.g;
    for (let k = 0; k < S.hits; k++) g.later(k * 0.15, () => {
      if (this.dead) return; this.pose(0.2, true);
      g.effects.push({ type: 'slash', x: this.x, y: this.y - 2, a: a + (k ? 0.25 : -0.25), range: S.range, arc: 2.1, t: 0.24, max: 0.24, dir: k ? -1 : 1, color: '#ff4a2a', w: 16 });
      g.sound.play('heavy'); g.shake(5); g.areaHit(this.x, this.y, S.range, S.mult, { arc: 2.1, a, knock: 90 });
    });
  },
  sk_valhalla_cry(a, src, S) {
    const g = this.g;
    this.addBoon('valhalla_cry', { t: S.dur, name: S.name, color: '#ffc24a', dmgUp: S.dmgUp, aspdUp: S.aspdUp });
    for (let k = 0; k < 3; k++) g.later(k * 0.1, () => g.effects.push({ type: 'ring', x: this.x, y: this.y - 8, r0: 10, r1: 90 + k * 30, t: 0.45, max: 0.45, color: '#ffc24a', w: 6, light: 1 }));
    g.effects.push({ type: 'wings', x: this.x, y: this.y - 12, t: 0.9, max: 0.9, color: '#ffd98a' });
    g.sound.play('horn'); g.sound.play('roar'); g.shake(6);
  },
  sk_nordic_execution(a, src, S) {
    const g = this.g, t = g.enemiesIn(this.x + Math.cos(a) * S.reach, this.y + Math.sin(a) * S.reach, S.r, 1)[0];
    const x = t ? t.x : this.x + Math.cos(a) * S.reach, y = t ? t.y : this.y + Math.sin(a) * S.reach;
    this.pose(0.34, true); g.sound.play('swing');
    g.effects.push({ type: 'fallTool', tool: 'axe', x, y, t: 0.34, max: 0.34, color: '#ff5a3a', size: 1.1 });
    g.later(0.17, () => {
      g.effects.push({ type: 'ring', x, y, r0: 6, r1: S.r, t: 0.3, max: 0.3, color: '#ff5a3a', w: 9, light: 1 }); g.blood(x, y, '#a01a1a', 12); g.sound.play('heavy'); g.sound.play('crit'); g.shake(9);
      g.areaHit(x, y, S.r, S.mult, { max: 4, knock: 60, bonus: e => this.executeBonus(e, S) });
    });
  },
  // golpe de investida (usado pela Ultimate Investida Colossal); os números ficam em this.dash
  dashTick() {
    const g = this.g, d = this.dash;
    for (const e of g.enemies.slice()) {
      if (e.dead || d.hit.has(e) || dist(this.x, this.y, e.x, e.y) >= this.r + e.r + d.width) continue;
      d.hit.add(e); const r = this.rollDmg(d.mult); g.hitEnemy(e, r.dmg, { crit: r.crit, stun: 1.5, knock: 420, ang: d.a + (rand(0, 1) < 0.5 ? 1 : -1) }); g.shake(6);
      g.effects.push({ type: 'ring', x: e.x, y: e.y, r0: 6, r1: 48, t: 0.25, max: 0.25, color: '#ffb04a', w: 8, light: 1 });
    }
  },
};
