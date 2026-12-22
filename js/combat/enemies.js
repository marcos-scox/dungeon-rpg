/**
 * Inimigos comuns: dados e inteligência artificial (corpo a corpo, à distância, salto, investida, conjurador).
 */
import { TAU, angDiff, chance, dist, rand, rgba } from '../core/utils.js';
import { circ, ell, ln, setFlash } from '../render/draw-utils.js';
import { drawElementalVariant, SPR } from '../render/enemy-sprites.js';
import { mixin } from '../core/mixin.js';
import { realmPowerMethods } from './realm-powers.js';
import { SURVIVAL_CONFIG } from '../world/world-data.js';

export const ENEMIES = {
  goblin: { id: 'goblin', name: 'Goblin', eliteName: 'Goblin Campeão', sprite: 'goblin', hp: 26, dmg: 6, speed: 118, armor: 2, xp: 9, gold: [2, 7], r: 10, h: 24, range: 26, atkCd: 0.95, windup: 0.24, aggro: 270, ai: 'melee', blood: '#8a2a1a' },
  skeleton: { id: 'skeleton', name: 'Esqueleto Arqueiro', eliteName: 'Esqueleto Campeão', sprite: 'skeleton', hp: 32, dmg: 7, speed: 78, armor: 4, xp: 12, gold: [1, 6], r: 11, h: 30, range: 300, atkCd: 1.9, windup: 0.5, aggro: 320, ai: 'ranged', proj: 270, blood: '#d8d2bd' },
  spider: { id: 'spider', name: 'Aranha Gigante', eliteName: 'Aranha Campeã', sprite: 'spider', hp: 30, dmg: 6, speed: 150, armor: 1, xp: 11, gold: [0, 4], r: 13, h: 20, range: 150, atkCd: 1.7, windup: 0.4, aggro: 290, ai: 'pounce', poison: 3, blood: '#6dbf3a' },
  orc: { id: 'orc', name: 'Orc Brutamontes', eliteName: 'Orc Campeão', sprite: 'orc', hp: 80, dmg: 15, speed: 74, armor: 8, xp: 24, gold: [4, 12], r: 15, h: 36, range: 46, atkCd: 1.7, windup: 0.6, aggro: 250, ai: 'brute', heavy: true, blood: '#8a1c14' },
  demon: { id: 'demon', name: 'Demônio', eliteName: 'Demônio Campeão', sprite: 'demon', hp: 58, dmg: 11, speed: 96, armor: 5, xp: 30, gold: [5, 14], r: 13, h: 36, range: 300, atkCd: 2.3, windup: 0.55, aggro: 330, ai: 'caster', proj: 220, blood: '#ff7a2a' },
  knight: { id: 'knight', name: 'Cavaleiro Amaldiçoado', eliteName: 'Cavaleiro Campeão', sprite: 'knight', hp: 115, dmg: 16, speed: 90, armor: 14, xp: 40, gold: [8, 18], r: 15, h: 38, range: 48, atkCd: 1.5, windup: 0.5, aggro: 290, ai: 'knight', heavy: true, blood: '#b06bff' },
};

// Crítico dos monstros: chance-base + bônus de Campeão, Chefe e perigo; multiplica o dano final.
export const ENEMY_CRIT = { base: 0.12, elite: 0.08, champion: 0.07, boss: 0.06, perDanger: 0.008, max: 0.38, mult: 1.6, bossMult: 1.5 };

export function enemyCritChance(e) {
  if (!e) return ENEMY_CRIT.base;
  const c = ENEMY_CRIT.base + (e.elite ? ENEMY_CRIT.elite : 0) + (e.champion ? ENEMY_CRIT.champion : 0) + (e.isBoss ? ENEMY_CRIT.boss : 0) + Math.max(0, (e.danger || 1) - 1) * ENEMY_CRIT.perDanger;
  return Math.min(ENEMY_CRIT.max, c);
}

export class Enemy {
  constructor(game, type, x, y, danger, elite, elementalVariant = null) {
    const D = typeof type === 'string' ? ENEMIES[type] : type;
    this.g = game; this.def = D; this.type = D.id; this.isBoss = !!D.boss; this.isEnemy = true; this.lavaImmune = elementalVariant === 'fire'; this.element = elementalVariant;
    this.x = x; this.y = y; this.danger = danger; this.elite = !!elite;
    const hm = 1 + 0.35 * (danger - 1), dm = 1 + 0.2 * (danger - 1);
    this.maxHp = Math.round(D.hp * hm * (elite ? 2.6 : 1)); this.hp = this.maxHp;
    this.dmg = D.dmg * dm * (elite ? 1.35 : 1);
    this.armor = D.armor + danger * 0.8;
    this.speed = D.speed * (elite ? 1.08 : 1);
    this.xp = Math.round(D.xp * (1 + 0.25 * (danger - 1)) * (elite ? 3 : 1));
    this.r = D.r * (elite ? 1.15 : 1); this.scale = (D.scale || 1) * (elite ? 1.22 : 1);
    this.name = elite ? D.eliteName : D.name;
    this.atkT = rand(0.5, 1.5); this.windT = 0; this.windMax = 1; this.swingFx = 0;
    this.alerted = false; this.flash = 0; this.face = 1; this.rot = 0; this.anim = Math.random() * 10; this.moving = false;
    this.st = { burn: 0, burnDps: 0, burnTick: 0, stun: 0, freeze: 0, slow: 0, mark: 0, weak: 0 };
    this.kb = { x: 0, y: 0 }; this.home = { x, y }; this.wt = rand(0, 2); this.wx = x; this.wy = y;
    this.strafe = chance(0.5) ? 1 : -1; this.strafeT = rand(1, 2); this.alertFx = 0; this.dead = false; this.alpha = 1; this.z = 0;
    this.blinkCd = 2; this.chargeCd = rand(2, 4);
  }
  get stunned() { return this.st.stun > 0 || this.st.freeze > 0; }
  get critChance() { return enemyCritChance(this); }
  tickStatus(dt) {
    const g = this.g;
    this.anim += dt; this.moving = false;
    if (this.flash > 0) this.flash -= dt; if (this.alertFx > 0) this.alertFx -= dt; if (this.swingFx > 0) this.swingFx -= dt;
    if (this.st.burn > 0) {
      this.st.burn -= dt; this.st.burnTick += dt;
      if (Math.random() < dt * 14) g.particle(this.x + rand(-8, 8), this.y - rand(0, 18), rand(-8, 8), rand(-60, -30), rand(0.3, 0.6), rand(2, 3.5), chance(0.5) ? '#ff8a2a' : '#ffd24a');
      if (this.st.burnTick >= 0.5) { this.st.burnTick = 0; g.hitEnemy(this, this.st.burnDps * 0.5, { dot: true, color: '#ff9a3a' }); if (this.dead) return false; }
    }
    if (this.st.stun > 0) this.st.stun -= dt;
    if (this.st.freeze > 0) this.st.freeze -= dt;
    if (this.st.mark > 0) this.st.mark -= dt;
    if (this.st.slow > 0) this.st.slow -= dt;
    if (this.st.weak > 0) this.st.weak -= dt;
    if (Math.abs(this.kb.x) + Math.abs(this.kb.y) > 2) {
      g.move(this, this.kb.x * dt, this.kb.y * dt);
      const f = Math.max(0, 1 - dt * 8); this.kb.x *= f; this.kb.y *= f;
      if (this.isBoss) this.clampRoom();
    }
    const D = this.g.dungeon;
    if (D?.isOpenWorld && !this.isBoss && !this.isGuardian && !this.lavaImmune && D.isLavaAt(this.x, this.y)) {
      const damage = this.maxHp * SURVIVAL_CONFIG.lavaDamagePctPerSecond * dt;
      this.hp -= damage; this.lavaFeedback = (this.lavaFeedback || 0) + dt; this.lavaFeedbackDamage = (this.lavaFeedbackDamage || 0) + damage;
      if (this.lavaFeedback >= 0.5) { this.lavaFeedback -= 0.5; this.g.addText(this.x, this.y - 24, '-' + Math.max(1, Math.round(this.lavaFeedbackDamage)), '#ff9a3a', 11); this.lavaFeedbackDamage = 0; }
      if (this.hp <= 0) { this.dead = true; return false; }
    }
    return true;
  }
  update(dt) {
    if (this.dead) return;
    if (!this.tickStatus(dt)) return;
    if (this.isBoss) { this.bossUpdate(dt); return; }
    const g = this.g, p = g.player;
    if (this.stunned) { this.windT = 0; this.leap = null; this.charge = null; this.chargeWind = 0; this.cancelCast(); return; }
    const d = dist(this.x, this.y, p.x, p.y);
    if (!this.alerted) {
      if (!p.dead && d < this.def.aggro && g.dungeon.los(this.x, this.y, p.x, p.y)) this.alert();
      else { this.wander(dt); return; }
    }
    if (p.dead) { this.wander(dt); return; }
    if (d > this.def.aggro * 3.2) { this.alerted = false; this.cancelCast(); return; }
    const spd = this.speed * (this.st.slow > 0 ? 0.5 : 1);
    this.atkT -= dt;
    if ((this.kit || this.cast) && this.kitUpdate(dt, d, p)) return;   // poderes dos reinos (realm-powers.js)
    this['ai_' + this.def.ai](dt, d, spd, p);
  }
  alert() {
    if (this.alerted) return;
    this.alerted = true; this.alertFx = 0.7;
    for (const o of this.g.enemies) if (!o.dead && !o.alerted && !o.isBoss && dist(o.x, o.y, this.x, this.y) < 190) { o.alerted = true; o.alertFx = 0.7; }
  }
  wander(dt) {
    this.wt -= dt;
    if (this.wt <= 0) { this.wt = rand(1.5, 3.5); const a = rand(0, TAU), r = rand(10, 70); this.wx = this.home.x + Math.cos(a) * r; this.wy = this.home.y + Math.sin(a) * r; }
    if (dist(this.x, this.y, this.wx, this.wy) > 6) this.steer(this.wx, this.wy, this.speed * 0.3, dt);
  }
  steer(tx, ty, spd, dt) {
    const dx = tx - this.x, dy = ty - this.y, m = Math.hypot(dx, dy) || 1;
    const h = this.g.move(this, dx / m * spd * dt, dy / m * spd * dt);
    if (Math.abs(dx) > 2) this.face = dx > 0 ? 1 : -1;
    this.rot = Math.atan2(dy, dx); this.moving = true;
    return h;
  }
  chase(dt, spd, p, zig) {
    const D = this.g.dungeon, d = dist(this.x, this.y, p.x, p.y);
    let tx = p.x, ty = p.y;
    if (!(d < 260 && D.los(this.x, this.y, p.x, p.y))) { const n = D.flowNext(this.x, this.y); if (n) { tx = n.x; ty = n.y; } }
    else if (zig) { const a = Math.atan2(p.y - this.y, p.x - this.x) + Math.sin(this.anim * 5) * 0.7; tx = this.x + Math.cos(a) * 50; ty = this.y + Math.sin(a) * 50; }
    this.steer(tx, ty, spd, dt);
  }
  away(dt, spd, p) {
    const a = Math.atan2(this.y - p.y, this.x - p.x);
    const h = this.g.move(this, Math.cos(a) * spd * dt, Math.sin(a) * spd * dt);
    if (h.x && h.y) this.strafeMove(dt, spd, p);
    this.face = p.x > this.x ? 1 : -1; this.rot = Math.atan2(p.y - this.y, p.x - this.x); this.moving = true;
  }
  strafeMove(dt, spd, p) {
    this.strafeT -= dt; if (this.strafeT <= 0) { this.strafeT = rand(1, 2.2); this.strafe *= -1; }
    const a = Math.atan2(p.y - this.y, p.x - this.x) + this.strafe * Math.PI / 2;
    const h = this.g.move(this, Math.cos(a) * spd * dt, Math.sin(a) * spd * dt);
    if (h.hit) this.strafe *= -1;
    this.face = p.x > this.x ? 1 : -1; this.rot = a; this.moving = true;
  }
  facePlayer(p) { this.face = p.x > this.x ? 1 : -1; this.rot = Math.atan2(p.y - this.y, p.x - this.x); }
  startWind(t) { this.windT = this.windMax = t; }
  // ---------- comportamentos ----------
  ai_melee(dt, d, spd, p) {
    const g = this.g;
    if (this.windT > 0) {
      this.windT -= dt; this.facePlayer(p);
      if (this.windT <= 0) {
        this.swingFx = 0.15; const a = Math.atan2(p.y - this.y, p.x - this.x);
        g.effects.push({ type: 'slash', x: this.x, y: this.y, a, range: this.def.range + 10, arc: 1.6, t: 0.14, max: 0.14, dir: 1, color: '#ffccaa', w: 5 });
        if (dist(this.x, this.y, p.x, p.y) < this.def.range + p.r + 10) g.damagePlayer(this.dmg, this);
      }
      return;
    }
    if (d < this.def.range + p.r && this.atkT <= 0) { this.startWind(this.def.windup); this.atkT = this.def.atkCd; return; }
    if (d > this.def.range + p.r - 4) this.chase(dt, spd, p, true); else this.facePlayer(p);
  }
  ai_ranged(dt, d, spd, p) {
    const g = this.g, los = g.dungeon.los(this.x, this.y, p.x, p.y);
    if (this.windT > 0) {
      this.windT -= dt; this.facePlayer(p);
      if (this.windT <= 0 && los) {
        const t = d / this.def.proj * 0.6, a = Math.atan2(p.y + (p.moving ? Math.sin(p.moveA) * p.speed * t : 0) - this.y, p.x + (p.moving ? Math.cos(p.moveA) * p.speed * t : 0) - this.x);
        g.enemyShot(this.x, this.y - 4, a, this.def.proj, this.dmg, this.shotKind || 'arrowE', { src: this, r: this.shotKind === 'rock' ? 7 : 6 }); g.sound.play('arrow');
      }
      return;
    }
    if (!los || d > this.def.range) { this.chase(dt, spd, p); return; }
    if (d < 130) this.away(dt, spd, p); else this.strafeMove(dt, spd * 0.5, p);
    if (this.atkT <= 0) { this.startWind(this.def.windup); this.atkT = this.def.atkCd * rand(0.85, 1.2); }
  }
  ai_pounce(dt, d, spd, p) {
    const g = this.g;
    if (this.leap) {
      const L = this.leap; L.t -= dt;
      const h = g.move(this, L.vx * dt, L.vy * dt); this.moving = true;
      if (!L.hit && dist(this.x, this.y, p.x, p.y) < this.r + p.r + 4) { L.hit = true; g.damagePlayer(this.dmg, this, { poison: this.def.poison || 0 }); }
      if (L.t <= 0 || h.hit) this.leap = null;
      return;
    }
    if (this.windT > 0) { this.windT -= dt; this.facePlayer(p); if (this.windT <= 0) { const a = Math.atan2(p.y - this.y, p.x - this.x); this.leap = { t: 0.32, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, hit: false }; } return; }
    const los = g.dungeon.los(this.x, this.y, p.x, p.y);
    if (d < this.def.range && this.atkT <= 0 && los) { this.startWind(this.def.windup); this.atkT = this.def.atkCd; return; }
    if (d < 95 && los) this.strafeMove(dt, spd * 0.8, p); else this.chase(dt, spd, p);
  }
  ai_brute(dt, d, spd, p) {
    const g = this.g;
    if (this.windT > 0) {
      this.windT -= dt;
      if (this.windT <= 0) {
        this.swingFx = 0.2; const a = this.strikeA;
        g.effects.push({ type: 'slash', x: this.x, y: this.y, a, range: this.def.range + 14, arc: 2.0, t: 0.2, max: 0.2, dir: 1, color: '#ff9a7a', w: 11 });
        g.shake(4); g.sound.play('heavy');
        const pa = Math.atan2(p.y - this.y, p.x - this.x);
        if (dist(this.x, this.y, p.x, p.y) < this.def.range + p.r + 8 && Math.abs(angDiff(a, pa)) < 1.1) g.damagePlayer(this.dmg, this, { knock: 280, ang: a });
      }
      return;
    }
    if (d < this.def.range + p.r + 6 && this.atkT <= 0) {
      this.startWind(this.def.windup); this.atkT = this.def.atkCd; this.strikeA = Math.atan2(p.y - this.y, p.x - this.x); this.facePlayer(p);
      g.telegraph({ kind: 'cone', x: this.x, y: this.y, a: this.strikeA, r: this.def.range + 14, arc: 2.0, t: this.def.windup, follow: this, wind: true });
      return;
    }
    this.chase(dt, spd, p);
  }
  ai_knight(dt, d, spd, p) {
    const g = this.g;
    if (this.charge) {
      const c = this.charge; c.t -= dt;
      const h = g.move(this, Math.cos(c.a) * 520 * dt, Math.sin(c.a) * 520 * dt); this.moving = true;
      if (Math.random() < 0.7) g.particle(this.x, this.y + 8, rand(-20, 20), rand(-20, 0), 0.4, 3, '#7a6a8a');
      if (!c.hit && dist(this.x, this.y, p.x, p.y) < this.r + p.r + 6) { c.hit = true; g.damagePlayer(this.dmg * 1.2, this, { knock: 340, ang: c.a }); }
      if (c.t <= 0 || h.hit) { this.charge = null; if (h.hit) { this.st.stun = 0.6; g.shake(3); } }
      return;
    }
    if (this.chargeWind > 0) { this.chargeWind -= dt; if (this.chargeWind <= 0) this.charge = { t: 0.5, a: this.chargeA, hit: false }; return; }
    this.chargeCd -= dt;
    if (this.windT <= 0 && this.chargeCd <= 0 && d > 110 && d < 300 && g.dungeon.los(this.x, this.y, p.x, p.y)) {
      this.chargeCd = rand(5, 7); this.chargeA = Math.atan2(p.y - this.y, p.x - this.x); this.chargeWind = 0.6; this.facePlayer(p);
      g.telegraph({ kind: 'line', x: this.x, y: this.y, a: this.chargeA, len: 270, w: this.r * 2, t: 0.6, follow: this, wind: true });
      return;
    }
    this.ai_brute(dt, d, spd, p);
  }
  ai_caster(dt, d, spd, p) {
    const g = this.g, los = g.dungeon.los(this.x, this.y, p.x, p.y);
    this.blinkCd -= dt;
    if (this.windT > 0) {
      this.windT -= dt; this.facePlayer(p);
      if (this.windT <= 0 && los) { const a = Math.atan2(p.y - this.y, p.x - this.x); for (let k = -1; k <= 1; k++) g.enemyShot(this.x, this.y - 6, a + k * 0.24, this.def.proj, this.dmg, this.shotKind || 'efire', { src: this }); g.sound.play(this.shotKind && this.shotKind !== 'efire' ? 'eshot' : 'fire'); }
      return;
    }
    if (d < 120 && this.blinkCd <= 0) {
      const s = g.findSpotNear(p.x, p.y, 150, 250, true);
      if (s) { g.spawnFx(this.x, this.y, '#ff4a1a'); this.x = s.x; this.y = s.y; g.spawnFx(this.x, this.y, '#ff4a1a'); g.sound.play('teleport'); this.blinkCd = 5; return; }
      this.blinkCd = 1;
    }
    if (!los || d > this.def.range) this.chase(dt, spd, p);
    else if (d < 150) this.away(dt, spd, p);
    else this.strafeMove(dt, spd * 0.4, p);
    if (los && d < this.def.range && this.atkT <= 0) { this.startWind(this.def.windup); this.atkT = this.def.atkCd * rand(0.9, 1.2); }
  }
  clampRoom() { }
  draw(g) {
    const t = this.anim, D = this.def;
    if (this.z > 0) { g.fillStyle = 'rgba(0,0,0,0.35)'; ell(g, this.x, this.y + this.r * 0.4, this.r * (1 - this.z / 140), this.r * 0.35); }
    g.save(); g.translate(this.x, this.y - this.z); g.globalAlpha = this.alpha;
    if (this.elite) { g.strokeStyle = `rgba(255,200,80,${0.55 + Math.sin(t * 5) * 0.25})`; g.lineWidth = 2; g.beginPath(); g.ellipse(0, this.r * 0.55, this.r * 1.1, this.r * 0.45, 0, 0, TAU); g.stroke(); }
    if (this.isBoss) { const p = 0.6 + Math.sin(t * 3) * 0.2; const gr = g.createRadialGradient(0, 0, 4, 0, 0, this.r * 2.4); gr.addColorStop(0, rgba(D.aura, 0.32 * p)); gr.addColorStop(1, rgba(D.aura, 0)); g.fillStyle = gr; circ(g, 0, 0, this.r * 2.4); }
    g.scale(this.scale, this.scale);
    setFlash(this.flash > 0);
    (SPR[D.sprite] || SPR[this.type] || SPR.goblin)(g, this, t);   // um sprite ausente nunca pode parar o jogo
    if (this.element) drawElementalVariant(g, this, t);
    setFlash(false);
    if (this.st.mark > 0) { g.strokeStyle = `rgba(255,210,74,${0.6 + Math.sin(t * 8) * 0.25})`; g.lineWidth = 1.5; const y0 = -D.h * this.scale - 10; g.beginPath(); g.arc(0, y0, 5, 0, TAU); g.stroke(); ln(g, -8, y0, -3, y0); ln(g, 3, y0, 8, y0); ln(g, 0, y0 - 8, 0, y0 - 3); ln(g, 0, y0 + 3, 0, y0 + 8); }
    if (this.st.freeze > 0) { g.fillStyle = 'rgba(150,220,255,.42)'; ell(g, 0, -D.h * 0.3, 12, D.h * 0.55); g.strokeStyle = 'rgba(230,250,255,.7)'; g.lineWidth = 1; g.strokeRect(-9, -D.h * 0.75, 18, D.h * 0.9); }
    if (this.st.stun > 0 && !this.st.freeze) { for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3; g.fillStyle = '#ffe16a'; circ(g, Math.cos(a) * 8, -D.h - 3 + Math.sin(a) * 2.5, 1.6); } }
    g.restore();
    const top = this.y - this.z - D.h * this.scale - 6;
    if (!this.isBoss && this.hp < this.maxHp) {
      const w = 26 * Math.max(1, this.scale * 0.9), k = this.hp / this.maxHp;
      g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(this.x - w / 2 - 1, top - 1, w + 2, 5);
      g.fillStyle = this.elite ? '#ffb02a' : '#d8342c'; g.fillRect(this.x - w / 2, top, w * k, 3);
    }
    if (this.elite && this.alerted) { g.font = 'bold 9px Georgia,serif'; g.textAlign = 'center'; g.fillStyle = '#ffd27a'; g.fillText('★', this.x, top - 4); }
    if (this.alertFx > 0) { g.font = 'bold 16px Georgia,serif'; g.textAlign = 'center'; g.fillStyle = '#ff4a3a'; g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeText('!', this.x, top - 6 - (0.7 - this.alertFx) * 10); g.fillText('!', this.x, top - 6 - (0.7 - this.alertFx) * 10); }
  }
}

// poderes dos reinos do mapa aberto (ver combat/realm-powers.js)
mixin(Enemy, realmPowerMethods);
