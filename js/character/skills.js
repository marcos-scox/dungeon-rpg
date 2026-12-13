/**
 * Habilidades de classe e raciais: dados (custo, recarga, descrição) e execução.
 */
import { TAU, angDiff, chance, dist, rand } from '../core/utils.js';

export const SKILLS = {
  cleave: { name: 'Golpe Pesado', icon: 'cleave', cost: 15, cd: 4, desc: 'Golpe de espada em arco amplo: 260% de dano e empurra os inimigos para longe.' },
  bulwark: { name: 'Defesa Absoluta', icon: 'shield', cost: 25, cd: 14, dur: 4, desc: 'Ergue o escudo por 4 s: reduz em 65% o dano recebido e impede empurrões. Ao erguer, empurra e atordoa os inimigos próximos (120% de dano).' },
  charge: { name: 'Investida', icon: 'charge', cost: 20, cd: 6, desc: 'Avança com o escudo à frente, invulnerável, causando 180% de dano e atordoando quem estiver no caminho.' },
  fireball: { name: 'Bola de Fogo', icon: 'fire', cost: 18, cd: 2.5, desc: 'Projétil que explode em área com 220% de dano e deixa os inimigos em chamas.' },
  chain: { name: 'Raio Arcano', icon: 'zap', cost: 30, cd: 6, desc: 'Raio que salta entre até 6 inimigos, causando 200% de dano (reduz a cada salto).' },
  arcburst: { name: 'Explosão Mágica', icon: 'arcburst', cost: 28, cd: 8, desc: 'Explosão arcana ao redor: 170% de dano, empurra e paralisa os inimigos por 2 s.' },
  pierce: { name: 'Flecha Perfurante', icon: 'pierce', cost: 18, cd: 5, desc: 'Flecha poderosa que atravessa todos os inimigos em linha: 300% de dano.' },
  rain: { name: 'Chuva de Flechas', icon: 'rain', cost: 30, cd: 10, desc: 'Cobre a área do alvo com flechas por 2 s: 75% de dano a cada impacto.' },
  snipe: { name: 'Disparo Preciso', icon: 'snipe', cost: 20, cd: 7, desc: 'Flecha certeira de longo alcance: sempre crítica (240% de dano × crítico) e deixa o alvo exposto, recebendo +20% de dano por 5 s.' },
};

// métodos de Player definidos neste módulo (instalados na classe com mixin())
export const skillMethods = {
  castSkill(i, src) {
    const g = this.g, id = this.C.skills[i], S = SKILLS[id];
    if (this.dead || this.dodge || this.dash) return;
    if (this.cds[i] > 0) return;
    if (this.mp < S.cost) { g.toast('Mana insuficiente', 'warn'); g.sound.play('error'); return; }
    const a = g.aimFor(src);
    if (this['sk_' + id](a, src) === false) return;
    this.mp -= S.cost; this.cds[i] = S.cd * (1 - this.cdr); this.aim = a; this.aimHold = 0.4; this.skillAnim = 0.62;
  },
  sk_cleave(a) {
    this.swingT = this.swingMax = 0.3; this.swingDir *= -1; this.swingBig = true;
    this.melee(a, 98, 3.6, 2.6, 320, { big: true, color: '#ffb347' });
    this.g.sound.play('heavy'); this.g.shake(6);
  },
  sk_charge(a) { this.dash = { t: 0.32, a, speed: 650, hit: new Set() }; this.iframes = Math.max(this.iframes, 0.36); this.g.sound.play('dash'); },
  // Defesa Absoluta (Cavaleiro): escudo erguido — reduz o dano recebido; ao erguer, empurra e atordoa quem está perto
  sk_bulwark() {
    const g = this.g; this.buffs.bulwark = SKILLS.bulwark.dur; g.sound.play('shield'); g.shake(6);
    g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 10, r1: 92, t: 0.4, max: 0.4, color: '#ffd36a', w: 10, light: 1 });
    for (const e of g.enemies) {
      if (e.dead) continue; const d = dist(this.x, this.y, e.x, e.y);
      if (d < 92 + e.r && g.dungeon.los(this.x, this.y, e.x, e.y)) { const r = this.rollDmg(1.2); g.hitEnemy(e, r.dmg, { crit: r.crit, stun: 1.0, knock: 300, ang: Math.atan2(e.y - this.y, e.x - this.x) }); }
    }
  },
  sk_fireball(a) {
    const r = this.rollDmg(2.2);
    this.g.shoot({ x: this.x + Math.cos(a) * 16, y: this.y - 2 + Math.sin(a) * 16, a, speed: 430, r: 9, dmg: r.dmg, crit: r.crit, owner: 'p', kind: 'fireball', life: 1.2, explode: 88, burn: r.dmg * 0.14 });
    this.g.sound.play('fire'); this.swingT = this.swingMax = 0.2;
  },
  // Explosão Mágica (Mago): onda arcana ao redor do mago
  sk_arcburst() {
    const g = this.g; g.sound.play('explode'); g.sound.play('zap'); g.shake(6);
    g.effects.push({ type: 'ring', x: this.x, y: this.y, r0: 12, r1: 160, t: 0.45, max: 0.45, color: '#b48cff', w: 14, light: 1 });
    for (let i = 0; i < 40; i++) { const an = rand(0, TAU), s = rand(80, 320); g.particle(this.x, this.y, Math.cos(an) * s, Math.sin(an) * s, rand(0.3, 0.7), rand(2, 4), chance(0.5) ? '#efe6ff' : '#a77dff'); }
    for (const e of g.enemies) {
      if (e.dead) continue;
      if (dist(this.x, this.y, e.x, e.y) < 160 + e.r && g.dungeon.los(this.x, this.y, e.x, e.y)) { const r = this.rollDmg(1.7); g.hitEnemy(e, r.dmg, { crit: r.crit, stun: 2.0, knock: 220, ang: Math.atan2(e.y - this.y, e.x - this.x), color: '#d2b8ff' }); }
    }
  },
  sk_chain(a) {
    const g = this.g, D = g.dungeon;
    let first = null, best = 1e9;
    for (const e of g.enemies) {
      if (e.dead) continue; const d = dist(this.x, this.y, e.x, e.y); if (d > 430) continue;
      if (!D.isVisibleAt(e.x, e.y) || !D.los(this.x, this.y, e.x, e.y)) continue;
      const score = d * (1 + Math.abs(angDiff(a, Math.atan2(e.y - this.y, e.x - this.x))) * 1.2);
      if (score < best) { best = score; first = e; }
    }
    if (!first) { g.toast('Nenhum alvo ao alcance', 'warn'); g.sound.play('error'); return false; }
    const hit = [first], pts = [{ x: this.x, y: this.y - 4 }, { x: first.x, y: first.y }];
    let cur = first;
    while (hit.length < 6) {
      let nx = null, nd = 200;
      for (const e of g.enemies) { if (e.dead || hit.includes(e)) continue; const d = dist(cur.x, cur.y, e.x, e.y); if (d < nd && D.los(cur.x, cur.y, e.x, e.y)) { nd = d; nx = e; } }
      if (!nx) break; hit.push(nx); pts.push({ x: nx.x, y: nx.y }); cur = nx;
    }
    hit.forEach((e, k) => { const r = this.rollDmg(2.0 * Math.pow(0.9, k)); g.hitEnemy(e, r.dmg, { crit: r.crit, stun: 0.35, color: '#d2b8ff' }); });
    g.effects.push({ type: 'bolt', pts, t: 0.28, max: 0.28, seed: Math.random() * 1000, light: 1, color: '160,110,255' });
    g.sound.play('zap'); g.shake(3); this.swingT = this.swingMax = 0.2;
  },
  // Disparo Preciso (Arqueiro): sempre crítico e marca o alvo
  sk_snipe(a) {
    const r = this.rollDmg(2.4); if (!r.crit) { r.dmg *= 1.75; r.crit = true; }
    this.g.shoot({ x: this.x + Math.cos(a) * 14, y: this.y - 2 + Math.sin(a) * 14, a, speed: 1250, r: 6, dmg: r.dmg, crit: true, owner: 'p', kind: 'snipe', life: 0.75, mark: 5 });
    this.g.sound.play('arrow'); this.g.sound.play('crit'); this.g.shake(3); this.swingT = this.swingMax = 0.22;
  },
  sk_pierce(a) {
    const r = this.rollDmg(3);
    this.g.shoot({ x: this.x + Math.cos(a) * 14, y: this.y - 2 + Math.sin(a) * 14, a, speed: 950, r: 7, dmg: r.dmg, crit: r.crit, owner: 'p', kind: 'pierce', life: 0.9, pierce: 99 });
    this.g.sound.play('arrow'); this.g.shake(3); this.swingT = this.swingMax = 0.2;
  },
  sk_rain(a, src) {
    const g = this.g; let tx, ty;
    if (src !== 'touch' && g.input.mouseRecent()) {
      const w = g.screenToWorld(g.input.mouse.x, g.input.mouse.y); const d = Math.min(380, dist(this.x, this.y, w.x, w.y)), an = Math.atan2(w.y - this.y, w.x - this.x);
      tx = this.x + Math.cos(an) * d; ty = this.y + Math.sin(an) * d;
    } else { const e = g.nearestEnemy(this.x, this.y, 420); if (e) { tx = e.x; ty = e.y; } else { tx = this.x + Math.cos(a) * 150; ty = this.y + Math.sin(a) * 150; } }
    g.zones.push({ type: 'rain', x: tx, y: ty, r: 95, t: 2.1, tick: 0 });
    g.sound.play('arrow'); this.swingT = this.swingMax = 0.2;
  },
  // habilidade racial (tecla 4): recarga própria, sem custo de mana
  castRacial(src) {
    const g = this.g, A = this.racial;
    if (this.dead || this.dodge || this.dash || this.cds[3] > 0) return false;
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
    this.cds[3] = A.cd; this.aimHold = 0.4; this.skillAnim = 0.62;
    return true;
  },
};
