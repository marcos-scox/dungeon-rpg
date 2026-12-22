/**
 * Fortalecimentos temporários do herói: bônus de dano, redução de dano, escudos, bloqueios e almas.
 */
import { clamp } from '../core/utils.js';

// Limites de equilíbrio: por mais efeitos que se somem, o herói nunca fica imune nem com dano ilimitado.
export const BOON_LIMITS = { dmgUp: 0.9, aspdUp: 0.6, minTaken: 0.2 };

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const boonMethods = {
  // o: t (duração), name, color, dmgUp, dr, aspdUp, steady (não é empurrado), regen (fração da vida por s),
  // shield (vida do escudo) + share (parte de cada golpe absorvida), counter {hits, block, mult, r}, onEnd
  addBoon(id, o) { this.boons.set(id, Object.assign({ id, max: o.t }, o)); },
  hasBoon(id) { return this.boons.has(id); },
  boon(id) { return this.boons.get(id) || null; },
  boonSum(k) { let s = 0; for (const b of this.boons.values()) s += b[k] || 0; return Math.min(BOON_LIMITS[k] || 9, s); },
  get steady() { if (this.buffs.stoneskin > 0) return true; for (const b of this.boons.values()) if (b.steady) return true; return false; },
  clearBoons() { this.boons.clear(); this.souls = 0; },
  updateBoons(dt) {
    for (const b of this.boons.values()) {
      b.t -= dt;
      if (b.regen && !this.dead) {   // recuperação em pulsos de 1 s, sujeita ao corta-cura
        b.regenT = (b.regenT || 0) + dt;
        if (b.regenT >= 1) { b.regenT -= 1; this.heal(this.maxHp * b.regen); }
      }
      if (b.t <= 0) { this.boons.delete(b.id); if (b.onEnd) b.onEnd(); }
    }
  },
  // multiplicador do dano recebido: soma a Pele de Pedra racial e os fortalecimentos, respeitando o piso
  takenMult() {
    let m = this.buffs.stoneskin > 0 ? 0.5 : 1;
    for (const b of this.boons.values()) if (b.dr) m *= 1 - b.dr;
    if (this.g.golemGuard && this.g.golemGuard()) m *= 1 - this.g.golemGuard();
    return clamp(m, BOON_LIMITS.minTaken, 1);
  },
  // escudos e bloqueios: devolve o dano que sobra para a vida
  absorb(d, attacker) {
    const g = this.g;
    for (const b of this.boons.values()) {
      if (d <= 0) break;
      if (b.counter && b.counter.hits > 0) {
        d *= 1 - b.counter.block; b.counter.hits--; b.flash = 0.25;
        g.sound.play('counter'); this.counterStrike(b.counter, attacker);
        if (b.counter.hits <= 0) this.boons.delete(b.id);
      }
      if (b.shield > 0) {
        const take = Math.min(b.shield, d * (b.share || 1)); b.shield -= take; d -= take; b.flash = 0.25;
        g.addText(this.x + 16, this.y - 30, '⛨' + Math.round(take), b.color || '#cfe6ff', 12);
        if (b.shield <= 0) { this.boons.delete(b.id); g.sound.play('stone'); g.sparks(this.x, this.y - 6, b.color || '#cfe6ff', 14); }
      }
    }
    return d;
  },
  gainSoul(max) {
    if (this.souls >= max) return;
    this.souls++; this.g.particle(this.x, this.y - 20, 0, -30, 0.6, 4, '#8affd0');
  },
};
