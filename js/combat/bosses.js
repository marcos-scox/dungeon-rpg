/**
 * Chefes: dados e padrões de ataque com segunda fase.
 */
import { Enemy } from './enemies.js';
import { TAU, chance, clamp, dist, lerp, pick, rand } from '../core/utils.js';
import { TS } from '../dungeon/tiles.js';

export const BOSSES = {
  lich: { name: 'Malakar, o Rei Esqueleto', sprite: 'skeleton', scale: 2.0, r: 24, h: 30, hp: 1700, dmg: 14, speed: 62, armor: 6, xp: 260, gold: [90, 150], aura: '#6fe3ff', shot: 'bone', pref: 190, blood: '#d8d2bd', patterns: ['ring', 'summon:skeleton', 'aimed', 'slam', 'spiral'] },
  spiderQueen: { name: "Vex'ara, a Rainha Aranha", sprite: 'spider', scale: 2.2, r: 26, h: 20, hp: 1850, dmg: 16, speed: 105, armor: 7, xp: 420, gold: [140, 220], aura: '#b6ff5a', shot: 'venom', pref: 120, blood: '#6dbf3a', patterns: ['web', 'leap', 'summon:spider', 'aimed', 'ring'] },
  warlord: { name: 'Gorbag, Senhor da Guerra', sprite: 'orc', scale: 2.0, r: 27, h: 36, hp: 2100, dmg: 24, speed: 85, armor: 12, xp: 620, gold: [200, 320], aura: '#ff7a2a', shot: 'rock', pref: 50, blood: '#8a1c14', patterns: ['charge', 'slam', 'shockwave', 'summon:goblin', 'charge', 'aimed'] },
  archdemon: { name: "Baal'zur, o Arquidemônio", sprite: 'demon', scale: 2.1, r: 25, h: 36, hp: 2200, dmg: 23, speed: 75, armor: 10, xp: 900, gold: [280, 420], aura: '#ff4a1a', shot: 'efire', pref: 200, blood: '#ff7a2a', patterns: ['meteors', 'spiral', 'teleport', 'aimed', 'summon:demon', 'ring'] },
  fallenKing: { name: 'O Cavaleiro Sem Nome', sprite: 'knight', scale: 2.0, r: 25, h: 38, hp: 2500, dmg: 27, speed: 100, armor: 16, xp: 1300, gold: [400, 600], aura: '#c77dff', shot: 'dark', pref: 60, blood: '#b06bff', patterns: ['dash', 'slam', 'ring', 'meteors', 'summon:knight', 'shockwave'] },
};

export const BOSS_KEYS = Object.keys(BOSSES);

export class Boss extends Enemy {
  // def: dados de um chefe fora de BOSSES (os Guardiões dos reinos usam world/realm-bosses.js)
  constructor(game, key, x, y, danger, room, def) {
    super(game, Object.assign({ id: key, boss: true, ai: 'boss', aggro: 330, range: 60 }, def || BOSSES[key]), x, y, danger, false);
    this.key = key; this.room = room; this.name = this.def.name;
    this.maxHp = Math.round(this.def.hp * (1 + 0.38 * (danger - 1))); this.hp = this.maxHp;
    this.dmg = this.def.dmg * (1 + 0.2 * (danger - 1));
    this.awake = false; this.phase2 = false; this.patT = 2.2; this.patI = 0; this.act = null; this.contactT = 0;
  }
  clampRoom() {
    const rm = this.room, r = this.r;
    this.x = clamp(this.x, rm.x * TS + r, (rm.x + rm.w) * TS - r);
    this.y = clamp(this.y, rm.y * TS + r, (rm.y + rm.h) * TS - r);
  }
  inRoom(px, py, margin) { const rm = this.room, m = (margin || 0) * TS; return px > rm.x * TS + m && px < (rm.x + rm.w) * TS - m && py > rm.y * TS + m && py < (rm.y + rm.h) * TS - m; }
  bossUpdate(dt) {
    const g = this.g, p = g.player;
    if (!this.awake) {
      if (!p.dead && (this.inRoom(p.x, p.y, -1) || this.hp < this.maxHp || (dist(this.x, this.y, p.x, p.y) < 330 && g.dungeon.los(this.x, this.y, p.x, p.y)))) g.wakeBoss(this);
      else return;
    }
    if (!g.bossLocked && !p.dead && this.inRoom(p.x, p.y, 1)) g.lockBossRoom(this);
    if (p.dead) return;
    if (!this.phase2 && this.hp < this.maxHp * 0.5) {
      this.phase2 = true; this.speed *= 1.2; g.sound.play('boss'); g.shake(12);
      g.toast(this.name + ' entra em fúria!', 'boss');
      g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 20, r1: 220, t: 0.6, max: 0.6, color: this.def.aura, w: 16, light: 1 });
    }
    this.contactT -= dt;
    const a = this.act;
    if (a) {
      a.t -= dt; if (a.fn) a.fn(dt, a);
      if (this.act === a && a.t <= 0) { this.act = null; if (a.end) a.end(); }
      this.clampRoom(); return;
    }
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
      this.patT = rand(1.7, 2.6) * (this.phase2 ? 0.65 : 1);
    }
    this.clampRoom();
  }
  pattern(name) {
    const g = this.g, p = g.player, P2 = this.phase2, D = this.def, shot = D.shot || 'dark';
    const [kind, arg] = name.split(':');
    const aP = () => Math.atan2(p.y - this.y, p.x - this.x);
    this.facePlayer(p);
    switch (kind) {
      case 'ring': {
        const fire = () => { if (this.dead) return; const n = P2 ? 20 : 14, off = Math.random() * TAU; for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y, off + i / n * TAU, 165, this.dmg * 0.55, shot, { src: this }); g.sound.play('eshot'); };
        fire(); this.act = { t: P2 ? 0.45 : 0.3, end: P2 ? fire : null }; break;
      }
      case 'aimed': {
        const n = P2 ? 7 : 5;
        const vol = () => { if (this.dead) return; const a = aP(); for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y, a + (i - (n - 1) / 2) * 0.16, 250, this.dmg * 0.6, shot, { src: this }); g.sound.play('eshot'); };
        vol(); this.act = { t: 0.5, end: P2 ? vol : null }; break;
      }
      case 'spiral': {
        let tick = 0, ang = Math.random() * TAU; const arms = P2 ? 3 : 2;
        this.act = { t: P2 ? 2.6 : 2.0, fn: dt => { tick += dt; while (tick > 0.08) { tick -= 0.08; ang += 0.32; for (let k = 0; k < arms; k++) g.enemyShot(this.x, this.y, ang + k * TAU / arms, 150, this.dmg * 0.45, shot, { src: this }); } } };
        break;
      }
      case 'summon': {
        const alive = g.enemies.filter(e => !e.dead && e.summoned).length;
        if (alive >= 6) { this.patT = 0.2; return; }
        const n = P2 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const an = Math.random() * TAU, s = g.findSpotAround(this.x + Math.cos(an) * 75, this.y + Math.sin(an) * 75, 14);
          if (!s || !this.inRoom(s.x, s.y, 0.5)) continue;
          const e = new Enemy(g, arg, s.x, s.y, Math.max(1, this.danger - 1), false);
          e.summoned = true; e.alerted = true; e.xp = Math.round(e.xp * 0.4); e.noLoot = chance(0.7);
          g.enemies.push(e); g.spawnFx(s.x, s.y, D.aura);
        }
        g.sound.play('summon'); this.act = { t: 0.6 }; break;
      }
      case 'slam': {
        const R = P2 ? 150 : 120;
        this.act = { t: 0.95 };
        g.telegraph({ kind: 'circle', x: this.x, y: this.y, r: R, t: 0.9, follow: this, onEnd: () => {
          if (this.dead) return;
          g.shake(12); g.sound.play('quake'); g.dust(this.x, this.y, 26, '#8a7a6a');
          g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 20, r1: R, t: 0.4, max: 0.4, color: D.aura, w: 12, light: 1 });
          if (dist(p.x, p.y, this.x, this.y) < R + p.r) g.damagePlayer(this.dmg * 1.3, this, { knock: 330, ang: aP() });
        } });
        break;
      }
      case 'shockwave': {
        const wave = () => { if (this.dead) return; g.effects.push({ type: 'wave', x: this.x, y: this.y, r: 12, speed: 240, maxR: 470, dmg: this.dmg * 0.8, hit: false, color: D.aura, t: 2.2, max: 2.2, src: this }); g.sound.play('quake'); g.shake(6); };
        wave(); this.act = { t: P2 ? 0.8 : 0.4, end: P2 ? wave : null }; break;
      }
      case 'charge': {
        const a = aP();
        g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 560, w: this.r * 2, t: 0.75, follow: this });
        this.act = { t: 0.75, end: () => this.doCharge(a, 640, 1.0, null, true) }; g.sound.play('boss'); break;
      }
      case 'leap': {
        const tx = p.x, ty = p.y, R = 95, sx = this.x, sy = this.y; let el = 0;
        g.telegraph({ kind: 'circle', x: tx, y: ty, r: R, t: 1.0 });
        this.act = { t: 1.0, fn: dt => { el += dt; const k = Math.min(1, el / 1.0); this.x = lerp(sx, tx, k); this.y = lerp(sy, ty, k); this.z = Math.sin(k * Math.PI) * 70; },
          end: () => { this.z = 0; this.clampRoom(); g.shake(12); g.sound.play('quake'); g.dust(this.x, this.y, 26, '#6a8a4a');
            g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 20, r1: R, t: 0.4, max: 0.4, color: D.aura, w: 10, light: 1 });
            if (dist(p.x, p.y, this.x, this.y) < R + p.r) g.damagePlayer(this.dmg * 1.4, this, { knock: 300, ang: aP() }); } };
        break;
      }
      case 'web': {
        const n = P2 ? 5 : 3, a = aP();
        for (let i = 0; i < n; i++) g.enemyShot(this.x, this.y, a + (i - (n - 1) / 2) * 0.28, 230, this.dmg * 0.4, 'web', { slow: 2.5, r: 10, src: this });
        g.sound.play('eshot'); this.act = { t: 0.4 }; break;
      }
      case 'meteors': {
        const n = P2 ? 8 : 5;
        for (let i = 0; i < n; i++) {
          const mx = p.x + (i ? rand(-150, 150) : 0), my = p.y + (i ? rand(-150, 150) : 0);
          g.telegraph({ kind: 'circle', x: mx, y: my, r: 58, t: 1.1 + i * 0.12, onEnd: () => {
            g.explosionFx(mx, my, 58, D.aura); g.sound.play('explode');
            if (!p.dead && dist(p.x, p.y, mx, my) < 58 + p.r) g.damagePlayer(this.dmg, this);
          } });
        }
        g.sound.play('summon'); this.act = { t: 0.5 }; break;
      }
      case 'teleport': {
        g.sound.play('teleport');
        this.act = { t: 0.9, fn: (dt, a) => {
          if (!a.moved && a.t < 0.45) { a.moved = true; const s = g.findSpotInRoom(this.room, p, 220); if (s) { g.spawnFx(this.x, this.y, D.aura); this.x = s.x; this.y = s.y; g.spawnFx(this.x, this.y, D.aura); } }
          this.alpha = a.t > 0.45 ? clamp((a.t - 0.45) / 0.45, 0, 1) : clamp(1 - a.t / 0.45, 0, 1);
        }, end: () => { this.alpha = 1; this.pattern('ring'); } };
        break;
      }
      case 'dash': {
        let n = P2 ? 4 : 3;
        const next = () => {
          if (n-- <= 0 || this.dead) return;
          const a = aP();
          g.telegraph({ kind: 'line', x: this.x, y: this.y, a, len: 300, w: this.r * 1.6, t: 0.38, follow: this });
          this.act = { t: 0.4, end: () => this.doCharge(a, 820, 0.32, next, false) };
        };
        next(); break;
      }
    }
  }
  doCharge(a, speed, time, after, stunOnWall) {
    const g = this.g, p = g.player; let hit = false;
    g.sound.play('dash'); this.charge = true;
    this.act = { t: time, fn: (dt, act) => {
      const ox = this.x, oy = this.y;
      g.move(this, Math.cos(a) * speed * dt, Math.sin(a) * speed * dt); this.clampRoom(); this.moving = true;
      g.particle(this.x + rand(-10, 10), this.y + rand(0, 10), rand(-20, 20), rand(-30, 0), 0.4, 4, '#8a7a6a');
      if (!hit && dist(this.x, this.y, p.x, p.y) < this.r + p.r + 6) { hit = true; g.damagePlayer(this.dmg * 1.3, this, { knock: 380, ang: a }); }
      if (dist(ox, oy, this.x, this.y) < speed * dt * 0.3) {
        act.t = 0;
        if (stunOnWall) { this.st.stun = 1.2; g.shake(12); g.sound.play('quake'); g.dust(this.x, this.y, 20, '#8a7a6a'); g.toast(this.name + ' está atordoado!', 'good'); }
      }
    }, end: () => { this.charge = false; if (after) after(); } };
  }
}
