/**
 * Guardiões dos reinos (chefes do mapa aberto): um por reino, com padrões de ataque
 * baseados nos poderes dos monstros daquele reino. A luta acontece numa arena selada
 * em volta do santuário; o Guardião entra em fúria com metade da vida.
 */
import { Boss } from '../combat/bosses.js';
import { TAU, chance, dist, lerp, pick, rand } from '../core/utils.js';

export const REALM_BOSSES = {
  air: { name: 'Aeral, a Harpia do Vendaval', sprite: 'harpy', scale: 2.1, r: 22, h: 26, hp: 900, dmg: 13, speed: 120, armor: 5, xp: 420, gold: [0, 0], aura: '#c8f0ff', shot: 'windblade', pref: 170, blood: '#cfe9f0',
    patterns: ['tornadoes', 'galeBall', 'windLeap', 'bladeSpiral', 'minions', 'tornadoes', 'aimed'],
    intro: 'Os ventos uivam: Aeral desce sobre o santuário!' },
  water: { name: 'Náyade, Espírito da Maré', sprite: 'tideSpirit', scale: 2.2, r: 23, h: 24, hp: 1050, dmg: 14, speed: 95, armor: 6, xp: 520, gold: [0, 0], aura: '#a9fff0', shot: 'bubble', pref: 190, blood: '#9ff0e6',
    patterns: ['jetSweep', 'maelstrom', 'tide', 'bubbleRing', 'minions', 'jetSweep'],
    intro: 'As águas sobem: Náyade emerge da maré!' },
  earth: { name: 'Gor-Mol, o Golem de Pedra', sprite: 'stoneGolem', scale: 2.2, r: 27, h: 28, hp: 1250, dmg: 18, speed: 78, armor: 12, xp: 640, gold: [0, 0], aura: '#e1bd7d', shot: 'rock', pref: 70, blood: '#8a7a6a',
    patterns: ['quakeLeap', 'rockRain', 'shockwave', 'golemCall', 'slam', 'rockRain'],
    intro: 'O chão treme: Gor-Mol desperta das ruínas!' },
  fire: { name: 'Ssar, a Salamandra de Magma', sprite: 'salamander', scale: 2.2, r: 24, h: 22, hp: 1400, dmg: 20, speed: 105, armor: 9, xp: 780, gold: [0, 0], aura: '#ffb65c', shot: 'efire', pref: 150, blood: '#ff7a2a',
    patterns: ['fireVolley', 'flameField', 'fireDash', 'ring', 'minions', 'flameField'],
    intro: 'O magma ferve: Ssar rasteja para fora da cratera!' },
};

export class RealmBoss extends Boss {
  constructor(game, realm, x, y, danger, arena) {
    super(game, 'realm_' + realm, x, y, danger, null, REALM_BOSSES[realm]);
    this.realm = realm; this.arena = arena; this.isRealmBoss = true; this.isGuardian = true; this.guardianRealm = realm;
    this.awake = true; this.alerted = true; this.active = true; this.patT = 1.6;
  }
  clampRoom() {
    const A = this.arena; if (!A) return;
    const d = dist(this.x, this.y, A.x, A.y), lim = A.r - this.r - 6;
    if (d > lim) { const a = Math.atan2(this.y - A.y, this.x - A.x); this.x = A.x + Math.cos(a) * lim; this.y = A.y + Math.sin(a) * lim; }
  }
  inRoom(px, py, margin) { const A = this.arena; return !A || dist(px, py, A.x, A.y) < A.r - (margin || 0) * 32; }
  bossUpdate(dt) {
    const g = this.g, p = g.player;
    if (p.dead) return;
    if (!this.phase2 && this.hp < this.maxHp * 0.5) {
      this.phase2 = true; this.speed *= 1.2; g.sound.play('boss'); g.shake(12);
      g.toast(this.name + ' entra em fúria!', 'boss');
      g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 20, r1: 220, t: 0.6, max: 0.6, color: this.def.aura, w: 16, light: 1 });
    }
    this.contactT -= dt;
    const a = this.act;
    if (a) { a.t -= dt; if (a.fn) a.fn(dt, a); if (this.act === a && a.t <= 0) { this.act = null; if (a.end) a.end(); } this.clampRoom(); return; }
    if (this.stunned) return;
    const d = dist(this.x, this.y, p.x, p.y), pref = this.def.pref || 60, spd = this.speed * (this.st.slow > 0 ? 0.6 : 1);
    if (d > pref + 25) this.chase(dt, spd, p);
    else if (pref > 100 && d < pref - 50) this.away(dt, spd * 0.8, p);
    else this.strafeMove(dt, spd * 0.5, p);
    if (d < this.r + p.r + 3 && this.contactT <= 0) { g.damagePlayer(this.dmg * 0.6, this, { knock: 220, ang: Math.atan2(p.y - this.y, p.x - this.x) }); this.contactT = 0.9; }
    this.patT -= dt;
    if (this.patT <= 0) {
      const P = this.def.patterns, name = chance(0.3) ? pick(P) : P[this.patI++ % P.length];
      this.pattern(name);
      this.patT = rand(1.8, 2.7) * (this.phase2 ? 0.68 : 1);
    }
    this.clampRoom();
  }
  pattern(name) {
    const g = this.g, p = g.player, P2 = this.phase2, D = this.def;
    const aP = () => Math.atan2(p.y - this.y, p.x - this.x);
    this.facePlayer(p);
    switch (name) {
      // ---------------- Aeral (vento)
      case 'tornadoes': {
        const n = P2 ? 5 : 3, a0 = aP();
        g.telegraph({ kind: 'cone', x: this.x, y: this.y, a: a0, r: 120, arc: 1.6, t: 0.55, follow: this });
        this.act = { t: 0.6, end: () => { if (this.dead) return; for (let i = 0; i < n; i++) { const b = a0 + (i - (n - 1) / 2) * 0.45; g.spawnHazard({ type: 'tornado', x: this.x + Math.cos(b) * 26, y: this.y + Math.sin(b) * 26, vx: Math.cos(b) * 140, vy: Math.sin(b) * 140, speed: 140, homing: 0.9, r: 18, t: 5, dmg: this.dmg * 0.85, src: this }); } g.sound.play('dash'); g.shake(4); } };
        return;
      }
      case 'galeBall': {
        let k = P2 ? 3 : 2;
        const fire = () => {
          if (this.dead || k-- <= 0) return;
          const a = aP(); g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 260, w: 44, t: 0.5, follow: this });
          this.act = { t: 0.55, end: () => { if (this.dead) return; g.enemyShot(this.x, this.y - 10, aP(), 210, this.dmg * 1.2, 'airball', { src: this, r: 22, knock: 520, life: 3.2 }); g.sound.play('teleport'); this.act = { t: 0.35, end: fire }; } };
        };
        fire(); return;
      }
      case 'windLeap': this.bossLeap({ r: P2 ? 120 : 100, t: 0.9, h: 110, mult: 1.35, knock: 420, color: D.aura, dust: 'rgba(230,250,255,.85)', after: () => { const n = P2 ? 16 : 12; for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y, i / n * TAU, 200, this.dmg * 0.45, 'windblade', { src: this, r: 7 }); } }); return;
      case 'bladeSpiral': {
        let tick = 0, ang = Math.random() * TAU; const arms = P2 ? 4 : 3;
        this.act = { t: P2 ? 2.4 : 1.9, fn: dt => { tick += dt; while (tick > 0.09) { tick -= 0.09; ang += 0.3; for (let k = 0; k < arms; k++) g.enemyShot(this.x, this.y, ang + k * TAU / arms, 170, this.dmg * 0.42, 'windblade', { src: this, r: 7 }); } } };
        return;
      }
      // ---------------- Náyade (água)
      case 'jetSweep': {
        let tick = 0, ang = aP() - 0.9; const arms = P2 ? 3 : 2, dur = P2 ? 2.4 : 2.0;
        g.telegraph({ kind: 'circle', x: this.x, y: this.y, r: 60, t: 0.5, follow: this });
        this.act = { t: 0.5, end: () => { if (this.dead) return; g.sound.play('eshot'); this.act = { t: dur, fn: dt => { ang += dt * 0.9; tick -= dt; while (tick <= 0) { tick += 0.05; for (let k = 0; k < arms; k++) g.enemyShot(this.x, this.y, ang + k * TAU / arms, 400, this.dmg * 0.2, 'water', { src: this, r: 5, knock: 110, slow: 0.6, life: 1.1 }); } } }; } };
        return;
      }
      case 'maelstrom': {
        const R = P2 ? 280 : 240;
        g.telegraph({ kind: 'circle', x: this.x, y: this.y, r: R, t: 0.8, follow: this });
        this.act = { t: 0.85, end: () => {
          if (this.dead) return;
          g.spawnHazard({ type: 'vortex', x: this.x, y: this.y, r: R, t: 3.6, pull: 150, dps: this.dmg * 0.5, follow: this, src: this });
          g.sound.play('summon'); g.shake(5);
          let tick = 0.4; this.act = { t: 3.2, fn: dt => { tick -= dt; if (tick <= 0) { tick = P2 ? 0.7 : 1; const n = 10, off = Math.random() * TAU; for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y, off + i / n * TAU, 120, this.dmg * 0.4, 'bubble', { src: this, r: 9, slow: 1 }); } } };
        } };
        return;
      }
      case 'tide': {
        const a = aP(), n = P2 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const b = a + (i - (n - 1) / 2) * 0.5, sx = this.x - Math.cos(b) * 40, sy = this.y - Math.sin(b) * 40;
          g.telegraph({ kind: 'line', x: sx, y: sy, a: b, len: 520, w: 90, t: 0.8, onEnd: () => { if (this.dead) return; g.spawnHazard({ type: 'current', x: sx, y: sy, a: b, len: 520, w: 90, t: 3.5, push: 175, dps: this.dmg * 0.25, name: 'Maré de ' + this.name }); } });
        }
        g.sound.play('teleport'); this.act = { t: 0.9 };
        return;
      }
      case 'bubbleRing': {
        const fire = () => { if (this.dead) return; const n = P2 ? 18 : 14, off = Math.random() * TAU; for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y, off + i / n * TAU, 150, this.dmg * 0.5, 'bubble', { src: this, r: 9, slow: 1.4 }); g.sound.play('eshot'); };
        fire(); this.act = { t: 0.5, end: P2 ? fire : null };
        return;
      }
      // ---------------- Gor-Mol (pedra)
      case 'quakeLeap': this.bossLeap({ r: P2 ? 140 : 115, t: 1.0, h: 95, mult: 1.45, knock: 360, color: D.aura, dust: '#8a7a6a', after: () => { g.effects.push({ type: 'wave', x: this.x, y: this.y, r: 12, speed: 230, maxR: 420, dmg: this.dmg * 0.7, hit: false, color: D.aura, t: 2.2, max: 2.2, src: this }); } }); return;
      case 'rockRain': {
        const n = P2 ? 9 : 6;
        this.act = { t: 0.6, end: () => {
          if (this.dead) return;
          for (let i = 0; i < n; i++) {
            const tx = p.x + (i ? rand(-170, 170) : 0), ty = p.y + (i ? rand(-170, 170) : 0), fl = 0.9 + i * 0.08 + dist(this.x, this.y, tx, ty) / 1000;
            g.spawnHazard({ type: 'lob', sx: this.x, sy: this.y - 30, tx, ty, r: 44, t: fl, max: fl, arc: 120, dmg: this.dmg * 1.0, src: this, size: 10 });
          }
          g.sound.play('heavy'); g.shake(4);
        } };
        return;
      }
      case 'golemCall': {
        const alive = g.enemies.filter(e => !e.dead && e.summoned).length;
        if (alive >= 6) { this.patT = 0.2; return; }
        const n = P2 ? 3 : 2;
        for (let i = 0; i < n; i++) { const an = Math.random() * TAU; g.spawnMiniGolem(this.x + Math.cos(an) * 70, this.y + Math.sin(an) * 70, this, true); }
        g.sound.play('summon'); g.dust(this.x, this.y, 18, '#8a7a6a'); this.act = { t: 0.6 };
        return;
      }
      // ---------------- Ssar (fogo)
      case 'fireVolley': {
        const n = P2 ? 7 : 5;
        const vol = () => { if (this.dead) return; const a = aP(); for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y - 8, a + (i - (n - 1) / 2) * 0.2, 240, this.dmg * 0.75, 'fireballE', { src: this, r: 8, explode: 42, knock: 140, burn: 2, patch: { r: 26, t: 2.6, dps: this.dmg * 0.35, scorch: 3 } }); g.sound.play('fire'); };
        g.telegraph({ kind: 'cone', x: this.x, y: this.y, a: aP(), r: 140, arc: 1.4, t: 0.45, follow: this });
        this.act = { t: 0.5, end: () => { vol(); if (P2) this.act = { t: 0.5, end: vol }; } };
        return;
      }
      case 'flameField': {
        const n = P2 ? 8 : 5;
        for (let i = 0; i < n; i++) {
          const x = p.x + (i ? rand(-180, 180) : 0), y = p.y + (i ? rand(-180, 180) : 0), r = i ? rand(40, 58) : 60;
          g.telegraph({ kind: 'circle', x, y, r, t: 0.9 + i * 0.1, onEnd: () => { if (this.dead) return; g.explosionFx(x, y, r * 0.8, '#ff7a2a'); g.spawnHazard({ type: 'flames', x, y, r, t: 5, dps: this.dmg * 0.5, scorch: 4, name: 'Magma de ' + this.name }); if (!p.dead && dist(p.x, p.y, x, y) < r + p.r && !g.playerDodging()) g.damagePlayer(this.dmg * 0.7, this, { burn: 2.5, scorch: 4 }); } });
        }
        g.sound.play('summon'); this.act = { t: 0.6 };
        return;
      }
      case 'fireDash': {
        let n = P2 ? 4 : 3;
        const next = () => {
          if (n-- <= 0 || this.dead) return;
          const a = aP();
          g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 320, w: this.r * 1.8, t: 0.42, follow: this });
          this.act = { t: 0.45, end: () => this.fireCharge(a, next) };
        };
        next(); return;
      }
      case 'minions': {
        const alive = g.enemies.filter(e => !e.dead && e.summoned).length;
        if (alive >= 5) { this.patT = 0.2; return; }
        const n = P2 ? 3 : 2;
        for (let i = 0; i < n; i++) { const an = Math.random() * TAU; g.spawnRealmMinion(this.realm, this.x + Math.cos(an) * 80, this.y + Math.sin(an) * 80, this); }
        g.sound.play('summon'); this.act = { t: 0.6 };
        return;
      }
    }
    super.pattern(name);   // padrões comuns de chefe: ring, aimed, spiral, slam, shockwave...
  }
  bossLeap(o) {
    const g = this.g, p = g.player, tx = p.x, ty = p.y, sx = this.x, sy = this.y; let el = 0;
    g.telegraph({ kind: 'circle', x: tx, y: ty, r: o.r, t: o.t });
    this.act = { t: o.t, fn: dt => { el += dt; const k = Math.min(1, el / o.t); this.x = lerp(sx, tx, k); this.y = lerp(sy, ty, k); this.z = Math.sin(k * Math.PI) * o.h; this.moving = true; },
      end: () => {
        this.z = 0; this.clampRoom(); if (this.dead) return;
        // caiu dentro de um objeto ou fora do chão: volta para um ponto livre, senão ficaria preso
        if (g.dungeon.collides(this.x, this.y, 13)) { const s = g.findSpotNear(this.x, this.y, 10, 90) || { x: sx, y: sy }; this.x = s.x; this.y = s.y; }
        g.shake(12); g.sound.play('quake'); g.dust(this.x, this.y, 26, o.dust);
        g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 20, r1: o.r, t: 0.4, max: 0.4, color: o.color, w: 12, light: 1 });
        if (!p.dead && dist(p.x, p.y, this.x, this.y) < o.r + p.r && !g.playerDodging()) g.damagePlayer(this.dmg * o.mult, this, { knock: o.knock, ang: Math.atan2(p.y - this.y, p.x - this.x) });
        if (o.after) o.after();
      } };
  }
  fireCharge(a, after) {
    const g = this.g, p = g.player; let hit = false, trail = 0;
    g.sound.play('dash');
    this.act = { t: 0.36, fn: (dt, act) => {
      const ox = this.x, oy = this.y;
      g.move(this, Math.cos(a) * 760 * dt, Math.sin(a) * 760 * dt); this.clampRoom(); this.moving = true;
      trail -= dt; if (trail <= 0) { trail = 0.05; g.spawnHazard({ type: 'flames', x: this.x, y: this.y + 6, r: 22, t: 3, dps: this.dmg * 0.4, scorch: 3, name: 'Rastro de ' + this.name }); }
      if (!hit && dist(this.x, this.y, p.x, p.y) < this.r + p.r + 6 && !g.playerDodging()) { hit = true; g.damagePlayer(this.dmg * 1.25, this, { knock: 360, ang: a, burn: 3, scorch: 4 }); }
      if (dist(ox, oy, this.x, this.y) < 760 * dt * 0.3) act.t = 0;
    }, end: () => { if (after) after(); } };
  }
}
