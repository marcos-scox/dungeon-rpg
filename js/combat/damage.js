/**
 * Dano recebido pelo herói: armadura, resistência, esquiva, escudos e morte.
 */
import { PROJ_NAMES } from './projectiles.js';
import { rand } from '../core/utils.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const damageMethods = {
  damagePlayer(raw, src, o) {
    o = o || {}; const p = this.player;
    if (!p || p.dead || this.state !== 'play' || p.iframes > 0) return false;
    if (p.buffs.elfstep > 0 && Math.random() < 0.35) {   // Passo Élfico: esquiva completa
      p.iframes = 0.25; this.addText(p.x, p.y - 28, 'Esquiva!', '#9affc8', 13); this.sound.play('dodge');
      this.effects.push({ type: 'ghost', x: p.x, y: p.y, aim: p.aim, cls: p.cls, race: p.race, t: 0.3, max: 0.3 });
      return false;
    }
    const magic = !!(src && src.owner === 'e') || (src && !src.def && !src.type);   // projéteis, ondas e magias inimigas
    let d = raw * rand(0.9, 1.1) * 100 / (100 + p.armor);
    if (magic && p.res > 0) d *= 1 - p.res;
    if (p.buffs.bulwark > 0) d *= 0.35;
    if (p.buffs.stoneskin > 0) d *= 0.5;
    const steady = p.buffs.bulwark > 0 || p.buffs.stoneskin > 0;
    d = Math.max(1, Math.round(d));
    p.hp -= d; p.iframes = 0.3; p.hurtT = 0.25; p.lastHit = 0; this.hurtFlash = 0.35;
    this.addText(p.x, p.y - 28, '-' + d, '#ff5a4a', 15);
    this.shake(4); this.sound.play('hurt'); this.blood(p.x, p.y - 6, '#a01a1a', 6);
    const rf = 1 - p.res;   // resistência encurta veneno e lentidão
    if (o.poison) { p.st.poison = Math.max(p.st.poison, o.poison * rf); p.st.poisonDps = Math.max(2, raw * 0.12 * rf); }
    if (o.slow) { p.st.slow = Math.max(p.st.slow, o.slow * rf); }
    if (o.knock && !steady) { p.kb.x += Math.cos(o.ang) * o.knock; p.kb.y += Math.sin(o.ang) * o.knock; }
    if (p.hp <= 0) this.playerDie(src);
    return true;
  },
  playerDie(src) {
    const p = this.player; if (p.dead) return;
    p.dead = true; p.hp = 0; p.dash = p.dodge = null; this.deathT = 1.8;
    this.killedBy = typeof src === 'string' ? src : (src && (src.name || PROJ_NAMES[src.kind])) || 'as trevas';
    this.stats.deaths++;
    this.sound.play('death'); this.shake(12); this.blood(p.x, p.y, '#a01a1a', 30);
    this.input.releaseAll(); this.ui.bossBar(null);
  },
};
