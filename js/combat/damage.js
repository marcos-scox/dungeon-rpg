/**
 * Dano recebido pelo herói: armadura, resistência, esquiva, escudos e morte.
 */
import { PROJ_NAMES } from './projectiles.js';
import { ENEMY_CRIT } from './enemies.js';
import { rand } from '../core/utils.js';
import { SURVIVAL_CONFIG } from '../world/world-data.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const damageMethods = {
  damagePlayer(raw, src, o) {
    o = o || {}; const p = this.player;
    if (o.hazard) {
      if (!p || p.dead || this.state !== 'play') return false;
      const d = Math.max(0, raw);
      if (!o.feedback) { p.hp -= d; p.lastHit = 0; p.hurtT = Math.max(p.hurtT, 0.12); }
      if (o.feedback) { this.addText(p.x, p.y - 28, '-' + Math.max(1, Math.round(d)), '#ff9a3a', 14); this.hurtFlash = Math.max(this.hurtFlash, 0.12); }
      if (p.hp <= 0) this.playerDie(src);
      return true;
    }
    if (!p || p.dead || this.state !== 'play' || p.iframes > 0) return false;
    if (p.buffs.elfstep > 0 && Math.random() < 0.35) {   // Passo Élfico: esquiva completa
      p.iframes = 0.25; this.addText(p.x, p.y - 28, 'Esquiva!', '#9affc8', 13); this.sound.play('dodge');
      this.effects.push({ type: 'ghost', x: p.x, y: p.y, aim: p.aim, cls: p.cls, race: p.race, look: p.look, weapon: p.weapon, t: 0.3, max: 0.3 });
      return false;
    }
    const magic = !!(src && src.owner === 'e') || (src && !src.def && !src.type);   // projéteis, ondas e magias inimigas
    let d = raw * rand(0.9, 1.1) * 100 / (100 + p.armor);
    if (magic && p.res > 0) d *= 1 - p.res;
    // crítico dos monstros (golpes, projéteis e magias; efeitos contínuos no chão não critam)
    const attacker = src && src.def ? src : (src && src.src && src.src.def ? src.src : null);
    const critChance = o.noCrit ? 0 : attacker ? attacker.critChance : (src && src.owner === 'e' ? ENEMY_CRIT.base : 0);
    const crit = critChance > 0 && Math.random() < critChance;
    if (crit) d *= attacker && attacker.isBoss ? ENEMY_CRIT.bossMult : ENEMY_CRIT.mult;
    if (attacker && attacker.st && attacker.st.weak > 0) d *= 0.75;   // inimigo enfraquecido (Forja Arcana)
    d *= p.takenMult();   // Pele de Pedra e fortalecimentos das habilidades, com limite
    const steady = p.steady, blocked = d; d = p.absorb(d, attacker);
    if (d < 0.5 && blocked >= 0.5) { p.iframes = o.iframes != null ? o.iframes : 0.3; p.lastHit = 0; return true; }   // tudo absorvido pelo escudo
    d = Math.max(1, Math.round(d));
    p.hp -= d; p.iframes = o.iframes != null ? o.iframes : 0.3; p.hurtT = 0.25; p.lastHit = 0; this.hurtFlash = crit ? 0.5 : 0.35;
    if (crit) { this.addText(p.x, p.y - 34, 'CRÍTICO -' + d, '#ff3a1a', 17, true); this.shake(7); this.sound.play('crit'); }
    else this.addText(p.x, p.y - 28, '-' + d, o.quiet ? '#ff9a6a' : '#ff5a4a', o.quiet ? 12 : 15);
    if (!o.quiet) { this.shake(4); this.sound.play('hurt'); this.blood(p.x, p.y - 6, '#a01a1a', crit ? 12 : 6); }
    if (crit) this.stats.critsTaken = (this.stats.critsTaken || 0) + 1;
    const rf = 1 - p.res;   // resistência encurta veneno e lentidão
    if (o.poison) { p.st.poison = Math.max(p.st.poison, o.poison * rf); p.st.poisonDps = Math.max(2, raw * 0.12 * rf); }
    if (o.slow) { p.st.slow = Math.max(p.st.slow, o.slow * rf); }
    // queimadura dos monstros (st.ignite) é separada da lava (st.burn)
    if (o.burn) { if (!(p.st.ignite > 0)) p.st.igniteDps = 0; p.st.ignite = Math.max(p.st.ignite || 0, o.burn * rf); p.st.igniteDps = Math.max(p.st.igniteDps, raw * 0.1); }
    if (o.scorch) p.st.scorch = Math.max(p.st.scorch || 0, o.scorch * rf);   // "corta cura": cura reduzida
    if (o.knock && !steady) { p.kb.x += Math.cos(o.ang) * o.knock; p.kb.y += Math.sin(o.ang) * o.knock; }
    if (p.hp <= 0) this.playerDie(src);
    return true;
  },
  playerDie(src) {
    const p = this.player; if (p.dead) return;
    p.dead = true; p.hp = 0; p.dash = p.dodge = null; this.deathT = 1.8;
    this.killedBy = typeof src === 'string' ? src : (src && (src.name || PROJ_NAMES[src.kind] || (src.src && src.src.name))) || 'as trevas';
    this.stats.deaths++;
    this.sound.play('death'); this.shake(12); this.blood(p.x, p.y, '#a01a1a', 30);
    this.input.releaseAll(); this.ui.bossBar(null);
  },
  tickPlayerLavaBurning(dt) {
    const p = this.player;
    if (!p || p.dead) return false;
    if (!this.dungeon?.isOpenWorld) { p.st.burn = 0; p.st.burnFeedback = 0; p.st.burnTextDamage = 0; p.st.burnSound = 0; p.st.burnParticles = 0; return true; }
    const onLava = this.dungeon.isLavaAt(p.x, p.y), wasBurning = p.st.burn > 0;
    if (onLava) p.st.burn = Math.max(p.st.burn, SURVIVAL_CONFIG.lavaBurnSeconds);
    const active = onLava ? dt : Math.min(dt, p.st.burn);
    if (!onLava) p.st.burn = Math.max(0, p.st.burn - dt);
    if (active <= 0) return true;
    const damage = p.maxHp * SURVIVAL_CONFIG.lavaDamagePctPerSecond * active;
    this.damagePlayer(damage, 'a lava', { hazard: true });
    p.st.burnFeedback = (p.st.burnFeedback || 0) + active; p.st.burnTextDamage = (p.st.burnTextDamage || 0) + damage;
    while (p.st.burnFeedback >= 0.5) { p.st.burnFeedback -= 0.5; const shown = Math.min(p.st.burnTextDamage, p.maxHp * SURVIVAL_CONFIG.lavaDamagePctPerSecond * 0.5); this.damagePlayer(shown, 'a lava', { hazard: true, feedback: true }); p.st.burnTextDamage -= shown; }
    if (!p.dead && p.st.burn <= 0 && p.st.burnTextDamage > 0) { this.damagePlayer(p.st.burnTextDamage, 'a lava', { hazard: true, feedback: true }); p.st.burnTextDamage = 0; p.st.burnFeedback = 0; }
    if (p.dead) return false;
    p.st.burnSound = Math.max(0, (p.st.burnSound || 0) - dt);
    if (!wasBurning || p.st.burnSound <= 0) { this.sound.play('lava'); p.st.burnSound = 1.5; }
    p.st.burnParticles = (p.st.burnParticles || 0) + active;
    while (p.st.burnParticles >= 0.18) { p.st.burnParticles -= 0.18; this.particle(p.x + rand(-8, 8), p.y - rand(3, 17), rand(-14, 14), rand(-55, -25), 0.45, rand(2, 3), Math.random() < 0.5 ? '#ff7a22' : '#ffd24a'); }
    return true;
  },
};
