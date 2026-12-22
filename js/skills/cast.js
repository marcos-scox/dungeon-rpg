/**
 * Uso das habilidades: requisitos, custo, recarga e despacho para a execução de cada uma.
 */
import { COMBO_SKILLS, SKILL_LEVELS } from './combo-skills.js';
import { ULTIMATES, ultimateAllowedIn } from './ultimates.js';

// índices de player.cds: 0–2 habilidades da combinação, 3 Ultimate, 4 habilidade racial
export const CD_ULTIMATE = 3;

export const CD_RACIAL = 4;

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const castMethods = {
  skillAt(i) { return i === CD_ULTIMATE ? (this.ultimate ? ULTIMATES[this.ultimate] : null) : COMBO_SKILLS[this.skillIds[i]] || null; },
  skillUnlocked(i) { return i === CD_ULTIMATE ? !!this.ultimate : this.level >= SKILL_LEVELS[i]; },
  skillCost(S) { return S.cost + Math.round(this.maxMp * (S.costPct || 0)); },
  skillCd(S) { return S.cd * (1 - this.cdr); },
  // motivo pelo qual o espaço não pode ser usado agora (texto para o jogador) ou null
  skillBlock(i) {
    if (i === CD_ULTIMATE) {
      if (!ultimateAllowedIn(this.g.mode)) return 'As Ultimates só funcionam nas masmorras';
      return this.ultimate ? null : 'Nenhuma Ultimate equipada: descubra uma nas masmorras';
    }
    return this.skillUnlocked(i) ? null : `${this.skillAt(i).name} é liberada no nível ${SKILL_LEVELS[i]}`;
  },
  castSkill(i, src) {
    const g = this.g;
    if (this.dead || this.dodge || this.dash) return false;
    const block = this.skillBlock(i);
    if (block) { g.toast(block, 'warn'); g.sound.play('error'); return false; }
    if (this.cds[i] > 0) return false;
    const S = this.skillAt(i), cost = this.skillCost(S), ult = i === CD_ULTIMATE;
    if (this.mp < cost) { g.toast('Mana insuficiente', 'warn'); g.sound.play('error'); return false; }
    const a = g.aimFor(src); this.aim = a;
    if (this.avatarNext) this.avatarNext();
    if (this['sk_' + S.id](a, src, S) === false) return false;
    this.mp -= cost; this.cds[i] = this.skillCd(S); this.aimHold = 0.4; this.skillAnim = 0.62;
    if (ult) { g.sound.play('ultimate'); g.shake(8); g.effects.push({ type: 'glyph', x: this.x, y: this.y + 6, r: 60, t: 0.9, max: 0.9, color: '#ffd24a', light: 1 }); g.addText(this.x, this.y - 44, S.name, '#ffd24a', 16, true); }
    return true;
  },
  // dano de um golpe carregado por um projétil, já com o elemento do Avatar
  skillShot(a, S, o) {
    const g = this.g, r = this.rollDmg(o.mult || S.mult), el = this.elementBonus();
    return g.shoot(Object.assign({ x: this.x + Math.cos(a) * 16, y: this.y - 2 + Math.sin(a) * 16, a, r: 7, dmg: r.dmg, crit: r.crit, owner: 'p', life: 1 }, o,
      { burn: o.burn || (el.burn ? r.dmg * el.burn : 0), fx: Object.assign({ stun: el.stun, slow: el.slow }, o.fx) }));
  },
  pose(t, big) { this.swingT = this.swingMax = t; this.swingDir *= -1; this.swingBig = !!big; },
};
