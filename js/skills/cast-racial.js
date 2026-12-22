/**
 * Habilidades raciais: controle e recarga próprios, sem custo de mana e fora dos quatro espaços de habilidade.
 */
import { CD_RACIAL } from './cast.js';
import { dist } from '../core/utils.js';

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const racialMethods = {
  castRacial(src) {
    const g = this.g, A = this.racial;
    if (this.dead || this.dodge || this.dash || this.cds[CD_RACIAL] > 0) return false;
    const a = g.aimFor(src);
    switch (A.id) {
      case 'regen': this.buffs.regen = A.dur; this.regenTick = 0; g.sound.play('heal'); g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 8, r1: 46, t: 0.5, max: 0.5, color: '#6dff7a', w: 6, light: 1 }); g.toast('Regeneração: recuperando vida', 'good'); break;
      case 'devastate': {
        this.aim = a; this.swingT = this.swingMax = 0.32; this.swingDir *= -1; this.swingBig = true;
        const cx = this.x + Math.cos(a) * 52, cy = this.y + Math.sin(a) * 52;
        g.effects.push({ type: 'ring', x: cx, y: cy, r0: 10, r1: 74, t: 0.4, max: 0.4, color: '#ff8a3a', w: 12, light: 1 }); g.dust(cx, cy, 26, '#a07850');
        g.sound.play('heavy'); g.sound.play('quake'); g.shake(10);
        for (const e of g.enemies) {
          if (e.dead) continue; const d = dist(cx, cy, e.x, e.y);
          if (d < 74 + e.r && g.dungeon.los(this.x, this.y, e.x, e.y)) { const r = this.rollDmg(3.8); g.hitEnemy(e, r.dmg, { crit: r.crit, stun: 1.2, knock: 380, ang: Math.atan2(e.y - this.y, e.x - this.x) }); }
        }
        break;
      }
      case 'elfstep': this.buffs.elfstep = A.dur; g.sound.play('wind'); g.toast('Passo Élfico: mais rápido e difícil de acertar', 'good'); break;
      case 'stoneskin': this.buffs.stoneskin = A.dur; g.sound.play('stone'); g.dust(this.x, this.y, 16, '#8a8274'); g.toast('Pele de Pedra: dano recebido reduzido', 'good'); break;
      case 'nordic': this.buffs.nordic = A.dur; g.sound.play('roar'); g.shake(5); g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 8, r1: 70, t: 0.45, max: 0.45, color: '#ff4a2a', w: 8, light: 1 }); g.toast('Fúria Nórdica: dano aumentado', 'good'); break;
      default: return false;
    }
    this.cds[CD_RACIAL] = A.cd; this.aimHold = 0.4; this.skillAnim = 0.62;
    return true;
  },
};
