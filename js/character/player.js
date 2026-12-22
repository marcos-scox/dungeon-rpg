/**
 * Classe Player: atributos efetivos (base + raça + equipamentos), movimento, ataque básico, esquiva e desenho.
 */
import { MAX_LEVEL, xpForLevel } from './attributes.js';
import { CLASSES } from './classes.js';
import { DEFAULT_RACE, RACES, RACIALS } from './races.js';
import { mixin } from '../core/mixin.js';
import { TAU, angDiff, dist, rand } from '../core/utils.js';
import { Inventory, bagCapacity } from '../inventory/backpack.js';
import { equipmentMethods } from '../inventory/equipment.js';
import { SLOTS } from '../inventory/items.js';
import { circ, ell, ln, setFlash } from '../render/draw-utils.js';
import { normalizeLook } from '../render/hero-colors.js';
import { drawHero } from '../render/hero-sprite.js';
import { drawBoons, drawBoonsBack } from '../render/boon-render.js';
import { boonMethods } from '../skills/boons.js';
import { castMethods } from '../skills/cast.js';
import { archerSkills } from '../skills/cast-archer.js';
import { mageSkills } from '../skills/cast-mage.js';
import { racialMethods } from '../skills/cast-racial.js';
import { ultimateSkills } from '../skills/cast-ultimates.js';
import { warriorSkills } from '../skills/cast-warrior.js';
import { comboSkillIds } from '../skills/combo-skills.js';
import { ULTIMATES } from '../skills/ultimates.js';

export class Player {
  constructor(game, d) {
    this.g = game;
    this.name = d.name || 'Aventureiro'; this.cls = d.cls; this.C = CLASSES[d.cls];
    // raça e classe são definidas na criação e ficam fixas; os bônus raciais só entram no cálculo (recalc), nunca nos valores-base
    this.race = RACES[d.race] ? d.race : DEFAULT_RACE; this.R = RACES[this.race]; this.racial = RACIALS[this.R.racial];
    this.id = d.id || null; this.createdAt = d.createdAt || Date.now();
    this.look = normalizeLook(d.look);   // aparência: cores por peça; não altera atributos
    this.level = d.level || 1; this.xp = d.xp || 0; this.points = d.points || 0; this.gold = d.gold || 0;
    this.base = Object.assign({}, this.C.base, d.base || {});
    this.bag = new Inventory(bagCapacity(this.level)); (d.bag || []).forEach(it => this.bag.items.push(it));   // nenhum item é descartado, mesmo acima da capacidade
    this.equip = { weapon: null, helmet: null, armor: null, boots: null, ring: null };
    if (d.equip) for (const s of SLOTS) if (d.equip[s]) this.equip[s] = d.equip[s];
    this.x = 0; this.y = 0; this.r = 11; this.aim = 0; this.aimHold = 0; this.moveA = 0;
    // três habilidades da combinação de raça e classe; a Ultimate equipada ocupa o quarto espaço e a racial tem controle próprio
    this.skillIds = comboSkillIds(this.race, this.cls); this.ultimate = ULTIMATES[d.ultimate] && ULTIMATES[d.ultimate].cls === this.cls ? d.ultimate : null;
    this.boons = new Map(); this.souls = 0;
    this.cds = [0, 0, 0, 0, 0]; this.atkT = 0; this.dodgeCd = 0; this.iframes = 0; this.hurtT = 0; this.lastHit = 99;
    this.dodge = null; this.dash = null; this.swingT = 0; this.swingMax = 0.2; this.swingDir = 1; this.swingBig = false;
    this.kb = { x: 0, y: 0 }; this.st = { poison: 0, poisonDps: 0, slow: 0, tick: 0, burn: 0, ignite: 0, igniteDps: 0, igniteTick: 0, scorch: 0 }; this.buffs = { fury: 0, regen: 0, elfstep: 0, stoneskin: 0, nordic: 0 }; this.regenTick = 0;
    this.anim = 0; this.moving = false; this.dead = false; this.skillAnim = 0;
    this.recalc();
    this.hp = d.hp > 0 ? Math.min(d.hp, this.maxHp) : this.maxHp;
    this.mp = d.mp >= 0 && d.mp != null ? Math.min(d.mp, this.maxMp) : this.maxMp;
  }
  recalc() {
    const C = this.C, g = { str: 0, def: 0, int: 0, agi: 0, hp: 0, mp: 0, armor: 0, crit: 0, aspd: 0, mspd: 0, leech: 0, mregen: 0, dmgp: 0 };
    for (const s of SLOTS) { const it = this.equip[s]; if (!it) continue; if (s === 'weapon' && it.cls !== this.cls) continue; for (const k in it.stats) g[k] = (g[k] || 0) + it.stats[k]; }
    this.gear = g;
    this.bag.size = bagCapacity(this.level);
    // atributos efetivos = (base da classe + pontos distribuídos + equipamentos) × modificador racial
    const M = this.R.mods, mod = k => 1 + (M[k] || 0);
    this.raw = { str: this.base.str + g.str, def: this.base.def + g.def, int: this.base.int + g.int, agi: this.base.agi + g.agi };
    this.str = Math.round(this.raw.str * mod('str')); this.def = Math.round(this.raw.def * mod('def'));
    this.int = Math.round(this.raw.int * mod('int')); this.agi = Math.round(this.raw.agi * mod('agi'));
    this.maxHp = Math.round((C.hp + (this.level - 1) * C.hpL + this.str * 2 + this.def * 4 + g.hp) * mod('hp'));
    this.maxMp = Math.round(C.mp + (this.level - 1) * C.mpL + this.int * 5 + g.mp);
    this.armor = Math.round((this.def * 2 + g.armor * mod('def')));
    this.res = M.res || 0;   // resistência: reduz dano de projéteis e magias inimigas e a duração de veneno e lentidão
    this.crit = Math.min(0.6, 0.05 + this.agi * 0.004 + g.crit / 100 + (this.cls === 'archer' ? 0.05 : 0));
    const w = this.equip.weapon && this.equip.weapon.cls === this.cls ? this.equip.weapon : null;
    this.weapon = w;
    this.aspd = (w ? w.spd : 1) * (1 + Math.min(0.8, this.agi * 0.007 + g.aspd / 100));
    this.speed = C.speed * (1 + Math.min(0.45, this.agi * 0.003 + g.mspd / 100));
    this.leech = g.leech / 100;
    this.mregen = 1.2 + this.int * 0.1 + g.mregen;
    this.hregen = 0.4 + this.def * 0.04 + this.level * 0.05;
    this.dmgMult = 1 + g.dmgp / 100;
    this.power = (w ? w.dmg : 4) + this[C.primary] * 1.1 + (this.cls === 'warrior' ? this.def * 0.2 : 0);
    this.cdr = Math.min(0.35, this.int * 0.005 + (this.cls === 'mage' ? 0.05 : 0));
    if (this.hp > this.maxHp) this.hp = this.maxHp;
    if (this.mp > this.maxMp) this.mp = this.maxMp;
  }
  rollDmg(mult) {
    let d = this.power * rand(0.85, 1.15) * mult * this.dmgMult * (this.buffs.fury > 0 ? 1.35 : 1) * (this.buffs.nordic > 0 ? 1.25 : 1) * (1 + this.boonSum('dmgUp'));
    const crit = Math.random() < this.crit; if (crit) d *= 1.75;
    return { dmg: d, crit };
  }
  addXp(n) {
    if (this.dead || this.level >= MAX_LEVEL) return;
    this.xp += n; let up = false; const cap0 = this.bag.size;
    while (this.level < MAX_LEVEL && this.xp >= xpForLevel(this.level)) { this.xp -= xpForLevel(this.level); this.level++; this.points += 3; up = true; }
    if (up) { this.recalc(); this.hp = this.maxHp; this.mp = this.maxMp; this.g.onLevelUp(); if (this.bag.size > cap0) this.g.toast(`Mochila ampliada: ${this.bag.size} espaços (+${this.bag.size - cap0})`, 'good'); }
  }
  allocate(stat) {
    if (this.points <= 0 || !(stat in this.base)) return false;
    const oh = this.maxHp, om = this.maxMp;
    this.base[stat]++; this.points--; this.recalc();
    this.hp += Math.max(0, this.maxHp - oh); this.mp += Math.max(0, this.maxMp - om);
    return true;
  }
  // "corta cura" (chamas de Ignara): enquanto st.scorch > 0, toda cura rende só 30%
  get healMult() { return this.st.scorch > 0 ? 0.3 : 1; }
  heal(n) { const h = Math.min(this.maxHp - this.hp, n * this.healMult); if (h <= 0) return; this.hp += h; this.g.addText(this.x, this.y - 24, '+' + Math.round(h), this.st.scorch > 0 ? '#c9a06a' : '#6dff7a', 13); }
  clearStatus() { const s = this.st; s.poison = 0; s.slow = 0; s.burn = 0; s.ignite = 0; s.igniteDps = 0; s.scorch = 0; this.clearBoons(); this.kb.x = this.kb.y = 0; }
  update(dt) {
    const g = this.g, inp = g.input;
    if (!g.tickPlayerLavaBurning(dt)) return;
    this.anim += dt; this.skillAnim = Math.max(0, this.skillAnim - dt);
    for (let i = 0; i < this.cds.length; i++) if (this.cds[i] > 0) this.cds[i] -= dt;
    for (const k of ['regen', 'elfstep', 'stoneskin', 'nordic']) if (this.buffs[k] > 0) this.buffs[k] -= dt;
    this.updateBoons(dt);
    if (this.buffs.regen > 0) {   // Regeneração (Troll): 35% da vida em 5 s, em pulsos de 0,5 s
      this.regenTick += dt;
      while (this.regenTick >= 0.5) { this.regenTick -= 0.5; this.heal(this.maxHp * RACIALS.regen.heal / (RACIALS.regen.dur * 2)); if (Math.random() < 0.8) g.particle(this.x + rand(-8, 8), this.y - rand(0, 16), 0, -40, 0.6, 2.5, '#6dff7a'); }
    }
    if (this.buffs.elfstep > 0 && this.moving && Math.random() < 0.35) g.effects.push({ type: 'ghost', x: this.x, y: this.y, aim: this.aim, cls: this.cls, race: this.race, look: this.look, weapon: this.weapon, t: 0.25, max: 0.25 });
    this.atkT -= dt; this.dodgeCd -= dt; this.iframes -= dt; this.hurtT -= dt; this.lastHit += dt; this.swingT -= dt; this.aimHold -= dt;
    if (this.buffs.fury > 0) this.buffs.fury -= dt;
    this.mp = Math.min(this.maxMp, this.mp + this.mregen * dt);
    this.hp = Math.min(this.maxHp, this.hp + this.hregen * (this.lastHit > 5 ? 4 : 1) * this.healMult * dt);
    if (this.st.slow > 0) this.st.slow -= dt;
    if (this.st.scorch > 0) this.st.scorch -= dt;
    if (this.st.pulled > 0) this.st.pulled -= dt;
    if (this.st.ignite > 0) {   // queimadura: dano de fogo a cada 0,5 s
      this.st.ignite -= dt; this.st.igniteTick += dt;
      if (Math.random() < dt * 16) g.particle(this.x + rand(-7, 7), this.y - rand(0, 18), rand(-8, 8), rand(-60, -30), rand(0.3, 0.6), rand(2, 3.5), Math.random() < 0.5 ? '#ff8a2a' : '#ffd24a');
      if (this.st.igniteTick >= 0.5) {
        this.st.igniteTick = 0; const d = Math.max(1, this.st.igniteDps * 0.5); this.hp -= d; this.lastHit = 0;
        g.addText(this.x, this.y - 22, Math.round(d), '#ff9a3a', 12);
        if (this.hp <= 0) { g.playerDie('Chamas de Ignara'); return; }
      }
    }
    if (this.st.poison > 0) {
      this.st.poison -= dt; this.st.tick += dt;
      if (this.st.tick >= 0.5) {
        this.st.tick = 0; const d = this.st.poisonDps * 0.5; this.hp -= d; this.lastHit = 0;
        g.addText(this.x, this.y - 22, Math.max(1, Math.round(d)), '#7dff6a', 12);
        if (Math.random() < 0.5) g.particle(this.x + rand(-6, 6), this.y - 6, rand(-10, 10), rand(-40, -15), 0.5, 2.5, '#7dff6a');
        if (this.hp <= 0) { g.playerDie('Veneno'); return; }
      }
    }
    let vx = 0, vy = 0;
    if (this.dash) {
      const d = this.dash; d.t -= dt; vx = Math.cos(d.a) * d.speed; vy = Math.sin(d.a) * d.speed; this.moving = true;
      this.dashTick();
      if (Math.random() < 0.7) g.effects.push({ type: 'ghost', x: this.x, y: this.y, aim: this.aim, cls: this.cls, race: this.race, look: this.look, weapon: this.weapon, t: 0.22, max: 0.22 });
      if (Math.random() < 0.8) g.particle(this.x + rand(-6, 6), this.y + rand(-8, 8), -vx * 0.1, -vy * 0.1, 0.3, 3, '#ffb04a');
      if (d.t <= 0) this.dash = null;
    } else if (this.dodge) {
      const d = this.dodge; d.t -= dt; vx = Math.cos(d.a) * d.speed; vy = Math.sin(d.a) * d.speed; this.moving = true;
      if (Math.random() < 0.6) g.effects.push({ type: 'ghost', x: this.x, y: this.y, aim: this.aim, cls: this.cls, race: this.race, look: this.look, weapon: this.weapon, t: 0.2, max: 0.2 });
      if (d.t <= 0) this.dodge = null;
    } else {
      const m = inp.moveVec(); this.moving = m.x !== 0 || m.y !== 0;
      const sp = this.speed * (this.st.slow > 0 ? 0.55 : 1) * (this.swingT > 0 ? 0.72 : 1) * (this.buffs.elfstep > 0 ? 1.35 : 1);
      vx = m.x * sp; vy = m.y * sp;
      if (this.moving) { this.moveA = Math.atan2(m.y, m.x); if (this.aimHold <= 0) this.aim = this.moveA; }
    }
    vx += this.kb.x; vy += this.kb.y;
    const f = Math.max(0, 1 - dt * 9); this.kb.x *= f; this.kb.y *= f;
    const hit = g.move(this, vx * dt, vy * dt);
    if (this.dash && hit.hit) this.dash = null;
    if (inp.mouseRecent() && !this.dash && !this.dodge) { const w = g.screenToWorld(inp.mouse.x, inp.mouse.y); this.aim = Math.atan2(w.y - this.y, w.x - this.x); this.aimHold = 0.15; }
    if (inp.attackHeld() && this.atkT <= 0 && !this.dodge && !this.dash) this.attack(inp.attackSource());
  }
  attack(src) {
    const g = this.g, a = g.aimFor(src);
    this.aim = a; this.aimHold = 0.35;
    this.atkT = this.C.atkCd / this.aspd / (this.buffs.fury > 0 ? 1.15 : 1) / (this.buffs.nordic > 0 ? 1.10 : 1) / (1 + this.boonSum('aspdUp'));
    if (this.cls === 'warrior') {
      this.swingT = this.swingMax = 0.2; this.swingDir *= -1; this.swingBig = false;
      g.sound.play('swing');
      this.melee(a, this.C.range, 2.1, 1, 150, {});
    } else {
      const r = this.rollDmg(1), mage = this.cls === 'mage';
      if (mage) this.avatarNext();
      const el = this.elementBonus(), av = this.boon('elemental_avatar');
      this.swingT = this.swingMax = 0.14;
      g.shoot({ x: this.x + Math.cos(a) * 16, y: this.y - 2 + Math.sin(a) * 16, a, speed: mage ? 520 : 720, r: mage ? 6 : 4, dmg: r.dmg, crit: r.crit, owner: 'p', kind: mage ? 'arcane' : 'arrow', life: mage ? 0.85 : 0.75, burn: el.burn ? r.dmg * el.burn : 0, explode: av ? 46 : 0, fx: av ? { stun: el.stun, slow: el.slow, color: ['#ff7a2a', '#7fd8ff', '#ffe04a'][av.element], quietBlast: true } : null });
      g.sound.play(mage ? 'bolt' : 'arrow');
    }
  }
  melee(a, range, arc, mult, knock, o) {
    const g = this.g, big = !!o.big;
    g.effects.push({ type: 'slash', x: this.x, y: this.y - 2, a, range, arc, t: big ? 0.28 : 0.17, max: big ? 0.28 : 0.17, dir: this.swingDir, color: o.color || '#f4efe0', w: big ? 15 : 8 });
    let hits = 0;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const d = dist(this.x, this.y, e.x, e.y); if (d > range + e.r) continue;
      const ea = Math.atan2(e.y - this.y, e.x - this.x);
      if (d > e.r + this.r && Math.abs(angDiff(a, ea)) > arc / 2 + Math.atan2(e.r, d)) continue;
      if (!g.dungeon.los(this.x, this.y, e.x, e.y)) continue;
      const r = this.rollDmg(mult); g.hitEnemy(e, r.dmg, { crit: r.crit, knock, ang: ea }); hits++;
    }
    if (hits) g.shake(2 + Math.min(4, hits));
    return hits;
  }
  tryDodge() {
    if (this.dead || this.dodge || this.dash || this.dodgeCd > 0) return;
    const m = this.g.input.moveVec(); const a = (m.x || m.y) ? Math.atan2(m.y, m.x) : this.aim;
    this.dodge = { t: 0.22, a, speed: 520 }; this.iframes = Math.max(this.iframes, 0.3);
    this.dodgeCd = this.dodgeMax = Math.max(0.45, 1.0 - this.agi * 0.006);
    this.g.sound.play('dodge');
  }
  draw(g) {
    g.save(); g.translate(this.x, this.y);
    if (this.dead) { g.globalAlpha = 0.85; g.rotate(Math.PI / 2 * (Math.cos(this.aim) < 0 ? -1 : 1)); drawHero(g, this.cls, { t: Math.max(0, 1.8 - (g.deathT || 0)), aim: this.aim, swing: -1, race: this.race, dead: true, look: this.look, weapon: this.weapon }); g.restore(); return; }
    if ((this.dodge || this.dash) && this.iframes > 0) g.globalAlpha = 0.6;
    if (this.buffs.fury > 0) { const p = 0.5 + Math.sin(this.anim * 8) * 0.25; const gr = g.createRadialGradient(0, 0, 4, 0, 0, 24); gr.addColorStop(0, `rgba(255,60,20,${0.35 * p})`); gr.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = gr; circ(g, 0, 0, 24); }
    if (this.buffs.nordic > 0) { const p = 0.55 + Math.sin(this.anim * 10) * 0.25; const gr = g.createRadialGradient(0, -4, 4, 0, -4, 28); gr.addColorStop(0, `rgba(255,90,40,${0.4 * p})`); gr.addColorStop(1, 'rgba(120,160,255,0)'); g.fillStyle = gr; circ(g, 0, -4, 28); }
    if (this.buffs.regen > 0) { g.strokeStyle = `rgba(110,255,120,${0.35 + Math.sin(this.anim * 6) * 0.15})`; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 10, 15, 6, 0, 0, TAU); g.stroke(); }
    drawBoonsBack(g, this);
    setFlash(this.hurtT > 0.1);
    drawHero(g, this.cls, { t: this.anim, moving: this.moving, aim: this.aim, moveA: this.moveA, swing: this.swingT > 0 ? 1 - this.swingT / this.swingMax : -1, dir: this.swingDir, big: this.swingBig, skill: this.skillAnim > 0, hurt: this.hurtT > 0.1, race: this.race, look: this.look, weapon: this.weapon });
    setFlash(false);
    if (this.buffs.stoneskin > 0) { g.fillStyle = 'rgba(140,130,115,.32)'; ell(g, 0, -4, 13, 17); g.strokeStyle = 'rgba(200,190,170,.55)'; g.lineWidth = 1.2; ln(g, -6, -14, -2, -6); ln(g, -2, -6, -5, 2); ln(g, 5, -10, 3, -2); }
    drawBoons(g, this);
    if (this.st.poison > 0) { g.fillStyle = 'rgba(100,255,80,.18)'; circ(g, 0, -4, 14); }
    if (this.st.slow > 0) { g.strokeStyle = 'rgba(230,230,230,.45)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) ln(g, -12 + i * 6, -14, -9 + i * 6, 10); }
    if (this.st.scorch > 0) { g.strokeStyle = `rgba(255,120,40,${0.35 + Math.sin(this.anim * 9) * 0.15})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 10, 13, 5, 0, 0, TAU); g.stroke(); }
    g.restore();
  }
}

// cada sistema acrescenta seus métodos à classe (ver docs/DEVELOPMENT.md)
mixin(Player, boonMethods, castMethods, racialMethods, warriorSkills, mageSkills, archerSkills, ultimateSkills, equipmentMethods);
