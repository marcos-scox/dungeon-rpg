/**
 * Execução das habilidades das cinco raças para o Mago (magias, invocações e áreas).
 */
import { TAU, rand } from '../core/utils.js';

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const mageSkills = {
  // ---------------------------------------------------------------- Troll
  sk_blood_totem(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, 110);
    g.limitFields('totem', 0);
    g.addField({ type: 'totem', stand: true, x: p.x, y: p.y, t: S.dur, r: S.r, S, light: S.r });
    g.spawnFx(p.x, p.y, '#ff4a4a'); g.dust(p.x, p.y, 12, '#7a3a2a'); g.sound.play('totem'); this.pose(0.2);
  },
  sk_thunder_wave(a, src, S) {
    const g = this.g; this.pose(0.24, true);
    g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 12, r1: S.r, t: 0.45, max: 0.45, color: '#8fd0ff', w: 18, light: 1 }, { type: 'arcs', x: this.x, y: this.y, r: S.r, t: 0.45, max: 0.45, color: '150,210,255' });
    g.sound.play('thunder'); g.shake(9);
    g.areaHit(this.x, this.y, S.r, S.mult, { knock: 460, stun: 0.4, color: '#bfe2ff' });
  },
  sk_vital_transfusion(a, src, S) {
    const g = this.g;
    g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: S.r, r1: 10, t: 0.45, max: 0.45, color: '#ff4a6a', w: 10, light: 1 });
    for (let i = 0; i < 30; i++) { const an = rand(0, TAU), s = rand(60, 260); g.particle(this.x, this.y, Math.cos(an) * s, Math.sin(an) * s, rand(0.3, 0.7), rand(2, 4), i % 2 ? '#4a8aff' : '#ff4a6a'); }
    const { hits } = g.areaHit(this.x, this.y, S.r, S.mult, { knock: 60, color: '#ff9ab0' });
    for (const e of hits) g.effects.push({ type: 'stream', from: { x: e.x, y: e.y - 6 }, to: this, t: 0.5, max: 0.5, color: '#ff4a6a' });
    this.heal(this.maxHp * S.heal); g.sound.play('heal'); g.sound.play('totem'); g.shake(4);
  },
  // ---------------------------------------------------------------- Ogro
  sk_rock_skin(a, src, S) {
    const g = this.g;
    this.addBoon('rock_skin', { t: S.dur, name: S.name, color: '#c8b89a', dr: S.dr, shield: this.maxHp * S.shield, share: 1 });
    g.effects.push({ type: 'rocks', x: this.x, y: this.y, r: 34, t: 0.6, max: 0.6, color: '#a89878' }); g.dust(this.x, this.y, 20, '#8a8274'); g.sound.play('stone');
  },
  sk_gravity_orb(a, src, S) {
    const g = this.g; this.pose(0.24);
    g.addField({ type: 'gravity', top: true, x: this.x + Math.cos(a) * 24, y: this.y + Math.sin(a) * 24, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, t: S.dur, r: S.r, S, light: S.r });
    g.sound.play('gravity');
  },
  sk_stone_prison(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.24, true);
    g.effects.push({ type: 'crack', x: p.x, y: p.y, r: S.r, a: 0, t: 1, max: 1, color: '#c8a878' }, { type: 'ring', x: p.x, y: p.y, r0: S.r, r1: 20, t: 0.3, max: 0.3, color: '#c8a878', w: 10, light: 1 });
    g.sound.play('stone'); g.sound.play('quake'); g.shake(7);
    const { hits } = g.areaHit(p.x, p.y, S.r, S.mult, { stun: S.stun });
    for (const e of hits) if (!e.dead) g.addField({ type: 'prison', stand: true, front: true, x: e.x, y: e.y, t: e.st.stun, target: e, r: e.r + 8 });
  },
  // ---------------------------------------------------------------- Elfo
  sk_dark_summon(a, src, S) {
    const g = this.g; g.limitFields('spirit', 0);
    g.addField({ type: 'spirit', stand: true, x: this.x - Math.cos(a) * 26, y: this.y - 20, t: S.dur, S, tick: 0.4, light: 60 });
    g.spawnFx(this.x, this.y, '#7a4aff'); g.sound.play('summon'); g.sound.play('soul');
  },
  sk_soul_chain(a, src, S) {
    const g = this.g, first = g.aimedEnemy(a, S.range);
    if (!first) { g.toast('Nenhum alvo ao alcance', 'warn'); g.sound.play('error'); return false; }
    const targets = g.chainFrom(first, S.max, S.jump), link = { targets, share: S.share, t: S.dur };
    this.pose(0.2); g.sound.play('chains'); g.sound.play('soul');
    for (const e of targets) { const r = this.rollDmg(S.mult); g.hitEnemy(e, r.dmg, { crit: r.crit, color: '#9affd8' }); }
    for (const e of targets) e.soulLink = link;
    g.addField({ type: 'soulLink', top: true, x: this.x, y: this.y, t: S.dur, link });
  },
  // cada inimigo derrotado deixa uma alma para a Explosão Necromântica (só quem já tem a habilidade)
  onKill() { const i = this.skillIds.indexOf('necro_burst'); if (i >= 0 && this.skillUnlocked(i)) this.gainSoul(this.skillAt(i).maxSouls); },
  sk_necro_burst(a, src, S) {
    const g = this.g, n = this.souls; this.souls = 0; this.pose(0.26, true);
    g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 10, r1: S.r, t: 0.5, max: 0.5, color: '#5affc8', w: 16, light: 1 }, { type: 'skull', x: this.x, y: this.y - 30, t: 0.8, max: 0.8, color: '#7dffca' });
    for (let i = 0; i < 24 + n * 6; i++) { const an = rand(0, TAU), s = rand(80, 300); g.particle(this.x, this.y, Math.cos(an) * s, Math.sin(an) * s, rand(0.4, 0.8), rand(2, 5), i % 2 ? '#5affc8' : '#6a3aff'); }
    g.sound.play('explode'); g.sound.play('soul'); g.shake(6 + n);
    if (n) g.addText(this.x, this.y - 40, `${n} ${n === 1 ? 'alma consumida' : 'almas consumidas'}`, '#7dffca', 13);
    g.areaHit(this.x, this.y, S.r, S.mult + n * S.perSoul, { knock: 200, color: '#9affd8' });
  },
  // ---------------------------------------------------------------- Anão
  sk_rune_bomb(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.2);
    g.limitFields('runeBomb', S.max - 1);
    g.addField({ type: 'runeBomb', x: p.x, y: p.y, t: S.dur, r: S.r, S, arm: 0.45, light: 70 }); g.sound.play('rune');
  },
  sk_stone_golem(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, 60); g.limitFields('golem', 0);
    g.addField({ type: 'golem', stand: true, x: p.x, y: p.y, t: S.dur, S, tick: 0.6, face: 1, r: 13 });
    g.effects.push({ type: 'glyph', x: p.x, y: p.y + 6, r: 40, t: 0.7, max: 0.7, color: '#ffae3a', light: 1 }); g.dust(p.x, p.y, 22, '#8a8274'); g.sound.play('stone'); g.sound.play('rune');
  },
  sk_arcane_forge(a, src, S) {
    const g = this.g; g.limitFields('forge', 0);
    g.addField({ type: 'forge', x: this.x, y: this.y, t: S.dur, r: S.r, S, light: S.r }); g.sound.play('anvil'); g.sound.play('rune'); g.shake(4);
  },
  // ---------------------------------------------------------------- Viking
  sk_ancestral_ray(a, src, S) {
    const g = this.g, first = g.aimedEnemy(a, S.range);
    if (!first) { g.toast('Nenhum alvo ao alcance', 'warn'); g.sound.play('error'); return false; }
    this.pose(0.2); const L = g.chainFrom(first, S.max, S.jump), el = this.elementBonus();
    g.effects.push({ type: 'skybolt', x: first.x, y: first.y, r: 90, t: 0.35, max: 0.35, color: '150,200,255', light: 1 });
    if (L.length > 1) g.effects.push({ type: 'bolt', pts: L.map(e => ({ x: e.x, y: e.y })), t: 0.3, max: 0.3, light: 1, color: '150,200,255' });
    L.forEach((e, k) => { const r = this.rollDmg(S.mult * Math.pow(0.8, k)); g.hitEnemy(e, r.dmg, { crit: r.crit, stun: Math.max(0.3, el.stun || 0), slow: el.slow, burn: el.burn ? r.dmg * el.burn : 0, color: '#bfe2ff' }); });
    g.sound.play('thunder'); g.shake(5);
  },
  sk_rune_storm(a, src, S) {
    const g = this.g, p = g.skillTarget(a, src, S.range); this.pose(0.24, true);
    g.addField({ type: 'storm', top: true, x: p.x, y: p.y, t: S.dur, r: S.r, S, light: S.r }); g.sound.play('thunder'); g.sound.play('wind');
  },
  sk_ancient_fury(a, src, S) {
    const g = this.g; this.pose(0.26, true);
    this.addBoon('ancient_fury', { t: S.dur, name: S.name, color: '#8fb8ff', dmgUp: S.dmgUp });
    g.effects.push({ type: 'glyph', x: this.x, y: this.y + 6, r: S.r * 0.8, t: 0.8, max: 0.8, color: '#8fb8ff', light: 1 }, { type: 'ring', x: this.x, y: this.y, r0: 12, r1: S.r, t: 0.4, max: 0.4, color: '#8fb8ff', w: 14, light: 1 });
    for (let i = 0; i < 6; i++) { const an = i / 6 * TAU; g.effects.push({ type: 'skybolt', x: this.x + Math.cos(an) * S.r * 0.7, y: this.y + Math.sin(an) * S.r * 0.7, r: 40, t: 0.3 + i * 0.03, max: 0.3 + i * 0.03, color: '150,180,255' }); }
    g.sound.play('horn'); g.sound.play('thunder'); g.shake(8);
    g.areaHit(this.x, this.y, S.r, S.mult, { knock: 160, color: '#bfd2ff' });
  },
  // ---------------------------------------------------------------- Avatar Elemental: as magias alternam de elemento
  avatarNext() { const b = this.boon('elemental_avatar'); if (b) b.element = ((b.element === undefined ? -1 : b.element) + 1) % 3; },
  elementBonus() {
    const b = this.boon('elemental_avatar'); if (!b) return {};
    return [{ burn: 0.15 }, { slow: 2 }, { stun: 0.5 }][b.element || 0];
  },
};
