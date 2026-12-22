/**
 * Poderes dos monstros de cada reino do mapa aberto (Sobrevivência).
 *
 * Fogo (Ignara): bola de fogo que explode e deixa chamas, chamas no chão que queimam e cortam a cura,
 *   investida que causa dano e queima ao acertar.
 * Pedra (Velhapedra): salto que cai sobre o herói com dano em área e arremesso de pedras;
 *   ao morrer, o golem se parte em 5 golems pequenos (ver survival.js).
 * Água (Maréluz): jato de água, correnteza que deixa lento e arrasta, redemoinho em área que puxa para perto.
 * Vento (Altavento): tornado que persegue o herói, esfera de ar gigante e salto com dano em área.
 *
 * Todo poder tem aviso visual (área vermelha ou linha) antes de acontecer.
 */
import { TAU, dist, lerp, pick, rand } from '../core/utils.js';

// powers: [id, distância mínima, distância máxima, precisa de linha de visão]
export const REALM_KITS = {
  fire: { cd: [3.2, 5.4], powers: [['fireball', 110, 380, true], ['flames', 0, 330, false], ['dash', 70, 260, true]] },
  earth: { cd: [3.4, 5.6], powers: [['leap', 80, 320, false], ['throw', 110, 430, false]] },
  water: { cd: [3.2, 5.4], powers: [['jet', 90, 360, true], ['current', 60, 380, true], ['vortex', 0, 210, false]] },
  air: { cd: [3.0, 5.0], powers: [['tornado', 90, 420, false], ['airball', 100, 400, true], ['windleap', 70, 300, false]] },
};

// textos usados pelos NPCs e pela documentação
export const REALM_POWER_INFO = {
  air: { realm: 'Altavento', powers: ['lançam tornados que perseguem você e arremessam longe', 'disparam uma esfera de ar gigante que empurra com força', 'saltam em cima de você com dano em área'] },
  water: { realm: 'Maréluz', powers: ['disparam jatos de água que empurram', 'abrem uma correnteza que deixa lento e arrasta', 'criam redemoinhos em área que puxam você para perto deles'] },
  earth: { realm: 'Velhapedra', powers: ['saltam e caem sobre você com dano em área', 'arremessam pedras em arco', 'golems que morrem se partem em 5 golems pequenos'] },
  fire: { realm: 'Ignara', powers: ['conjuram bolas de fogo que explodem e deixam chamas', 'acendem chamas no chão que queimam e cortam a cura', 'avançam em investida e queimam quem acertam'] },
};

// métodos de Enemy definidos neste módulo (instalados na classe com mixin())
export const realmPowerMethods = {
  // chamado em Enemy.update: devolve true quando um poder está em andamento (o comportamento normal espera)
  kitUpdate(dt, d, p) {
    if (this.cast) {
      const c = this.cast; c.t -= dt; if (c.fn) c.fn(dt, c);
      if (this.cast === c && c.t <= 0) { this.cast = null; if (c.end) c.end(c); }
      return true;
    }
    const K = this.kit; if (!K) return false;
    this.powerCd = (this.powerCd == null ? rand(1.2, 2.6) : this.powerCd) - dt;
    if (this.powerCd > 0 || this.windT > 0 || this.leap || this.charge) return false;
    const g = this.g, los = g.dungeon.los(this.x, this.y, p.x, p.y);
    const ok = K.powers.filter(([, lo, hi, needLos]) => d >= lo && d <= hi && (!needLos || los));
    if (!ok.length) { this.powerCd = 0.6; return false; }
    // no máximo dois monstros preparam poderes ao mesmo tempo: um covil cheio continua legível e justo
    let casting = 0; for (const o of g.enemies) if (o.cast && !o.dead && !o.isBoss) casting++;
    if (casting >= 2) { this.powerCd = 0.5; return false; }
    const [id] = pick(ok);
    this.powerCd = rand(K.cd[0], K.cd[1]) * (this.elite ? 0.75 : 1) * (this.champion ? 0.85 : 1);
    this.facePlayer(p);
    this['pw_' + id](p);
    return true;
  },
  cancelCast() { if (!this.cast) return; this.cast = null; this.z = 0; },
  // ---------------- fogo
  pw_fireball(p) {
    const g = this.g, a0 = Math.atan2(p.y - this.y, p.x - this.x);
    g.telegraph({ kind: 'line', x: this.x, y: this.y, a: a0, len: 110, w: 16, t: 0.5, follow: this });
    this.cast = { t: 0.5, end: () => {
      if (this.dead) return;
      const a = Math.atan2(p.y - this.y, p.x - this.x), n = this.elite ? 3 : 1;
      for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y - 6, a + (i - (n - 1) / 2) * 0.22, 250, this.dmg * 1.05, 'fireballE', { src: this, r: 8, explode: 46, knock: 150, burn: 2, patch: { r: 30, t: 3, dps: this.dmg * 0.45, scorch: 3 } });
      g.sound.play('fire');
    } };
  },
  pw_flames(p) {
    const g = this.g, n = this.elite ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const x = p.x + (i ? rand(-70, 70) : 0), y = p.y + (i ? rand(-70, 70) : 0), r = i ? 36 : 46;
      g.telegraph({ kind: 'circle', x, y, r, t: 0.8 + i * 0.12, onEnd: () => { if (this.dead) return; g.spawnHazard({ type: 'flames', x, y, r, t: 4.5, dps: this.dmg * 0.55, scorch: 3.5, name: 'Chamas de ' + this.name }); g.sound.play('fire'); } });
    }
    this.cast = { t: 0.55, fn: () => { if (Math.random() < 0.5) g.particle(this.x + rand(-8, 8), this.y - 14, 0, -40, 0.4, 3, '#ffb04a'); } };
  },
  pw_dash(p) {
    const g = this.g, a = Math.atan2(p.y - this.y, p.x - this.x);
    g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 230, w: this.r * 2.2, t: 0.55, follow: this });
    this.cast = { t: 0.55, end: () => {
      if (this.dead) return;
      let hit = false, trail = 0; g.sound.play('dash');
      this.cast = { t: 0.38, fn: (dt, c) => {
        const ox = this.x, oy = this.y;
        g.move(this, Math.cos(a) * 580 * dt, Math.sin(a) * 580 * dt); this.moving = true;
        trail -= dt; if (trail <= 0) { trail = 0.07; g.spawnHazard({ type: 'flames', x: this.x, y: this.y + 4, r: 16, t: 2.2, dps: this.dmg * 0.35, scorch: 2.5, name: 'Rastro de Fogo' }); }
        if (!hit && dist(this.x, this.y, p.x, p.y) < this.r + p.r + 6 && !g.playerDodging()) { hit = true; g.damagePlayer(this.dmg * 1.3, this, { knock: 320, ang: a, burn: 2.5, scorch: 3 }); }
        if (dist(ox, oy, this.x, this.y) < 580 * dt * 0.3) c.t = 0;
      } };
    } };
  },
  // ---------------- pedra
  pw_leap(p) { this.leapAt(p, { r: 70, t: 0.9, h: 75, mult: 1.4, knock: 320, color: '#e1bd7d', dust: '#8a7a6a' }); },
  pw_windleap(p) { this.leapAt(p, { r: 62, t: 0.7, h: 90, mult: 1.3, knock: 400, color: '#c8f0ff', dust: 'rgba(220,245,255,.8)', wind: true }); },
  leapAt(p, o) {
    const g = this.g, tx = p.x, ty = p.y, sx = this.x, sy = this.y; let el = 0;
    g.telegraph({ kind: 'circle', x: tx, y: ty, r: o.r, t: o.t });
    this.cast = { t: o.t, fn: dt => {
      el += dt; const k = Math.min(1, el / o.t);
      const nx = lerp(sx, tx, k), ny = lerp(sy, ty, k);
      if (!g.dungeon.collides(nx, ny, Math.min(this.r, 13))) { this.x = nx; this.y = ny; }
      this.z = Math.sin(k * Math.PI) * o.h; this.moving = true;
      if (o.wind && Math.random() < 0.6) g.particle(this.x + rand(-10, 10), this.y - this.z, rand(-30, 30), rand(10, 40), 0.4, 2.5, 'rgba(230,250,255,.8)');
    }, end: () => {
      this.z = 0; if (this.dead) return;
      g.shake(o.wind ? 6 : 8); g.sound.play('quake'); g.dust(this.x, this.y, o.wind ? 14 : 22, o.dust);
      g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 12, r1: o.r, t: 0.35, max: 0.35, color: o.color, w: 9, light: 1 });
      if (!p.dead && dist(p.x, p.y, this.x, this.y) < o.r + p.r && !g.playerDodging()) g.damagePlayer(this.dmg * o.mult, this, { knock: o.knock, ang: Math.atan2(p.y - this.y, p.x - this.x) });
    } };
  },
  pw_throw(p) {
    const g = this.g, n = this.elite ? 3 : 1;
    this.cast = { t: 0.45, end: () => {
      if (this.dead) return;
      for (let i = 0; i < n; i++) {
        const lead = p.moving ? 0.5 : 0, tx = p.x + (p.moving ? Math.cos(p.moveA) * p.speed * lead : 0) + (i ? rand(-60, 60) : 0), ty = p.y + (p.moving ? Math.sin(p.moveA) * p.speed * lead : 0) + (i ? rand(-60, 60) : 0);
        const fl = 0.8 + dist(this.x, this.y, tx, ty) / 900;
        g.spawnHazard({ type: 'lob', sx: this.x, sy: this.y - 10, tx, ty, r: 38, t: fl, max: fl, arc: 70, dmg: this.dmg * 1.15, src: this });
      }
      g.sound.play('heavy');
    } };
  },
  // ---------------- água
  pw_jet(p) {
    const g = this.g; let a = Math.atan2(p.y - this.y, p.x - this.x);
    g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 300, w: 14, t: 0.5, follow: this });
    this.cast = { t: 0.5, end: () => {
      if (this.dead) return;
      let tick = 0; g.sound.play('eshot');
      this.cast = { t: this.elite ? 0.8 : 0.55, fn: dt => {
        const want = Math.atan2(p.y - this.y, p.x - this.x); let da = want - a; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        a += Math.max(-0.9 * dt, Math.min(0.9 * dt, da));
        tick -= dt; while (tick <= 0) { tick += 0.05; g.enemyShot(this.x + Math.cos(a) * 10, this.y - 4 + Math.sin(a) * 10, a + rand(-0.04, 0.04), 440, this.dmg * 0.22, 'water', { src: this, r: 5, knock: 120, slow: 0.8, life: 0.9 }); }
      } };
    } };
  },
  pw_current(p) {
    const g = this.g, a = Math.atan2(p.y - this.y, p.x - this.x), w = this.elite ? 90 : 70;
    const sx = this.x - Math.cos(a) * 30, sy = this.y - Math.sin(a) * 30;
    g.telegraph({ kind: 'line', x: sx, y: sy, a, len: 440, w, t: 0.7 });
    this.cast = { t: 0.5, end: () => {} };
    setTimeoutGame(g, 0.7, () => { if (this.dead) return; g.spawnHazard({ type: 'current', x: sx, y: sy, a, len: 440, w, t: 3.5, push: 150, dps: this.dmg * 0.2, name: 'Correnteza' }); g.sound.play('teleport'); });
  },
  pw_vortex() {
    const g = this.g, R = this.elite ? 190 : 165;
    g.telegraph({ kind: 'circle', x: this.x, y: this.y, r: R, t: 0.7, follow: this });
    this.cast = { t: 0.7, end: () => {
      if (this.dead) return;
      g.spawnHazard({ type: 'vortex', x: this.x, y: this.y, r: R, t: 2.8, pull: 135, dps: this.dmg * 0.45, follow: this, src: this });
      g.sound.play('summon');
      this.cast = { t: 1.6, fn: dt => { this.strafeMove(dt, this.speed * 0.25, g.player); } };
    } };
  },
  // ---------------- vento
  pw_tornado(p) {
    const g = this.g, a = Math.atan2(p.y - this.y, p.x - this.x), n = this.elite ? 2 : 1;
    g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 90, w: 22, t: 0.45, follow: this });
    this.cast = { t: 0.45, end: () => {
      if (this.dead) return;
      for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.6; g.spawnHazard({ type: 'tornado', x: this.x + Math.cos(b) * 18, y: this.y + Math.sin(b) * 18, vx: Math.cos(b) * 135, vy: Math.sin(b) * 135, speed: 135, homing: 1.3, r: 16, t: 4.5, dmg: this.dmg * 0.9, src: this }); }
      g.sound.play('dash');
    } };
  },
  pw_airball(p) {
    const g = this.g, a = Math.atan2(p.y - this.y, p.x - this.x);
    g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 220, w: 34, t: 0.6, follow: this });
    this.cast = { t: 0.6, end: () => {
      if (this.dead) return;
      const b = Math.atan2(p.y - this.y, p.x - this.x);
      g.enemyShot(this.x, this.y - 8, b, 200, this.dmg * 1.15, 'airball', { src: this, r: 17, knock: 470, life: 3 });
      g.sound.play('teleport');
    } };
  },
};

// atraso curto ligado ao relógio do jogo (pausa junto com o jogo)
function setTimeoutGame(g, sec, fn) { g.telegraph({ kind: 'none', x: 0, y: 0, t: sec, onEnd: fn }); }
