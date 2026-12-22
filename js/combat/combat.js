/**
 * Combate do herói: uso de habilidades, mira, dano em inimigos, mortes e derrota de chefes.
 */
import { dist, rand } from '../core/utils.js';
import { TILE, TS } from '../dungeon/tiles.js';
import { SURVIVAL_CONFIG, survivalRealmMultiplier } from '../world/world-data.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const combatMethods = {
  castSkill(i, src) { if (this.canAct()) this.player.castSkill(i, src); },
  castUltimate(src) { this.castSkill(3, src); },
  castRacial(src) { if (this.canAct()) this.player.castRacial(src); },
  dodge() { if (this.canAct()) this.player.tryDodge(); },
  aimFor(src) {
    const p = this.player, inp = this.input;
    if ((src === 'mouse' || src === 'key') && inp.mouseRecent()) { const w = this.screenToWorld(inp.mouse.x, inp.mouse.y); return Math.atan2(w.y - p.y, w.x - p.x); }
    const t = this.nearestEnemy(p.x, p.y, 460); if (t) return Math.atan2(t.y - p.y, t.x - p.x);
    return p.aim;
  },
  nearestEnemy(x, y, maxD) {
    let best = null, bd = maxD; const D = this.dungeon;
    for (const e of this.enemies) { if (e.dead || e.alpha < 0.3) continue; const d = dist(x, y, e.x, e.y); if (d < bd && D.isVisibleAt(e.x, e.y) && D.los(x, y, e.x, e.y)) { bd = d; best = e; } }
    return best;
  },
  // ------------------------------------------------------------ dano
  hitEnemy(e, raw, o) {
    o = o || {}; if (e.dead) return;
    let d = o.dot ? raw : raw * 50 / (50 + e.armor); if (e.st.mark > 0) d *= 1.2; d = Math.max(1, d);
    e.hp -= d; e.flash = 0.1;
    if (e.isBoss) { if (!e.awake) this.wakeBoss(e); } else if (!e.alerted) e.alert();
    const top = e.y - e.def.h * e.scale - 4;
    this.addText(e.x, top, Math.round(d) + (o.crit ? '!' : ''), o.crit ? '#ffd24a' : (o.color || (o.dot ? '#ff9a3a' : '#ffffff')), o.crit ? 17 : o.dot ? 11 : 13, o.crit);
    if (o.knock && !e.isBoss) { const k = o.knock * (e.def.heavy ? 0.45 : 1) * (e.elite ? 0.6 : 1); e.kb.x += Math.cos(o.ang) * k; e.kb.y += Math.sin(o.ang) * k; }
    const res = e.isBoss ? 0.25 : e.elite ? 0.6 : 1;
    if (o.stun) e.st.stun = Math.max(e.st.stun, o.stun * res);
    if (o.freeze) e.st.freeze = Math.max(e.st.freeze, o.freeze * res);
    if (o.burn) { e.st.burn = 3; e.st.burnDps = Math.max(e.st.burnDps, o.burn); }
    if (o.mark) e.st.mark = Math.max(e.st.mark, o.mark);
    if (o.slow) e.st.slow = Math.max(e.st.slow, o.slow * (e.isBoss ? 0.5 : 1));
    if (o.weak) e.st.weak = Math.max(e.st.weak, o.weak);
    if (e.soulLink && !o.shared) this.shareSoulDamage(e, d);   // Corrente das Almas
    if (e.dead) return;
    if (!o.dot) {
      const p = this.player; if (p.leech > 0 && !p.dead) p.hp = Math.min(p.maxHp, p.hp + d * p.leech * p.healMult);
      this.blood(e.x, e.y - 6, e.def.blood || '#8a1a1a', o.crit ? 8 : 4);
      this.sound.play(o.crit ? 'crit' : 'hit');
    }
    if (e.hp <= 0) this.killEnemy(e);
  },
  killEnemy(e) {
    if (e.dead) return;
    e.dead = true; e.hp = 0;
    this.stats.kills++; if (e.elite) this.stats.elites++;
    this.player.onKill();
    this.ultimateKillReward(e);
    let survivalRealmDanger, realmId = null;
    if (this.mode === 'survival' && this.survivalRun && !this.survivalRun.ended) {
      const realm = this.dungeon?.isOpenWorld ? this.dungeon.realm(Math.floor(e.x / TS), Math.floor(e.y / TS)) : null;
      survivalRealmDanger = realm ? realm.danger : 0; realmId = e.survivalRealmId || (realm ? realm.id : null);
      const multiplier = survivalRealmMultiplier(survivalRealmDanger);
      this.survivalRun.kills++;
      this.survivalRun.killScore = (this.survivalRun.killScore || 0) + Math.round(SURVIVAL_CONFIG.scorePerKill * multiplier);
      this.survivalRun.lastKillMultiplier = multiplier;
    }
    this.player.addXp(e.xp);
    this.addText(e.x, e.y - 34, '+' + e.xp + ' XP', '#c9a2ff', 11);
    this.blood(e.x, e.y - 6, e.def.blood || '#8a1a1a', e.isBoss ? 50 : 16);
    for (let i = 0; i < (e.isBoss ? 40 : 10); i++) this.particle(e.x + rand(-10, 10), e.y + rand(-14, 4), rand(-50, 50), rand(-90, -20), rand(0.5, 1.1), rand(2, 4.5), 'rgba(30,22,30,0.85)');
    this.particle(e.x, e.y - 10, 0, -45, 1.0, 5, '#bfe8ff');
    this.sound.play(e.isBoss ? 'bossDie' : 'enemyDie');
    if (e.isRealmBoss) { this.defeatSurvivalGuardian(e); this.dropLoot(e.x, e.y, { danger: e.danger, realmDanger: survivalRealmDanger, realm: e.guardianRealm, kind: 'realmBoss', def: e.def }); return; }
    if (e.isBoss) { this.onBossDefeated(e); return; }
    if (!e.noLoot) this.dropLoot(e.x, e.y, { danger: e.danger, realmDanger: survivalRealmDanger, realm: realmId, kind: e.elite ? 'elite' : 'enemy', def: e.def, champion: !!e.champion, mini: !!e.mini });
    if (e.onDeath) e.onDeath();   // poderes de reino ao morrer (ex.: o golem se parte em 5 golems pequenos)
    if (e.isGuardian) this.defeatSurvivalGuardian(e);
    if (!this.enemies.some(o => !o.dead && o.alerted)) this.save('combat');   // fim do combate
  },
  wakeBoss(b) { if (b.awake) return; b.awake = true; this.sound.play('boss'); this.shake(8); this.ui.bossBar(b); this.toast(b.name + ' desperta!', 'boss'); },
  lockBossRoom(b) {
    const D = this.dungeon; this.bossLocked = true; let n = 0;
    for (const d of b.room.doors) {
      const cx = (d.x + 0.5) * TS, cy = (d.y + 0.5) * TS;
      if (dist(cx, cy, this.player.x, this.player.y) < TS * 1.2 || this.enemies.some(e => !e.dead && dist(cx, cy, e.x, e.y) < TS)) continue;
      const i = D.idx(d.x, d.y); D.tiles[i] = TILE.DOOR; D.locked[i] = 1; n++;
    }
    this.fovDirty = true; D.minimapDirty = true;
    if (n) { this.sound.play('locked'); this.toast('As portas se fecham atrás de você!', 'boss'); }
  },
  onBossDefeated(b) {
    const D = this.dungeon, def = this.def;
    this.ui.bossBar(null);
    for (const d of D.doors) { const i = D.idx(d.x, d.y); if (D.locked[i]) { D.locked[i] = 0; D.tiles[i] = TILE.OPEN; } }
    this.fovDirty = true; D.minimapDirty = true;
    const rm = b.room;
    D.portal = { x: (rm.cx + 0.5) * TS, y: (rm.cy + 0.5) * TS, toCamp: !def.endless }; D.rev++;
    this.shake(18); this.explosionFx(b.x, b.y, 130, b.def.aura);
    for (const e of this.enemies) if (e.summoned && !e.dead) { e.dead = true; this.spawnFx(e.x, e.y, b.def.aura); }
    this.dropLoot(b.x, b.y, { danger: b.danger, kind: 'boss', def: b.def });
    this.stats.bosses++;
    if (!def.endless) {
      const di = this.run.dungeon; this.progress.bosses[di] = true; this.progress.unlocked = Math.max(this.progress.unlocked, di + 1);
      if (di === 4 && !this.progress.victory) { this.progress.victory = true; this.pendingVictory = true; }
    }
    this.ui.banner('Chefe derrotado', b.name);
    this.toast('Um portal se abriu no centro da sala.', 'good');
    this.save('boss', true);
  },
};
