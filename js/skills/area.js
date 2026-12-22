/**
 * Ferramentas de combate usadas pelas habilidades: dano em área, atração, almas ligadas e escolha de alvos.
 */
import { angDiff, dist } from '../core/utils.js';

export const AREA_MAX_TARGETS = 12;   // limite de alvos por golpe em área (os mais próximos do centro)

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const areaMethods = {
  // resistência a controle: chefes e campeões sofrem menos atordoamento, lentidão e atração
  controlFactor(e) { return e.isBoss ? 0.25 : e.elite ? 0.6 : 1; },
  // inimigos ao alcance, com linha de visão a partir do centro, do mais próximo para o mais distante
  enemiesIn(x, y, r, max) {
    const D = this.dungeon, out = [];
    for (const e of this.enemies) { if (e.dead || e.alpha < 0.3) continue; const d = dist(x, y, e.x, e.y); if (d < r + e.r && D.los(x, y, e.x, e.y)) out.push([d, e]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, max || AREA_MAX_TARGETS).map(a => a[1]);
  },
  // dano em área pelo sistema de combate normal (rollDmg + hitEnemy). Devolve os alvos e o dano real causado.
  // o: arc + a (só dentro do arco), stun, slow, freeze, burn, mark, weak, knock, necro (parte que ignora armadura), color, bonus(e)
  areaHit(x, y, r, mult, o) {
    o = o || {}; const p = this.player, hits = []; let total = 0;
    const el = p.elementBonus();
    for (const e of this.enemiesIn(x, y, r, o.max)) {
      const ang = Math.atan2(e.y - y, e.x - x);
      if (o.arc && dist(x, y, e.x, e.y) > e.r + p.r && Math.abs(angDiff(o.a, ang)) > o.arc / 2 + Math.atan2(e.r, dist(x, y, e.x, e.y))) continue;
      const roll = p.rollDmg(mult * (o.bonus ? o.bonus(e) : 1)), hp0 = e.hp;
      this.hitEnemy(e, roll.dmg, { crit: roll.crit, stun: Math.max(o.stun || 0, el.stun || 0), freeze: o.freeze, burn: o.burn || el.burn ? roll.dmg * (o.burn || el.burn) : 0, mark: o.mark, slow: Math.max(o.slow || 0, el.slow || 0), weak: o.weak, knock: o.knock, ang: o.ang != null ? o.ang : ang, color: o.color });
      if (o.necro && !e.dead) this.hitEnemy(e, p.rollDmg(o.necro).dmg, { dot: true, color: '#7dffca' });
      total += Math.max(0, hp0 - Math.max(0, e.hp)); hits.push(e);
    }
    return { hits, total };
  },
  // puxa um inimigo até um ponto (chefes não se movem)
  pullEnemy(e, x, y, force) {
    if (e.isBoss || e.dead) return;
    const d = dist(e.x, e.y, x, y); if (d < 6) return;
    const k = Math.min(force, d * 8) * (e.def.heavy ? 0.6 : 1) * (e.elite ? 0.7 : 1), a = Math.atan2(y - e.y, x - e.x);
    e.kb.x = Math.cos(a) * k; e.kb.y = Math.sin(a) * k;
  },
  // Corrente das Almas: parte do dano sofrido por um inimigo ligado passa para os outros
  shareSoulDamage(e, d) {
    const L = e.soulLink; if (!L || L.t <= 0) return;
    for (const o of L.targets) if (o !== e && !o.dead) this.hitEnemy(o, d * L.share, { dot: true, shared: true, color: '#7dffca' });
  },
  // ponto de mira das habilidades de área: mouse no PC; no celular e no teclado, o inimigo mais próximo
  skillTarget(a, src, range) {
    const p = this.player, D = this.dungeon; let tx, ty;
    if (src !== 'touch' && this.input.mouseRecent()) {
      const w = this.screenToWorld(this.input.mouse.x, this.input.mouse.y), d = Math.min(range, dist(p.x, p.y, w.x, w.y)), an = Math.atan2(w.y - p.y, w.x - p.x);
      tx = p.x + Math.cos(an) * d; ty = p.y + Math.sin(an) * d;
    } else {
      const e = this.nearestEnemy(p.x, p.y, range + 40);
      if (e) { tx = e.x; ty = e.y; } else { const d = Math.min(150, range); tx = p.x + Math.cos(a) * d; ty = p.y + Math.sin(a) * d; }
    }
    // nunca além de uma parede: recua até o último ponto visível
    if (!D.los(p.x, p.y, tx, ty) || D.solidAt(tx, ty)) for (let k = 0.95; k >= 0; k -= 0.05) { const x = p.x + (tx - p.x) * k, y = p.y + (ty - p.y) * k; if (!D.solidAt(x, y) && D.los(p.x, p.y, x, y)) return { x, y }; }
    return { x: tx, y: ty };
  },
  // melhor alvo na direção da mira
  aimedEnemy(a, range) {
    const p = this.player, D = this.dungeon; let best = null, bs = 1e9;
    for (const e of this.enemies) {
      if (e.dead || e.alpha < 0.3) continue; const d = dist(p.x, p.y, e.x, e.y); if (d > range || !D.isVisibleAt(e.x, e.y) || !D.los(p.x, p.y, e.x, e.y)) continue;
      const s = d * (1 + Math.abs(angDiff(a, Math.atan2(e.y - p.y, e.x - p.x))) * 1.2); if (s < bs) { bs = s; best = e; }
    }
    return best;
  },
  // sequência de inimigos próximos uns dos outros, começando em "first"
  chainFrom(first, max, jump) {
    const D = this.dungeon, list = [first]; let cur = first;
    while (list.length < max) {
      let nx = null, nd = jump;
      for (const e of this.enemies) { if (e.dead || list.includes(e)) continue; const d = dist(cur.x, cur.y, e.x, e.y); if (d < nd && D.los(cur.x, cur.y, e.x, e.y)) { nd = d; nx = e; } }
      if (!nx) break; list.push(nx); cur = nx;
    }
    return list;
  },
};
